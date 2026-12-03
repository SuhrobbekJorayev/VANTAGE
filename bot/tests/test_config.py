"""Tests for environment configuration and admin username normalization."""

from __future__ import annotations

import os
import unittest
from unittest.mock import patch

from bot_config import (
    ConfigError,
    BotConfig,
    normalize_admin_usernames,
)


class AdminUsernameTests(unittest.TestCase):
    def test_normalizes_at_prefix_plain_and_links(self):
        self.assertEqual(
            normalize_admin_usernames(
                "@Admin1, admin2, https://t.me/admin3, t.me/admin4"
            ),
            ("@Admin1", "@admin2", "@admin3", "@admin4"),
        )

    def test_drops_empty_duplicates_and_query_strings(self):
        self.assertEqual(
            normalize_admin_usernames(" @admin1 , , @ADMIN1, t.me/admin1?x=1 "),
            ("@admin1",),
        )

    def test_empty_value_produces_empty_tuple(self):
        self.assertEqual(normalize_admin_usernames(""), ())
        self.assertEqual(normalize_admin_usernames(" , @ , "), ())


class BotConfigTests(unittest.TestCase):
    def test_from_env_reads_all_values(self):
        env = {
            "BOT_TOKEN": "123:token",
            "BACKEND_BASE_URL": "https://backend.example.com/",
            "INTERNAL_BOT_API_KEY": "shared-key",
            "ADMIN_USERNAMES": "@one,two",
            "REQUEST_TIMEOUT_SECONDS": "12.5",
            "PORT": "8080",
            "LOG_LEVEL": "debug",
        }
        with patch.dict(os.environ, env, clear=True):
            config = BotConfig.from_env()

        self.assertEqual(config.bot_token, "123:token")
        self.assertEqual(config.backend_base_url, "https://backend.example.com")
        self.assertEqual(config.internal_api_key, "shared-key")
        self.assertEqual(config.admin_usernames, ("@one", "@two"))
        self.assertEqual(config.request_timeout, 12.5)
        self.assertEqual(config.port, 8080)
        self.assertEqual(config.log_level, "DEBUG")

    def test_defaults_for_optional_values(self):
        env = {
            "BOT_TOKEN": "123:token",
            "INTERNAL_BOT_API_KEY": "shared-key",
        }
        with patch.dict(os.environ, env, clear=True):
            config = BotConfig.from_env()

        self.assertEqual(config.backend_base_url, "http://127.0.0.1:8000")
        self.assertEqual(config.request_timeout, 10.0)
        self.assertIsNone(config.port)
        self.assertEqual(config.admin_usernames, ())

    def test_missing_required_values_raise(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaisesRegex(ConfigError, "BOT_TOKEN"):
                BotConfig.from_env()

        with patch.dict(
            os.environ, {"BOT_TOKEN": "123:token"}, clear=True
        ):
            with self.assertRaisesRegex(ConfigError, "INTERNAL_BOT_API_KEY"):
                BotConfig.from_env()

    def test_invalid_url_timeout_and_port_raise(self):
        base = {
            "BOT_TOKEN": "123:token",
            "INTERNAL_BOT_API_KEY": "shared-key",
        }
        for extra, pattern in (
            ({"BACKEND_BASE_URL": "backend.example.com"}, "BACKEND_BASE_URL"),
            ({"BACKEND_BASE_URL": "ftp://backend.example.com"}, "BACKEND_BASE_URL"),
            ({"REQUEST_TIMEOUT_SECONDS": "zero"}, "REQUEST_TIMEOUT_SECONDS"),
            ({"REQUEST_TIMEOUT_SECONDS": "0"}, "REQUEST_TIMEOUT_SECONDS"),
            ({"PORT": "not-a-port"}, "PORT"),
            ({"PORT": "70000"}, "PORT"),
        ):
            with self.subTest(extra=extra):
                with patch.dict(os.environ, {**base, **extra}, clear=True):
                    with self.assertRaisesRegex(ConfigError, pattern):
                        BotConfig.from_env()
