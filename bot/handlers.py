"""Telegram update handlers and the menu state machine."""

from __future__ import annotations

import logging
import re

from telegram import Chat, Update
from telegram.ext import (
    ApplicationHandlerStop,
    CommandHandler,
    ContextTypes,
    ConversationHandler,
    MessageHandler,
    filters,
)

from backend_api import (
    BackendAPI,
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
    main_menu_keyboard,
)
from messages import (
    BACKEND_UNAVAILABLE,
    BOT_CONFIG_ERROR,
    CANCELLED_TEXT,
    CHECK_FAILED,
    CHECK_INTRO,
    CHECK_SUCCESS_TEMPLATE,
    GENERIC_ERROR,
    LOGIN_INVALID,
    LOGIN_PROMPT,
    LOGIN_TAKEN,
    MENU_PROMPT,
    PASSWORD_DIGIT,
    PASSWORD_LETTER,
    PASSWORD_PROMPT,
    PASSWORD_TOO_SHORT,
    PLANS_TEXT,
    PRIVATE_CHAT_ONLY,
    REGISTRATION_FAILED,
    REGISTRATION_INTRO,
    REGISTRATION_SUCCESS_TEMPLATE,
    RETRY_PROMPTS,
    RULES_TEXT,
    START_TEXT,
    TELEGRAM_ID_TAKEN,
    USERNAME_INVALID,
    USERNAME_PROMPT,
    build_admin_contact_text,
)

logger = logging.getLogger(__name__)

WAITING = 1

REGISTER_PATTERN = re.compile(r"^Ro'yxatdan o'tish$")
CHECK_PATTERN = re.compile(r"^Ro'yxatdan o'(?:tkanimni|tganimni) tekshirish$")


def _normalize_menu_text(text: str) -> str:
    return text.strip().replace("\u2019", "'")


async def _reply(update: Update, text: str) -> None:
    await update.effective_message.reply_text(
        text, reply_markup=main_menu_keyboard()
    )


