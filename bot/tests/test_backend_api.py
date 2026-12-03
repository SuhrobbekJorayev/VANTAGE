"""Mocked HTTP tests for the Internal API client.

These tests replace the network with ``httpx.MockTransport``; they verify the
exact contract (URL, method, header, JSON body, response mapping) without a
running Django server.
"""

from __future__ import annotations

import json
import unittest

import httpx

from backend_api import (
    API_KEY_HEADER,
    BackendAPI,
    BackendAuthenticationError,
    BackendUnavailable,
    BackendValidationError,
)


class BackendAPITests(unittest.IsolatedAsyncioTestCase):
    async def _call(self, handler, method, **kwargs):
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            api = BackendAPI(
                "http://backend.test", "test-secret", client=client
            )
            return await getattr(api, method)(**kwargs)

    async def test_register_success_contract(self):
        captured = {}

        def handler(request: httpx.Request) -> httpx.Response:
            captured["request"] = request
            return httpx.Response(
                201,
                json={
                    "id": 7,
                    "login": "ali1234",
                    "username": "Ali Valiyev",
                },
            )

        result = await self._call(
            handler,
            "register_user",
            telegram_id=555000111,
            username="Ali Valiyev",
            login="ali1234",
            password="secret123",
        )

        self.assertEqual(result["login"], "ali1234")
        request = captured["request"]
        self.assertEqual(request.method, "POST")
        self.assertEqual(
            str(request.url),
            "http://backend.test/api/internal/users/register/",
        )
        self.assertEqual(request.headers[API_KEY_HEADER], "test-secret")
        self.assertEqual(
            json.loads(request.content),
            {
                "telegram_id": 555000111,
                "username": "Ali Valiyev",
                "login": "ali1234",
                "password": "secret123",
            },
        )

    async def test_register_validation_errors_are_preserved(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(
                400,
                json={
                    "login": ["This login is already in use."],
                    "password": ["Password must contain at least one digit."],
                },
            )

        with self.assertRaises(BackendValidationError) as caught:
            await self._call(
                handler,
                "register_user",
                telegram_id=1,
                username="User",
                login="ali1234",
                password="secret",
            )

        self.assertEqual(
            caught.exception.errors["login"],
            "This login is already in use.",
        )
        self.assertEqual(
            caught.exception.errors["password"],
            "Password must contain at least one digit.",
        )

    async def test_register_rejects_invalid_bot_key(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(401, json={"detail": "Invalid bot API key."})

        with self.assertRaises(BackendAuthenticationError) as caught:
            await self._call(
                handler,
                "register_user",
                telegram_id=1,
                username="User",
                login="user1234",
                password="secret123",
            )

        self.assertEqual(caught.exception.detail, "Invalid bot API key.")

    async def test_check_success_contract(self):
        captured = {}

        def handler(request: httpx.Request) -> httpx.Response:
            captured["request"] = request
            return httpx.Response(
                200,
                json={
                    "registered": True,
                    "user": {"id": 7, "login": "ali1234", "username": "Ali"},
                },
            )

        result = await self._call(
            handler,
            "check_registration",
            telegram_id=555000111,
            login="ali1234",
            password="secret123",
        )

        self.assertTrue(result["registered"])
        self.assertEqual(result["user"]["username"], "Ali")
        self.assertEqual(
            str(captured["request"].url),
            "http://backend.test/api/internal/users/check-registration/",
        )
        self.assertEqual(
            json.loads(captured["request"].content),
            {
                "telegram_id": 555000111,
                "login": "ali1234",
                "password": "secret123",
            },
        )

    async def test_check_invalid_credentials_return_none(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(
                401, json={"detail": "Invalid login or password."}
            )

        result = await self._call(
            handler,
            "check_registration",
            telegram_id=1,
            login="unknown",
            password="wrong123",
        )
        self.assertIsNone(result)

    async def test_check_bot_key_failure_is_not_reported_as_bad_credentials(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(401, json={"detail": "Invalid bot API key."})

        with self.assertRaises(BackendAuthenticationError):
            await self._call(
                handler,
                "check_registration",
                telegram_id=1,
                login="user1234",
                password="secret123",
            )

    async def test_timeout_is_mapped_to_unavailable(self):
        def handler(request: httpx.Request) -> httpx.Response:
            raise httpx.ReadTimeout("timed out", request=request)

        with self.assertRaises(BackendUnavailable):
            await self._call(
                handler,
                "register_user",
                telegram_id=1,
                username="User",
                login="user1234",
                password="secret123",
            )

    async def test_connection_error_is_mapped_to_unavailable(self):
        def handler(request: httpx.Request) -> httpx.Response:
            raise httpx.ConnectError("connection failed", request=request)

        with self.assertRaises(BackendUnavailable):
            await self._call(
                handler,
                "check_registration",
                telegram_id=1,
                login="user1234",
                password="secret123",
            )

    async def test_server_error_is_mapped_to_unavailable(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(503, text="unavailable")

        with self.assertRaises(BackendUnavailable):
            await self._call(
                handler,
                "register_user",
                telegram_id=1,
                username="User",
                login="user1234",
                password="secret123",
            )

    async def test_invalid_json_is_mapped_to_unavailable(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(201, content=b"not json")

        with self.assertRaises(BackendUnavailable):
            await self._call(
                handler,
                "register_user",
                telegram_id=1,
                username="User",
                login="user1234",
                password="secret123",
            )

    async def test_non_object_json_is_mapped_to_unavailable(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(200, json=[1, 2, 3])

        with self.assertRaises(BackendUnavailable):
            await self._call(
                handler,
                "check_registration",
                telegram_id=1,
                login="user1234",
                password="secret123",
            )
