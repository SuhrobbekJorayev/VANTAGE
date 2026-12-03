"""Async HTTP client for the Django Internal API.

The bot is a server-to-server caller: every request carries the shared
``X-Internal-Bot-Key`` header.  No user JWT, password, or API key is ever
logged by this module.
"""

from __future__ import annotations

import httpx

API_KEY_HEADER = "X-Internal-Bot-Key"
REGISTER_PATH = "/api/internal/users/register/"
CHECK_REGISTRATION_PATH = "/api/internal/users/check-registration/"
INVALID_CREDENTIALS_DETAIL = "Invalid login or password."


class BackendError(Exception):
    """Base class for failures returned by the backend."""


class BackendValidationError(BackendError):
    """The backend rejected the submitted values (HTTP 400)."""

    def __init__(self, errors: dict[str, str]):
        super().__init__("The backend rejected the submitted values.")
        self.errors = errors


class BackendAuthenticationError(BackendError):
    """The backend rejected the request with HTTP 401."""

    def __init__(self, detail: str):
        super().__init__(detail)
        self.detail = detail


class BackendUnavailable(BackendError):
    """The backend timed out, was unreachable, or returned a server error."""


def _parse_validation_errors(response: httpx.Response) -> dict[str, str]:
    try:
        body = response.json()
    except ValueError:
        return {"detail": "The backend rejected the request."}

    if not isinstance(body, dict):
        return {"detail": "The backend rejected the request."}

    errors: dict[str, str] = {}
    for field, messages in body.items():
        if isinstance(messages, (list, tuple)):
            errors[str(field)] = " ".join(str(message) for message in messages)
        else:
            errors[str(field)] = str(messages)
    return errors or {"detail": "The backend rejected the request."}


def _response_detail(response: httpx.Response) -> str:
    try:
        body = response.json()
    except ValueError:
        return "The backend rejected the request."
    if isinstance(body, dict):
        detail = body.get("detail")
        if isinstance(detail, str):
            return detail
        if isinstance(detail, list):
            return " ".join(str(item) for item in detail)
    return "The backend rejected the request."


class BackendAPI:
    """Small wrapper around the two approved Internal API endpoints."""

    def __init__(
        self,
        base_url: str,
        api_key: str,
        *,
        timeout: float = 10.0,
        client: httpx.AsyncClient | None = None,
    ):
        self._base_url = base_url.rstrip("/")
        self._api_key = api_key
        self._timeout = timeout
        self._client = client
        self._owns_client = client is None

    def _get_client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(
                timeout=httpx.Timeout(
                    self._timeout, connect=min(self._timeout, 5.0)
                )
            )
        return self._client

    async def aclose(self) -> None:
        if self._client is not None and self._owns_client:
            await self._client.aclose()
        self._client = None

    async def _post(self, path: str, payload: dict) -> dict:
        client = self._get_client()
        try:
            response = await client.post(
                f"{self._base_url}{path}",
                json=payload,
                headers={API_KEY_HEADER: self._api_key},
            )
        except httpx.TimeoutException as exc:
            raise BackendUnavailable("The backend did not respond in time.") from exc
        except httpx.HTTPError as exc:
            raise BackendUnavailable("The backend could not be reached.") from exc

        if response.status_code == 401:
            raise BackendAuthenticationError(_response_detail(response))
        if response.status_code == 400:
            raise BackendValidationError(_parse_validation_errors(response))
        if response.status_code >= 500:
            raise BackendUnavailable(
                f"The backend returned status {response.status_code}."
            )
        if response.status_code >= 400:
            raise BackendUnavailable(
                f"The backend returned status {response.status_code}."
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise BackendUnavailable("The backend returned an invalid response.") from exc
        if not isinstance(body, dict):
            raise BackendUnavailable("The backend returned an invalid response.")
        return body

    async def register_user(
        self,
        *,
        telegram_id: int,
        username: str,
        login: str,
        password: str,
    ) -> dict:
        """Create a regular user through ``POST /api/internal/users/register/``."""
        return await self._post(
            REGISTER_PATH,
            {
                "telegram_id": telegram_id,
                "username": username,
                "login": login,
                "password": password,
            },
        )

    async def check_registration(
        self,
        *,
        telegram_id: int,
        login: str,
        password: str,
    ) -> dict | None:
        """Verify credentials through the check-registration endpoint.

        The approved backend contract returns ``401`` with the generic detail
        ``Invalid login or password.`` for every credential failure.  A bot-key
        failure also returns ``401`` but with a different detail, so it is
        re-raised instead of being reported as bad user credentials.
        """
        try:
            return await self._post(
                CHECK_REGISTRATION_PATH,
                {
                    "telegram_id": telegram_id,
                    "login": login,
                    "password": password,
                },
            )
        except BackendAuthenticationError as exc:
            if exc.detail == INVALID_CREDENTIALS_DETAIL:
                return None
            raise
