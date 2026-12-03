"""Entry point for the VANTAGE Telegram bot service."""

from __future__ import annotations

import logging
import os
import sys

from telegram import Update
from telegram.error import InvalidToken
from telegram.ext import (
    Application,
    ApplicationBuilder,
    CommandHandler,
    MessageHandler,
    TypeHandler,
    filters,
)

from backend_api import BackendAPI
from bot_config import BotConfig, ConfigError
from handlers import (
    build_conversation_handler,
    cancel_command,
    enforce_private_chat,
    handle_menu_message,
    on_error,
    start_command,
)
from health_server import start_health_server

logger = logging.getLogger(__name__)


def build_application(config: BotConfig) -> Application:
    """Wire configuration, the backend client, and all handlers together."""
    api = BackendAPI(
        config.backend_base_url,
        config.internal_api_key,
        timeout=config.request_timeout,
    )

    application = (
        ApplicationBuilder()
        .token(config.bot_token)
        .connect_timeout(20.0)
        .read_timeout(20.0)
        .write_timeout(20.0)
        .pool_timeout(20.0)
        .build()
    )
    application.bot_data["config"] = config
    application.bot_data["api"] = api

    # Registration replies contain login and password, so the bot only serves
    # private chats.  Group/channel updates stop before any other handler runs.
    application.add_handler(
        TypeHandler(Update, enforce_private_chat), group=-1
    )

    # The conversation owns the two stateful buttons.  The remaining buttons
    # (rules, plans, admin contact) are stateless and are handled even when no
    # conversation is active.  These handlers share group 0, and PTB stops
    # after the first matching handler, so there are no duplicate replies.
    application.add_handler(build_conversation_handler(), group=0)
    application.add_handler(CommandHandler("start", start_command), group=0)
    application.add_handler(CommandHandler("cancel", cancel_command), group=0)
    application.add_handler(
        MessageHandler(filters.TEXT & ~filters.COMMAND, handle_menu_message),
        group=0,
    )
    application.add_error_handler(on_error)

    async def close_api(app: Application) -> None:
        client = app.bot_data.get("api")
        if client is not None:
            await client.aclose()

    # ``post_shutdown`` is a callback attribute on Application, not a
    # registration method (PTB calls it with the application instance).
    application.post_shutdown = close_api
    return application


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )

    try:
        config = BotConfig.from_env()
    except ConfigError as exc:
        logger.error("Configuration error: %s", exc)
        return 1

    logging.getLogger().setLevel(
        getattr(logging, config.log_level, logging.INFO)
    )

    if not os.getenv("BACKEND_BASE_URL", "").strip():
        logger.warning(
            "BACKEND_BASE_URL is not set; defaulting to %s. Set it in "
            "production.",
            config.backend_base_url,
        )
    if not config.admin_usernames:
        logger.warning(
            "ADMIN_USERNAMES is empty; the admin contact button will show a "
            "placeholder instead of usernames."
        )

    try:
        application = build_application(config)
    except InvalidToken:
        logger.error("BOT_TOKEN is not a valid Telegram bot token.")
        return 1

    health_server = None
    if config.port is not None:
        try:
            health_server = start_health_server(config.port)
        except OSError as exc:
            logger.error(
                "Could not start the health server on port %s: %s",
                config.port,
                exc,
            )
            return 1
        logger.info("Health server listening on 0.0.0.0:%s", config.port)

    try:
        application.run_polling(allowed_updates=Update.ALL_TYPES)
    finally:
        if health_server is not None:
            health_server.shutdown()
            health_server.server_close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
