import hmac

from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed


INTERNAL_BOT_API_KEY_HEADER = "X-Internal-Bot-Key"


class InternalBotPrincipal:
    """Lightweight principal for an authenticated server-to-server caller.

    Internal endpoints are not tied to a Django user account, so this object
    only satisfies DRF's authentication interface and never grants staff or
    superuser access.
    """

    is_authenticated = True
    is_anonymous = False
    is_active = True
    is_staff = False
    is_superuser = False
    pk = None

    def __str__(self):
        return "internal-bot"


class InternalBotAuthentication(BaseAuthentication):
    """Authenticate the trusted Telegram bot with a shared API key header."""

    def authenticate(self, request):
        supplied_key = request.headers.get(INTERNAL_BOT_API_KEY_HEADER)
        if supplied_key is None:
            return None

        expected_key = getattr(settings, "INTERNAL_BOT_API_KEY", "") or ""
        if not expected_key:
            # An unset key disables the internal API rather than accepting all
            # callers with an empty header.
            raise AuthenticationFailed("Internal API access is not configured.")

        if not hmac.compare_digest(
            supplied_key.encode("utf-8"), expected_key.encode("utf-8")
        ):
            raise AuthenticationFailed("Invalid bot API key.")

        return InternalBotPrincipal(), "internal-bot"

    def authenticate_header(self, request):
        return 'BotKey realm="internal-api"'
