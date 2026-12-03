"""Shared fakes for bot handler tests (no network, no Telegram API)."""

from __future__ import annotations

from types import SimpleNamespace

from bot_config import BotConfig


TEST_CONFIG = BotConfig(
    bot_token="123456789:TEST-TOKEN",
    backend_base_url="http://backend.test",
    internal_api_key="test-internal-key",
    admin_usernames=("@ADMIN1_ID", "@ADMIN2_ID"),
)


class FakeMessage:
    def __init__(self, text: str):
        self.text = text
        self.replies: list[dict] = []

    async def reply_text(self, text: str, reply_markup=None, **kwargs) -> "FakeMessage":
        self.replies.append({"text": text, "reply_markup": reply_markup})
        return self


class FakeUser:
    def __init__(self, user_id: int):
        self.id = user_id


class FakeUpdate:
    def __init__(
        self, text: str, user_id: int = 555000111, chat_type: str = "private"
    ):
        self.message = FakeMessage(text)
        self.effective_message = self.message
        self.effective_user = FakeUser(user_id)
        self.effective_chat = SimpleNamespace(id=user_id, type=chat_type)


class FakeApplication:
    def __init__(self, api):
        self.bot_data = {"api": api, "config": TEST_CONFIG}


class FakeContext:
    def __init__(self, api, user_data: dict | None = None):
        self.application = FakeApplication(api)
        self.user_data = dict(user_data or {})
        self.chat_data: dict = {}
        self.bot = None
        self.error: BaseException | None = None


class FakeAPI:
    def __init__(
        self,
        *,
        register_result: dict | None = None,
        check_result: dict | None = None,
        register_error: BaseException | None = None,
        check_error: BaseException | None = None,
    ):
        self.register_result = register_result or {
            "id": 1,
            "login": "ali1234",
            "username": "Ali Valiyev",
        }
        self.check_result = check_result
        self.register_error = register_error
        self.check_error = check_error
        self.register_calls: list[dict] = []
        self.check_calls: list[dict] = []

    async def register_user(self, **kwargs):
        self.register_calls.append(kwargs)
        if self.register_error is not None:
            raise self.register_error
        return self.register_result

    async def check_registration(self, **kwargs):
        self.check_calls.append(kwargs)
        if self.check_error is not None:
            raise self.check_error
        return self.check_result
