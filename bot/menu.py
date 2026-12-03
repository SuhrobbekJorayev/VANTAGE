"""Main menu buttons and keyboard layout for the VANTAGE bot.

The button labels are taken verbatim from ``PROJECTS.md`` section 1.  The
registration-check label is spelled "o'tkanimni" in the specification; the
handler also accepts the "o'tganimni" variant that appears in task summaries.
"""

from telegram import KeyboardButton, ReplyKeyboardMarkup

REGISTER_BUTTON = "Ro'yxatdan o'tish"
ADMIN_BUTTON = "Adminga murojaat qilish"
RULES_BUTTON = "Ro'yxatdan o'tish qoidalari"
PLANS_BUTTON = "Ta'riflar"
CHECK_BUTTON = "Ro'yxatdan o'tkanimni tekshirish"
CHECK_BUTTON_ALT = "Ro'yxatdan o'tganimni tekshirish"

MENU_TEXTS = frozenset(
    {
        REGISTER_BUTTON,
        ADMIN_BUTTON,
        RULES_BUTTON,
        PLANS_BUTTON,
        CHECK_BUTTON,
        CHECK_BUTTON_ALT,
    }
)


def main_menu_keyboard() -> ReplyKeyboardMarkup:
    """Return the five-button menu in the layout shown in PROJECTS.md."""
    return ReplyKeyboardMarkup(
        [
            [KeyboardButton(REGISTER_BUTTON), KeyboardButton(ADMIN_BUTTON)],
            [KeyboardButton(RULES_BUTTON), KeyboardButton(PLANS_BUTTON)],
            [KeyboardButton(CHECK_BUTTON)],
        ],
        resize_keyboard=True,
        is_persistent=True,
    )
