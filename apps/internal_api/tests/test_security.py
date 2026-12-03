from django.test import override_settings
from rest_framework_simplejwt.tokens import RefreshToken

from .helpers import (
    CHECK_REGISTRATION_URL,
    INTERNAL_API_KEY,
    REGISTER_URL,
    BaseInternalAPITestCase,
)


class InternalAPISecurityTests(BaseInternalAPITestCase):
    def test_missing_api_key_is_rejected(self):
        response = self.bot_post(
            REGISTER_URL, self.registration_payload(), key=None
        )

        self.assertEqual(response.status_code, 401)
        self.assertNotIn("id", response.data)

    def test_invalid_api_key_is_rejected(self):
        response = self.bot_post(
            REGISTER_URL, self.registration_payload(), key="wrong-key"
        )

        self.assertEqual(response.status_code, 401)
        self.assertNotIn("id", response.data)

    def test_api_key_in_body_is_not_accepted(self):
        payload = self.registration_payload()
        payload["api_key"] = INTERNAL_API_KEY

        response = self.bot_post(REGISTER_URL, payload, key=None)

        self.assertEqual(response.status_code, 401)

    @override_settings(INTERNAL_BOT_API_KEY="")
    def test_unconfigured_api_key_disables_internal_api(self):
        response = self.bot_post(
            REGISTER_URL,
            self.registration_payload(),
            key="anything",
        )

        self.assertEqual(response.status_code, 401)

    def test_valid_api_key_is_accepted(self):
        response = self.bot_post(REGISTER_URL, self.registration_payload())

        self.assertEqual(response.status_code, 201)

    def test_public_jwt_does_not_grant_internal_access(self):
        user = self.create_user()
        access = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        response = self.client.post(
            CHECK_REGISTRATION_URL,
            {
                "telegram_id": 100000001,
                "login": "student01",
                "password": "Secret123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    def test_internal_responses_never_expose_the_api_key(self):
        response = self.bot_post(REGISTER_URL, self.registration_payload())

        self.assertEqual(response.status_code, 201)
        self.assertNotIn(INTERNAL_API_KEY, response.content.decode())
