from .helpers import (
    CHECK_REGISTRATION_URL,
    BaseInternalAPITestCase,
)


class CheckRegistrationTests(BaseInternalAPITestCase):
    def setUp(self):
        super().setUp()
        self.user = self.create_user()

    def check_payload(self, **overrides):
        data = {
            "telegram_id": 100000001,
            "login": "student01",
            "password": "Secret123",
        }
        data.update(overrides)
        return data

    def test_correct_credentials_and_matching_telegram_id(self):
        response = self.bot_post(CHECK_REGISTRATION_URL, self.check_payload())

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["registered"])
        self.assertEqual(
            set(response.data["user"]), {"id", "login", "username"}
        )
        self.assertEqual(response.data["user"]["id"], self.user.pk)
        self.assertNotIn("password", response.data["user"])
        self.assertNotIn(self.user.password, response.content.decode())
        self.assertNotIn("access", response.data)
        self.assertNotIn("refresh", response.data)

    def test_incorrect_password_is_rejected_generically(self):
        response = self.bot_post(
            CHECK_REGISTRATION_URL, self.check_payload(password="Wrong123")
        )
        self.assert_invalid_credentials(response)

    def test_unknown_login_is_rejected_generically(self):
        response = self.bot_post(
            CHECK_REGISTRATION_URL, self.check_payload(login="unknown01")
        )
        self.assert_invalid_credentials(response)

    def test_mismatched_telegram_id_is_rejected_generically(self):
        response = self.bot_post(
            CHECK_REGISTRATION_URL, self.check_payload(telegram_id=200000002)
        )
        self.assert_invalid_credentials(response)

    def test_inactive_account_is_rejected_generically(self):
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])

        response = self.bot_post(CHECK_REGISTRATION_URL, self.check_payload())

        self.assert_invalid_credentials(response)

    def test_all_failure_modes_use_the_same_response(self):
        wrong_password = self.bot_post(
            CHECK_REGISTRATION_URL, self.check_payload(password="Wrong123")
        )
        unknown_login = self.bot_post(
            CHECK_REGISTRATION_URL, self.check_payload(login="unknown01")
        )
        wrong_telegram = self.bot_post(
            CHECK_REGISTRATION_URL, self.check_payload(telegram_id=200000002)
        )

        self.assertEqual(wrong_password.data, unknown_login.data)
        self.assertEqual(wrong_password.data, wrong_telegram.data)
        self.assertNotIn("telegram_id", wrong_password.data)
        self.assertNotIn("login", wrong_password.data)
