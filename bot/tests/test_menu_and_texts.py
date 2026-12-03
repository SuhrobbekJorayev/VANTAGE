"""Tests for the exact menu labels, layout, and PROJECTS.md texts."""

from __future__ import annotations

import unittest

from menu import (
    ADMIN_BUTTON,
    CHECK_BUTTON,
    CHECK_BUTTON_ALT,
    PLANS_BUTTON,
    REGISTER_BUTTON,
    RULES_BUTTON,
    main_menu_keyboard,
)
from handlers import CHECK_PATTERN, REGISTER_PATTERN
from messages import (
    ADMIN_CONTACT_HEADER,
    PLANS_TEXT,
    REGISTRATION_INTRO,
    REGISTRATION_SUCCESS_TEMPLATE,
    RULES_TEXT,
    build_admin_contact_text,
)


class MenuTests(unittest.TestCase):
    def test_keyboard_has_the_five_spec_buttons_in_order(self):
        keyboard = main_menu_keyboard()
        rows = [[button.text for button in row] for row in keyboard.keyboard]

        self.assertEqual(
            rows,
            [
                [REGISTER_BUTTON, ADMIN_BUTTON],
                [RULES_BUTTON, PLANS_BUTTON],
                [CHECK_BUTTON],
            ],
        )
        self.assertEqual(
            {
                REGISTER_BUTTON,
                ADMIN_BUTTON,
                RULES_BUTTON,
                PLANS_BUTTON,
                CHECK_BUTTON,
            },
            {
                "Ro'yxatdan o'tish",
                "Adminga murojaat qilish",
                "Ro'yxatdan o'tish qoidalari",
                "Ta'riflar",
                "Ro'yxatdan o'tkanimni tekshirish",
            },
        )
        self.assertEqual(CHECK_BUTTON_ALT, "Ro'yxatdan o'tganimni tekshirish")

    def test_keyboard_is_resized_and_persistent(self):
        keyboard = main_menu_keyboard()
        self.assertTrue(keyboard.resize_keyboard)
        self.assertTrue(keyboard.is_persistent)

    def test_entry_patterns_match_only_their_buttons(self):
        self.assertIsNotNone(REGISTER_PATTERN.match(REGISTER_BUTTON))
        self.assertIsNone(REGISTER_PATTERN.match(RULES_BUTTON))
        self.assertIsNone(REGISTER_PATTERN.match(CHECK_BUTTON))
        self.assertIsNotNone(CHECK_PATTERN.match(CHECK_BUTTON))
        self.assertIsNotNone(CHECK_PATTERN.match(CHECK_BUTTON_ALT))
        self.assertIsNone(CHECK_PATTERN.match(REGISTER_BUTTON))


class TextTests(unittest.TestCase):
    def test_registration_intro_matches_spec(self):
        self.assertEqual(
            REGISTRATION_INTRO,
            "Avval ro'yxatdan o'tish qoidalarini bilib olish tavfsiya qiliandi\n"
            "(ko'rish uchun Ro'yxatdan o'tish qoidalari tugmasini bosing).\n"
            "Username:",
        )

    def test_rules_text_matches_spec(self):
        for line in (
            "O'zingiz uchun akkount yarating.",
            "Username: Sizning platformadagi ismingiz",
            "Login va parol: Platoformaga kirish uchun foydalaniladi",
            "Uchalasini ham o'zingiz o'ylab toping.",
            "1. Har biri kamida 4 ta belgilardan iborat bo'lsin.",
            "2. Parolda kamida 1 ta harf va 1 ta raqam bo'lishi kerak",
            "adminga murojaat qiling",
        ):
            self.assertIn(line, RULES_TEXT)

    def test_plans_text_explains_available_plans(self):
        self.assertEqual(
            PLANS_TEXT,
            "Tariflar haqida\n\n"
            "- Free (Bepul): Platformadan foydalanish va cheklangan testlarni "
            "ishlash imkoniyati.\n"
            "- VIP: Free tarifidagi barcha imkoniyatlar va barcha testlardan "
            "foydalanish imkoniyati.",
        )
        self.assertNotIn("subsciption.user.plan", PLANS_TEXT)

    def test_admin_contact_text_is_numbered(self):
        self.assertEqual(
            build_admin_contact_text(("@ADMIN1_ID", "@ADMIN2_ID")),
            "Adminlar telegram username lari:\n"
            "1. @ADMIN1_ID\n"
            "2. @ADMIN2_ID",
        )
        self.assertTrue(
            build_admin_contact_text(()).startswith(ADMIN_CONTACT_HEADER)
        )

    def test_success_text_includes_credentials(self):
        text = REGISTRATION_SUCCESS_TEMPLATE.format(
            login="ali1234", password="secret123"
        )
        self.assertIn("Muvaffaqiyatli ro'yxatdan o'tdingiz.", text)
        self.assertIn("Login: ali1234", text)
        self.assertIn("Parol: secret123", text)
        self.assertIn(
            "Web saytga kiring -> shu login va parol bilan kiring.", text
        )
