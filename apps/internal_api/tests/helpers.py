from django.test import override_settings
from rest_framework.test import APIClient, APITestCase

from apps.users.models import User


INTERNAL_API_KEY = "test-internal-bot-api-key"
REGISTER_URL = "/api/internal/users/register/"
CHECK_REGISTRATION_URL = "/api/internal/users/check-registration/"


@override_settings(INTERNAL_BOT_API_KEY=INTERNAL_API_KEY)
class BaseInternalAPITestCase(APITestCase):
    def setUp(self):
        self.client = APIClient(HTTP_HOST="localhost")

    def bot_post(self, url, data, *, key=INTERNAL_API_KEY):
        extra = {}
        if key is not None:
            extra["HTTP_X_INTERNAL_BOT_KEY"] = key
        return self.client.post(url, data, format="json", **extra)

    def registration_payload(self, **overrides):
        data = {
            "telegram_id": 100000001,
            "username": "Student One",
            "login": "student01",
            "password": "Secret123",
        }
        data.update(overrides)
        return data

    def create_user(
        self,
        *,
        telegram_id=100000001,
        username="Student One",
        login="student01",
        password="Secret123",
        **extra_fields,
    ):
        return User.objects.create_user(
            login=login,
            username=username,
            password=password,
            telegram_id=telegram_id,
            **extra_fields,
        )

    def assert_invalid_credentials(self, response):
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data, {"detail": "Invalid login or password."})
