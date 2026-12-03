"""Opt-in real integration test against a running Django backend.

Unlike the rest of this suite, this test is NOT mocked.  It is skipped unless
both variables are set:

    BOT_INTEGRATION_BASE_URL   e.g. http://127.0.0.1:8123
    BOT_INTEGRATION_API_KEY    the backend's INTERNAL_BOT_API_KEY

Point it only at a disposable/test backend: it creates one regular user.
The generated login starts with ``botit_`` so it can be cleaned up easily.
"""

from __future__ import annotations

import os
import random
import unittest
import uuid

from backend_api import (
    BackendAPI,
    BackendAuthenticationError,
    BackendValidationError,
)

BASE_URL = os.getenv("BOT_INTEGRATION_BASE_URL", "").strip()
API_KEY = os.getenv("BOT_INTEGRATION_API_KEY", "").strip()


@unittest.skipUnless(
    BASE_URL and API_KEY,
    "Set BOT_INTEGRATION_BASE_URL and BOT_INTEGRATION_API_KEY to run the real "
    "backend integration test.",
)
class BackendIntegrationTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.api = BackendAPI(BASE_URL, API_KEY, timeout=15.0)
        suffix = uuid.uuid4().hex[:12]
        self.telegram_id = random.SystemRandom().randint(10**12, 2**62)
        self.login = f"botit_{suffix}"
        self.username = f"Bot IT {suffix}"
        self.password = "Botpass123"

    async def asyncTearDown(self):
        await self.api.aclose()

    async def test_register_check_and_duplicate_against_real_backend(self):
        created = await self.api.register_user(
            telegram_id=self.telegram_id,
            username=self.username,
            login=self.login,
            password=self.password,
        )
        self.assertEqual(created["login"], self.login)
        self.assertEqual(created["username"], self.username)
        self.assertNotIn("password", created)

        checked = await self.api.check_registration(
            telegram_id=self.telegram_id,
            login=self.login,
            password=self.password,
        )
        self.assertIsNotNone(checked)
        self.assertTrue(checked["registered"])
        self.assertEqual(checked["user"]["login"], self.login)

        wrong_password = await self.api.check_registration(
            telegram_id=self.telegram_id,
            login=self.login,
            password="Wrongpass123",
        )
        self.assertIsNone(wrong_password)

        with self.assertRaises(BackendValidationError) as caught:
            await self.api.register_user(
                telegram_id=self.telegram_id,
                username=self.username,
                login=f"botit_other_{uuid.uuid4().hex[:8]}",
                password=self.password,
            )
        self.assertIn("telegram_id", caught.exception.errors)

    async def test_wrong_bot_key_is_rejected(self):
        bad_api = BackendAPI(
            BASE_URL, "definitely-wrong-bot-key", timeout=15.0
        )
        try:
            with self.assertRaises(BackendAuthenticationError):
                await bad_api.register_user(
                    telegram_id=random.SystemRandom().randint(10**12, 2**62),
                    username="Bot Key Check",
                    login=f"botit_key_{uuid.uuid4().hex[:8]}",
                    password="Botpass123",
                )
        finally:
            await bad_api.aclose()
