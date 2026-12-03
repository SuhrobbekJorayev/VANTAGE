"""Environment-driven configuration for the VANTAGE Telegram bot.

Only ``bot/.env`` (when present) is loaded.  The backend's root ``.env`` is
never read by the bot, so the two Render services stay independently
configurable.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

from dotenv import load_dotenv

BOT_DIR = Path(__file__).resolve().parent
load_dotenv(BOT_DIR / ".env")

DEFAULT_BACKEND_BASE_URL = "http://127.0.0.1:8000"
DEFAULT_REQUEST_TIMEOUT = 10.0


class ConfigError(RuntimeError):
    """Raised when required bot configuration is missing or invalid."""


def normalize_admin_usernames(raw: str) -> tuple[str, ...]:
    """Normalize a comma-separated admin list to ``@username`` entries.

    Accepts plain usernames, values with ``@``, and ``t.me`` links.  Empty and
    duplicate entries are dropped while preserving the original order and case.
    """
    normalized: list[str] = []
    seen: set[str] = set()

    for entry in raw.split(","):
        username = entry.strip()
        if not username:
            continue

        lowered = username.lower()
        for prefix in ("https://t.me/", "http://t.me/", "t.me/"):
            if lowered.startswith(prefix):
                username = username[len(prefix) :]
                break

        username = username.split("?", 1)[0].split("/", 1)[0].strip().lstrip("@")
        if not username:
            continue

        key = username.casefold()
        if key in seen:
            continue
        seen.add(key)
        normalized.append(f"@{username}")

    return tuple(normalized)


def _required_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise ConfigError(f"The {name} environment variable is required.")
    return value


def _parse_base_url(value: str) -> str:
    value = value.strip().rstrip("/")
    parsed = urlparse(value)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ConfigError(
            "BACKEND_BASE_URL must be an absolute http:// or https:// URL."
        )
    return value


def _parse_timeout(value: str) -> float:
    value = value.strip()
    if not value:
        return DEFAULT_REQUEST_TIMEOUT
    try:
        timeout = float(value)
    except ValueError as exc:
        raise ConfigError("REQUEST_TIMEOUT_SECONDS must be a number.") from exc
    if timeout <= 0:
        raise ConfigError("REQUEST_TIMEOUT_SECONDS must be greater than zero.")
    return timeout


def _parse_port(value: str) -> int | None:
    value = value.strip()
    if not value:
        return None
    try:
        port = int(value)
    except ValueError as exc:
        raise ConfigError("PORT must be an integer.") from exc
    if not 1 <= port <= 65535:
        raise ConfigError("PORT must be between 1 and 65535.")
    return port


@dataclass(frozen=True)
class BotConfig:
    bot_token: str
    backend_base_url: str
    internal_api_key: str
    admin_usernames: tuple[str, ...] = ()
    request_timeout: float = DEFAULT_REQUEST_TIMEOUT
    port: int | None = None
    log_level: str = "INFO"

    @classmethod
    def from_env(cls) -> "BotConfig":
        return cls(
            bot_token=_required_env("BOT_TOKEN"),
            backend_base_url=_parse_base_url(
                os.getenv("BACKEND_BASE_URL", DEFAULT_BACKEND_BASE_URL)
            ),
            internal_api_key=_required_env("INTERNAL_BOT_API_KEY"),
            admin_usernames=normalize_admin_usernames(
                os.getenv("ADMIN_USERNAMES", "")
            ),
            request_timeout=_parse_timeout(
                os.getenv("REQUEST_TIMEOUT_SECONDS", "")
            ),
            port=_parse_port(os.getenv("PORT", "")),
            log_level=(os.getenv("LOG_LEVEL", "INFO").strip().upper() or "INFO"),
        )
