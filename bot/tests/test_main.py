"""Application wiring tests (no Telegram network calls)."""

from __future__ import annotations

import unittest

from telegram.ext import (
    CommandHandler,
    ConversationHandler,
    MessageHandler,
    TypeHandler,
)

import main
from backend_api import BackendAPI
from bot_config import BotConfig
from handlers import enforce_private_chat, handle_menu_message


class ApplicationWiringTests(unittest.TestCase):
    def test_build_application_registers_menu_and_commands(self):
        config = BotConfig(
            bot_token="123456789:TEST-TOKEN",
            backend_base_url="http://backend.test",
            internal_api_key="test-key",
            admin_usernames=("@ADMIN1_ID",),
        )

        application = main.build_application(config)

        self.assertIsInstance(application.bot_data["api"], BackendAPI)
        self.assertEqual(application.bot_data["config"], config)
        self.assertIsNotNone(application.post_shutdown)

        group_zero = application.handlers[0]
        self.assertTrue(
            any(isinstance(handler, ConversationHandler) for handler in group_zero)
        )
        command_names = {
            command
            for handler in group_zero
            if isinstance(handler, CommandHandler)
            for command in handler.commands
        }
        self.assertEqual(command_names, {"start", "cancel"})

        self.assertTrue(
            any(
                isinstance(handler, MessageHandler)
                and handler.callback is handle_menu_message
                for handler in group_zero
            )
        )

        guard_group = application.handlers[-1]
        self.assertEqual(len(guard_group), 1)
        self.assertIsInstance(guard_group[0], TypeHandler)
        self.assertIs(guard_group[0].callback, enforce_private_chat)

    def test_backend_client_uses_configured_values(self):
        config = BotConfig(
            bot_token="123456789:TEST-TOKEN",
            backend_base_url="https://backend.example.com",
            internal_api_key="shared-key",
        )
        application = main.build_application(config)
        api = application.bot_data["api"]

        self.assertEqual(api._base_url, "https://backend.example.com")
        self.assertEqual(api._api_key, "shared-key")
        self.assertEqual(api._timeout, 10.0)