async def enforce_private_chat(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> None:
    """Refuse group/channel usage so credentials are never shown publicly."""
    chat = update.effective_chat
    if chat is None or chat.type == Chat.PRIVATE:
        return

    if update.effective_message is not None:
        try:
            await update.effective_message.reply_text(PRIVATE_CHAT_ONLY)
        except Exception:
            logger.warning("Could not send the private-chat notice.")
    raise ApplicationHandlerStop


def _api(context: ContextTypes.DEFAULT_TYPE) -> BackendAPI:
    return context.application.bot_data["api"]


def _admin_usernames(context: ContextTypes.DEFAULT_TYPE) -> tuple[str, ...]:
    config = context.application.bot_data.get("config")
    return tuple(getattr(config, "admin_usernames", ()) or ())


def validation_feedback(errors: dict[str, str]) -> tuple[str | None, str]:
    """Map backend field errors to a retry field and an Uzbek message.

    ``None`` as the field means the flow cannot continue (for example the
    Telegram account or login is already taken, or the backend reported a
    non-field failure).
    """
    if "telegram_id" in errors:
        return None, TELEGRAM_ID_TAKEN

    username_error = errors.get("username")
    if username_error:
        return "username", USERNAME_INVALID

    login_error = errors.get("login")
    if login_error:
        if "already in use" in login_error.lower():
            return "login", LOGIN_TAKEN
        return "login", LOGIN_INVALID

    password_error = errors.get("password")
    if password_error:
        lowered = password_error.lower()
        if "at least one letter" in lowered:
            return "password", PASSWORD_LETTER
        if "at least one digit" in lowered:
            return "password", PASSWORD_DIGIT
        return "password", PASSWORD_TOO_SHORT

    return None, REGISTRATION_FAILED


async def start_command(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    """Handle /start and always show the five-button menu."""
    context.user_data.clear()
    await _reply(update, START_TEXT)
    return ConversationHandler.END


async def cancel_command(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    """Handle /cancel from inside or outside a menu flow."""
    context.user_data.clear()
    await _reply(update, CANCELLED_TEXT)
    return ConversationHandler.END


async def _begin_registration(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    context.user_data.clear()
    context.user_data["flow"] = "register"
    context.user_data["step"] = "username"
    await _reply(update, REGISTRATION_INTRO)
    return WAITING


async def _begin_check(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    context.user_data.clear()
    context.user_data["flow"] = "check"
    context.user_data["step"] = "login"
    await _reply(update, CHECK_INTRO)
    return WAITING


async def start_registration(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    return await _begin_registration(update, context)


async def start_check(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    return await _begin_check(update, context)


async def _handle_static_button(
    update: Update, context: ContextTypes.DEFAULT_TYPE, text: str
) -> bool:
    """Reply to the three informational buttons; return whether it matched."""
    if text == RULES_BUTTON:
        context.user_data.clear()
        await _reply(update, RULES_TEXT)
        return True

    if text == PLANS_BUTTON:
        context.user_data.clear()
        await _reply(update, PLANS_TEXT)
        return True

    if text == ADMIN_BUTTON:
        context.user_data.clear()
        usernames = _admin_usernames(context)
        await _reply(update, build_admin_contact_text(usernames))
        return True

    return False


async def _handle_menu_button(
    update: Update, context: ContextTypes.DEFAULT_TYPE, text: str
) -> int | None:
    if await _handle_static_button(update, context, text):
        return ConversationHandler.END

    if text == REGISTER_BUTTON:
        return await _begin_registration(update, context)

    if text in (CHECK_BUTTON, CHECK_BUTTON_ALT):
        return await _begin_check(update, context)

    return None


async def handle_menu_message(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    """Handle informational buttons and stray text while no flow is active.

    Registration and registration-check buttons are handled by the
    ConversationHandler entry points before this handler runs.
    """
    text = _normalize_menu_text(update.effective_message.text or "")
    if await _handle_static_button(update, context, text):
        return ConversationHandler.END

    context.user_data.clear()
    await _reply(update, MENU_PROMPT)
    return ConversationHandler.END


async def _submit_registration(
    update: Update, context: ContextTypes.DEFAULT_TYPE, password: str
) -> int:
    username = str(context.user_data.get("username", ""))
    login = str(context.user_data.get("login", ""))
    password = password.strip()

    if not username or not login:
        return await _begin_registration(update, context)

    try:
        created = await _api(context).register_user(
            telegram_id=update.effective_user.id,
            username=username,
            login=login,
            password=password,
        )
    except BackendValidationError as exc:
        field, message = validation_feedback(exc.errors)
        if field is None:
            context.user_data.clear()
            await _reply(update, message)
            return ConversationHandler.END

        context.user_data["step"] = field
        await _reply(update, f"{message}\n\n{RETRY_PROMPTS[field]}")
        return WAITING
    except BackendAuthenticationError:
        logger.error("The backend rejected the internal bot API key.")
        context.user_data.clear()
        await _reply(update, BOT_CONFIG_ERROR)
        return ConversationHandler.END
    except BackendUnavailable:
        logger.warning("The backend was unavailable during registration.")
        context.user_data["step"] = "password"
        await _reply(update, f"{BACKEND_UNAVAILABLE}\n\n{PASSWORD_PROMPT}")
        return WAITING

    context.user_data.clear()
    await _reply(
        update,
        REGISTRATION_SUCCESS_TEMPLATE.format(
            login=created.get("login", login),
            password=password,
        ),
    )
    return ConversationHandler.END


async def _submit_check(
    update: Update, context: ContextTypes.DEFAULT_TYPE, password: str
) -> int:
    login = str(context.user_data.get("login", ""))
    password = password.strip()

    if not login:
        return await _begin_check(update, context)

    try:
        result = await _api(context).check_registration(
            telegram_id=update.effective_user.id,
            login=login,
            password=password,
        )
    except BackendAuthenticationError:
        logger.error("The backend rejected the internal bot API key.")
        context.user_data.clear()
        await _reply(update, BOT_CONFIG_ERROR)
        return ConversationHandler.END
    except BackendValidationError:
        # The check endpoint only rejects blank or over-long credentials.
        # Treat those like any other failed verification.
        context.user_data.clear()
        await _reply(update, CHECK_FAILED)
        return ConversationHandler.END
    except BackendUnavailable:
        logger.warning("The backend was unavailable during registration check.")
        context.user_data["step"] = "password"
        await _reply(update, f"{BACKEND_UNAVAILABLE}\n\n{PASSWORD_PROMPT}")
        return WAITING

    context.user_data.clear()
    if result is None:
        await _reply(update, CHECK_FAILED)
        return ConversationHandler.END

    user = result.get("user") or {}
    await _reply(
        update,
        CHECK_SUCCESS_TEMPLATE.format(
            username=user.get("username", "-"),
            login=user.get("login", login),
        ),
    )
    return ConversationHandler.END


async def _handle_registration_input(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE,
    step: str,
    text: str,
) -> int:
    if step == "username":
        username = text.strip()
        if not username:
            await _reply(update, USERNAME_PROMPT)
            return WAITING
        context.user_data["username"] = username
        context.user_data["step"] = "login"
        await _reply(update, LOGIN_PROMPT)
        return WAITING

    if step == "login":
        login = text.strip()
        if not login:
            await _reply(update, LOGIN_PROMPT)
            return WAITING
        context.user_data["login"] = login
        context.user_data["step"] = "password"
        await _reply(update, PASSWORD_PROMPT)
        return WAITING

    if step == "password":
        return await _submit_registration(update, context, text)

    context.user_data.clear()
    await _reply(update, MENU_PROMPT)
    return ConversationHandler.END


async def _handle_check_input(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE,
    step: str,
    text: str,
) -> int:
    if step == "login":
        login = text.strip()
        if not login:
            await _reply(update, CHECK_INTRO)
            return WAITING
        context.user_data["login"] = login
        context.user_data["step"] = "password"
        await _reply(update, PASSWORD_PROMPT)
        return WAITING

    if step == "password":
        return await _submit_check(update, context, text)

    context.user_data.clear()
    await _reply(update, MENU_PROMPT)
    return ConversationHandler.END


async def handle_input(
    update: Update, context: ContextTypes.DEFAULT_TYPE
) -> int:
    """Handle one text message while a menu flow is active."""
    text = update.effective_message.text or ""
    menu_result = await _handle_menu_button(
        update, context, _normalize_menu_text(text)
    )
    if menu_result is not None:
        return menu_result

    flow = context.user_data.get("flow")
    step = context.user_data.get("step", "")

    if flow == "register":
        return await _handle_registration_input(update, context, step, text)
    if flow == "check":
        return await _handle_check_input(update, context, step, text)

    context.user_data.clear()
    await _reply(update, MENU_PROMPT)
    return ConversationHandler.END


async def on_error(
    update: object, context: ContextTypes.DEFAULT_TYPE
) -> None:
    """Log unexpected errors without exposing secrets or user input."""
    logger.error(
        "Unhandled bot error: %s",
        type(context.error).__name__,
        exc_info=context.error,
    )
    if context.user_data is not None:
        context.user_data.clear()

    if isinstance(update, Update) and update.effective_message is not None:
        try:
            await update.effective_message.reply_text(
                GENERIC_ERROR, reply_markup=main_menu_keyboard()
            )
        except Exception:  # pragma: no cover - Telegram is unavailable too
            logger.exception("Could not deliver the generic error message.")


def build_conversation_handler() -> ConversationHandler:
    """Build the state machine for the registration and check flows."""
    return ConversationHandler(
        entry_points=[
            MessageHandler(filters.Regex(REGISTER_PATTERN), start_registration),
            MessageHandler(filters.Regex(CHECK_PATTERN), start_check),
        ],
        states={
            WAITING: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, handle_input)
            ],
        },
        fallbacks=[
            CommandHandler("cancel", cancel_command),
            CommandHandler("start", start_command),
        ],
        allow_reentry=False,
        name="vantage_menu_flow",
    )


__all__ = [
    "build_conversation_handler",
    "cancel_command",
    "enforce_private_chat",
    "handle_input",
    "handle_menu_message",
    "on_error",
    "start_check",
    "start_command",
    "start_registration",
    "validation_feedback",
]
