"""User-facing texts for the VANTAGE Telegram bot.

The registration, rules, and admin-contact texts are copied verbatim from
``PROJECTS.md``.  Do not reword them without changing the specification.
The plan text replaces an internal placeholder with a user-facing explanation.
Texts for the registration-check flow and error states are not specified in
``PROJECTS.md``; they are kept short and in the same language.
"""

from __future__ import annotations

from collections.abc import Sequence

START_TEXT = "VANTAGE botiga xush kelibsiz!\n\nKerakli bo'limni tanlang."
MENU_PROMPT = "Kerakli bo'limni tanlang."
CANCELLED_TEXT = "Bekor qilindi. Kerakli bo'limni tanlang."

# --- Registration -----------------------------------------------------------
REGISTRATION_INTRO = (
    "Avval ro'yxatdan o'tish qoidalarini bilib olish tavfsiya qiliandi\n"
    "(ko'rish uchun Ro'yxatdan o'tish qoidalari tugmasini bosing).\n"
    "Username:"
)
USERNAME_PROMPT = "Username:"
LOGIN_PROMPT = "Login:"
PASSWORD_PROMPT = "Parol:"
REGISTRATION_SUCCESS_TEMPLATE = (
    "Muvaffaqiyatli ro'yxatdan o'tdingiz.\n"
    "Login: {login}\n"
    "Parol: {password}\n"
    "Web saytga kiring -> shu login va parol bilan kiring."
)

# --- Registration rules (verbatim from PROJECTS.md) -------------------------
RULES_TEXT = (
    "O'zingiz uchun akkount yarating.\n\n"
    "Username: Sizning platformadagi ismingiz\n"
    "Login va parol: Platoformaga kirish uchun foydalaniladi\n\n"
    "Uchalasini ham o'zingiz o'ylab toping.\n\n"
    "Qoidalar:\n"
    "1. Har biri kamida 4 ta belgilardan iborat bo'lsin.\n"
    "2. Parolda kamida 1 ta harf va 1 ta raqam bo'lishi kerak\n\n"
    "Adminga murojaat:\n"
    "Agar:\n"
    "1. ma'lumotlaringizni o'zgartirmoqchi bo'lsangiz\n"
    "2. platformadan foydalanishda qiyinchilik bo'lsa\n"
    "3. platformada yoki telegram botda xatolik bo'lsa\n\n"
    "adminga murojaat qiling"
)

# --- Plans (user-facing replacement for the PROJECTS.md placeholder) --------
PLANS_TEXT = (
    "Tariflar haqida\n\n"
    "- Free (Bepul): Platformadan foydalanish va cheklangan testlarni "
    "ishlash imkoniyati.\n"
    "- VIP: Free tarifidagi barcha imkoniyatlar va barcha testlardan "
    "foydalanish imkoniyati."
)

# --- Admin contact ----------------------------------------------------------
ADMIN_CONTACT_HEADER = "Adminlar telegram username lari:"
ADMIN_CONTACT_EMPTY = (
    "Adminlar telegram username lari:\n"
    "Hozircha adminlar sozlanmagan."
)


def build_admin_contact_text(usernames: Sequence[str]) -> str:
    """Build the numbered admin list exactly as shown in PROJECTS.md."""
    if not usernames:
        return ADMIN_CONTACT_EMPTY

    lines = [ADMIN_CONTACT_HEADER]
    lines.extend(f"{index}. {username}" for index, username in enumerate(usernames, 1))
    return "\n".join(lines)


# --- Registration check -----------------------------------------------------
CHECK_INTRO = "Ro'yxatdan o'tganingizni tekshirish uchun loginingizni kiriting:"
CHECK_SUCCESS_TEMPLATE = (
    "Siz ro'yxatdan o'tgansiz.\n"
    "Username: {username}\n"
    "Login: {login}"
)
CHECK_FAILED = "Login yoki parol noto'g'ri. Iltimos, qayta tekshiring."

# --- Errors -----------------------------------------------------------------
BACKEND_UNAVAILABLE = (
    "Server bilan aloqa o'rnatilmadi. Iltimos, birozdan so'ng qayta urinib ko'ring."
)
BOT_CONFIG_ERROR = (
    "Bot sozlamalarida xatolik yuz berdi. Iltimos, administratorga murojaat qiling."
)
GENERIC_ERROR = "Kutilmagan xatolik yuz berdi. Iltimos, qayta urinib ko'ring."
PRIVATE_CHAT_ONLY = (
    "Bu bot faqat shaxsiy chatda ishlaydi. Iltimos, botga shaxsiy xabar "
    "yuboring."
)
REGISTRATION_FAILED = (
    "Ro'yxatdan o'tish amalga oshmadi. Iltimos, qayta urinib ko'ring yoki "
    "administratorga murojaat qiling."
)
TELEGRAM_ID_TAKEN = (
    "Bu Telegram akkaunt allaqachon ro'yxatdan o'tgan. "
    "\"Ro'yxatdan o'tkanimni tekshirish\" tugmasidan foydalaning."
)
USERNAME_INVALID = "Username kamida 4 ta belgidan iborat bo'lishi kerak."
LOGIN_INVALID = "Login kamida 4 ta belgidan iborat bo'lishi kerak."
LOGIN_TAKEN = "Bu login allaqachon band. Boshqa login kiriting."
PASSWORD_TOO_SHORT = "Parol kamida 4 ta belgidan iborat bo'lishi kerak."
PASSWORD_LETTER = "Parolda kamida 1 ta harf bo'lishi kerak."
PASSWORD_DIGIT = "Parolda kamida 1 ta raqam bo'lishi kerak."

RETRY_PROMPTS = {
    "username": USERNAME_PROMPT,
    "login": LOGIN_PROMPT,
    "password": PASSWORD_PROMPT,
}
