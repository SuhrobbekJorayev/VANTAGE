"""Handler-flow tests using a fake backend (no network, no Telegram API)."""

from __future__ import annotations

import unittest

import handlers
import messages
from backend_api import (
    BackendAuthenticationError,
    BackendUnavailable,
    BackendValidationError,
)
from menu import (
    ADMIN_BUTTON,
    CHECK_BUTTON,
    CHECK_BUTTON_ALT,
    PLANS_BUTTON,
    REGISTER_BUTTON,
    RULES_BUTTON,
)
from telegram.ext import ApplicationHandlerStop
from tests.helpers import FakeAPI, FakeContext, FakeUpdate


class RegistrationFlowTests(unittest.IsolatedAsyncioTestCase):
    async def test_full_registration_flow(self):
        api = FakeAPI(
            register_result={
                "id": 7,
                "login": "ali1234",
                "username": "Ali Valiyev",
            }
        )
        context = FakeContext(api)

        update = FakeUpdate(REGISTER_BUTTON, user_id=555000111)
        state = await handlers.start_registration(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data, {"flow": "register", "step": "username"})
        self.assertEqual(update.message.replies[-1]["text"], messages.REGISTRATION_INTRO)

        update = FakeUpdate("Ali Valiyev", user_id=555000111)
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["step"], "login")
        self.assertEqual(update.message.replies[-1]["text"], "Login:")

        update = FakeUpdate("ali1234", user_id=555000111)
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["step"], "password")
        self.assertEqual(update.message.replies[-1]["text"], "Parol:")

        update = FakeUpdate("secret123", user_id=555000111)
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertEqual(
            api.register_calls,
            [
                {
                    "telegram_id": 555000111,
                    "username": "Ali Valiyev",
                    "login": "ali1234",
                    "password": "secret123",
                }
            ],
        )
        reply = update.message.replies[-1]["text"]
        self.assertIn("Muvaffaqiyatli ro'yxatdan o'tdingiz.", reply)
        self.assertIn("Login: ali1234", reply)
        self.assertIn("Parol: secret123", reply)

    async def test_duplicate_login_retries_login_step(self):
        api = FakeAPI(
            register_error=BackendValidationError(
                {"login": "This login is already in use."}
            )
        )
        context = FakeContext(api)
        await handlers.start_registration(FakeUpdate(REGISTER_BUTTON), context)
        await handlers.handle_input(FakeUpdate("Ali"), context)
        await handlers.handle_input(FakeUpdate("taken123"), context)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)

        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["step"], "login")
        reply = update.message.replies[-1]["text"]
        self.assertIn(messages.LOGIN_TAKEN, reply)
        self.assertIn("Login:", reply)

    async def test_invalid_username_retries_username_step(self):
        api = FakeAPI(
            register_error=BackendValidationError(
                {"username": ["Username must contain at least 4 characters."]}
            )
        )
        context = FakeContext(api)
        await handlers.start_registration(FakeUpdate(REGISTER_BUTTON), context)
        await handlers.handle_input(FakeUpdate("Ali"), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["step"], "username")
        self.assertIn(messages.USERNAME_INVALID, update.message.replies[-1]["text"])

    async def test_password_without_digit_retries_password_step(self):
        api = FakeAPI(
            register_error=BackendValidationError(
                {"password": "Password must contain at least one digit."}
            )
        )
        context = FakeContext(api)
        await handlers.start_registration(FakeUpdate(REGISTER_BUTTON), context)
        await handlers.handle_input(FakeUpdate("Ali"), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("onlyletters")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["step"], "password")
        self.assertIn(messages.PASSWORD_DIGIT, update.message.replies[-1]["text"])

    async def test_duplicate_telegram_id_ends_flow(self):
        api = FakeAPI(
            register_error=BackendValidationError(
                {"telegram_id": "This Telegram ID is already associated with an account."}
            )
        )
        context = FakeContext(api)
        await handlers.start_registration(FakeUpdate(REGISTER_BUTTON), context)
        await handlers.handle_input(FakeUpdate("Ali"), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertIn(messages.TELEGRAM_ID_TAKEN, update.message.replies[-1]["text"])

    async def test_backend_unavailable_retries_password(self):
        api = FakeAPI(register_error=BackendUnavailable("timeout"))
        context = FakeContext(api)
        await handlers.start_registration(FakeUpdate(REGISTER_BUTTON), context)
        await handlers.handle_input(FakeUpdate("Ali"), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["step"], "password")
        reply = update.message.replies[-1]["text"]
        self.assertIn(messages.BACKEND_UNAVAILABLE, reply)
        self.assertIn("Parol:", reply)

    async def test_repeated_password_does_not_register_twice(self):
        api = FakeAPI()
        context = FakeContext(api)
        await handlers.start_registration(FakeUpdate(REGISTER_BUTTON), context)
        await handlers.handle_input(FakeUpdate("Ali"), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)
        await handlers.handle_input(FakeUpdate("secret123"), context)
        self.assertEqual(len(api.register_calls), 1)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(len(api.register_calls), 1)
        self.assertEqual(update.message.replies[-1]["text"], messages.MENU_PROMPT)

    async def test_invalid_bot_key_shows_configuration_error(self):
        api = FakeAPI(
            register_error=BackendAuthenticationError("Invalid bot API key.")
        )
        context = FakeContext(api)
        await handlers.start_registration(FakeUpdate(REGISTER_BUTTON), context)
        await handlers.handle_input(FakeUpdate("Ali"), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertIn(messages.BOT_CONFIG_ERROR, update.message.replies[-1]["text"])


class CheckRegistrationFlowTests(unittest.IsolatedAsyncioTestCase):
    async def test_check_success(self):
        api = FakeAPI(
            check_result={
                "registered": True,
                "user": {"id": 7, "login": "ali1234", "username": "Ali Valiyev"},
            }
        )
        context = FakeContext(api)

        update = FakeUpdate(CHECK_BUTTON)
        state = await handlers.start_check(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data, {"flow": "check", "step": "login"})

        update = FakeUpdate("ali1234")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(update.message.replies[-1]["text"], "Parol:")

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertEqual(
            api.check_calls,
            [
                {
                    "telegram_id": 555000111,
                    "login": "ali1234",
                    "password": "secret123",
                }
            ],
        )
        reply = update.message.replies[-1]["text"]
        self.assertIn("Siz ro'yxatdan o'tgansiz.", reply)
        self.assertIn("Ali Valiyev", reply)

    async def test_check_accepts_the_alternate_button_spelling(self):
        api = FakeAPI(check_result=None)
        context = FakeContext(api)
        update = FakeUpdate(CHECK_BUTTON_ALT)
        state = await handlers.start_check(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["flow"], "check")

    async def test_check_invalid_credentials_is_generic(self):
        api = FakeAPI(check_result=None)
        context = FakeContext(api)
        await handlers.start_check(FakeUpdate(CHECK_BUTTON), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("wrong123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertIn(messages.CHECK_FAILED, update.message.replies[-1]["text"])

    async def test_check_network_error_retries_password(self):
        api = FakeAPI(check_error=BackendUnavailable("down"))
        context = FakeContext(api)
        await handlers.start_check(FakeUpdate(CHECK_BUTTON), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["step"], "password")
        self.assertIn(messages.BACKEND_UNAVAILABLE, update.message.replies[-1]["text"])

    async def test_check_validation_error_is_generic(self):
        api = FakeAPI(
            check_error=BackendValidationError(
                {"password": ["This field may not be blank."]}
            )
        )
        context = FakeContext(api)
        await handlers.start_check(FakeUpdate(CHECK_BUTTON), context)
        await handlers.handle_input(FakeUpdate("ali1234"), context)

        update = FakeUpdate("secret123")
        state = await handlers.handle_input(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertIn(messages.CHECK_FAILED, update.message.replies[-1]["text"])


class MenuButtonTests(unittest.IsolatedAsyncioTestCase):
    async def test_private_chat_guard_allows_private_chats(self):
        update = FakeUpdate("salom", chat_type="private")
        context = FakeContext(FakeAPI())
        self.assertIsNone(
            await handlers.enforce_private_chat(update, context)
        )

    async def test_private_chat_guard_blocks_groups_and_channels(self):
        for chat_type in ("group", "supergroup", "channel"):
            with self.subTest(chat_type=chat_type):
                update = FakeUpdate("/start", chat_type=chat_type)
                context = FakeContext(FakeAPI())
                with self.assertRaises(ApplicationHandlerStop):
                    await handlers.enforce_private_chat(update, context)
                self.assertEqual(
                    update.message.replies[-1]["text"],
                    messages.PRIVATE_CHAT_ONLY,
                )

    async def _press(self, button: str):
        api = FakeAPI()
        context = FakeContext(
            api, user_data={"flow": "register", "step": "username"}
        )
        update = FakeUpdate(button)
        state = await handlers.handle_input(update, context)
        return state, context, update

    async def test_rules_button_works_inside_a_flow(self):
        state, context, update = await self._press(RULES_BUTTON)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertEqual(update.message.replies[-1]["text"], messages.RULES_TEXT)

    async def test_plans_button_works_inside_a_flow(self):
        state, context, update = await self._press(PLANS_BUTTON)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertEqual(update.message.replies[-1]["text"], messages.PLANS_TEXT)

    async def test_admin_button_uses_configured_usernames(self):
        state, context, update = await self._press(ADMIN_BUTTON)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(
            update.message.replies[-1]["text"],
            "Adminlar telegram username lari:\n"
            "1. @ADMIN1_ID\n"
            "2. @ADMIN2_ID",
        )

    async def test_register_button_restarts_the_flow(self):
        state, context, update = await self._press(REGISTER_BUTTON)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["flow"], "register")
        self.assertEqual(context.user_data["step"], "username")
        self.assertEqual(update.message.replies[-1]["text"], messages.REGISTRATION_INTRO)

    async def test_check_button_switches_to_check_flow(self):
        state, context, update = await self._press(CHECK_BUTTON)
        self.assertEqual(state, handlers.WAITING)
        self.assertEqual(context.user_data["flow"], "check")
        self.assertEqual(context.user_data["step"], "login")
        self.assertEqual(update.message.replies[-1]["text"], messages.CHECK_INTRO)

    async def test_start_and_cancel_clear_state(self):
        api = FakeAPI()
        context = FakeContext(api, user_data={"flow": "register", "step": "login"})
        update = FakeUpdate("/start")
        state = await handlers.start_command(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertEqual(update.message.replies[-1]["text"], messages.START_TEXT)

        context.user_data.update({"flow": "register", "step": "login"})
        update = FakeUpdate("/cancel")
        state = await handlers.cancel_command(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertEqual(update.message.replies[-1]["text"], messages.CANCELLED_TEXT)

    async def test_idle_rules_and_plans_buttons_work(self):
        for button, expected in (
            (RULES_BUTTON, messages.RULES_TEXT),
            (PLANS_BUTTON, messages.PLANS_TEXT),
        ):
            with self.subTest(button=button):
                context = FakeContext(FakeAPI())
                update = FakeUpdate(button)
                state = await handlers.handle_menu_message(update, context)
                self.assertEqual(state, handlers.ConversationHandler.END)
                self.assertEqual(context.user_data, {})
                self.assertEqual(update.message.replies[-1]["text"], expected)

    async def test_idle_admin_button_works(self):
        context = FakeContext(FakeAPI())
        update = FakeUpdate(ADMIN_BUTTON)
        state = await handlers.handle_menu_message(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(
            update.message.replies[-1]["text"],
            "Adminlar telegram username lari:\n"
            "1. @ADMIN1_ID\n"
            "2. @ADMIN2_ID",
        )

    async def test_idle_unknown_text_shows_the_menu(self):
        context = FakeContext(
            FakeAPI(), user_data={"flow": "register", "step": "username"}
        )
        update = FakeUpdate("salom")
        state = await handlers.handle_menu_message(update, context)
        self.assertEqual(state, handlers.ConversationHandler.END)
        self.assertEqual(context.user_data, {})
        self.assertEqual(update.message.replies[-1]["text"], messages.MENU_PROMPT)


class ValidationFeedbackTests(unittest.TestCase):
    def test_maps_every_backend_field(self):
        self.assertEqual(
            handlers.validation_feedback(
                {"telegram_id": "This Telegram ID is already associated with an account."}
            ),
            (None, messages.TELEGRAM_ID_TAKEN),
        )
        self.assertEqual(
            handlers.validation_feedback(
                {"username": "Username must contain at least 4 characters."}
            ),
            ("username", messages.USERNAME_INVALID),
        )
        self.assertEqual(
            handlers.validation_feedback(
                {"login": "This login is already in use."}
            ),
            ("login", messages.LOGIN_TAKEN),
        )
        self.assertEqual(
            handlers.validation_feedback(
                {"login": "Login must contain at least 4 characters."}
            ),
            ("login", messages.LOGIN_INVALID),
        )
        self.assertEqual(
            handlers.validation_feedback(
                {"password": "Password must contain at least one letter."}
            ),
            ("password", messages.PASSWORD_LETTER),
        )
        self.assertEqual(
            handlers.validation_feedback(
                {"password": "Password must contain at least one digit."}
            ),
            ("password", messages.PASSWORD_DIGIT),
        )
        self.assertEqual(
            handlers.validation_feedback(
                {"password": "Password must contain at least 4 characters."}
            ),
            ("password", messages.PASSWORD_TOO_SHORT),
        )
        self.assertEqual(
            handlers.validation_feedback({"detail": "Free plan missing"}),
            (None, messages.REGISTRATION_FAILED),
        )
