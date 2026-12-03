from unittest import mock

from apps.subscriptions.models import Plan, Subscription
from apps.users.models import User

from .helpers import BaseInternalAPITestCase, REGISTER_URL


class RegistrationTests(BaseInternalAPITestCase):
    def test_successful_registration(self):
        response = self.bot_post(REGISTER_URL, self.registration_payload())

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            set(response.data), {"id", "login", "username"}
        )
        self.assertEqual(response.data["login"], "student01")
        self.assertEqual(response.data["username"], "Student One")
        self.assertNotIn("password", response.data)

        user = User.objects.get(pk=response.data["id"])
        self.assertEqual(user.telegram_id, 100000001)
        self.assertTrue(user.is_active)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertTrue(user.has_usable_password())
        self.assertTrue(user.check_password("Secret123"))
        self.assertFalse(user.password == "Secret123")
        self.assertNotIn(user.password, response.content.decode())

        subscriptions = Subscription.objects.filter(user=user)
        self.assertEqual(subscriptions.count(), 1)
        self.assertEqual(subscriptions.get().plan.name, "Free")
        self.assertEqual(subscriptions.get().status, Subscription.Status.ACTIVE)

    def test_registration_cannot_grant_admin_flags(self):
        payload = self.registration_payload(
            is_staff=True, is_superuser=True
        )

        response = self.bot_post(REGISTER_URL, payload)

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(pk=response.data["id"])
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_duplicate_telegram_id_is_rejected(self):
        self.create_user(telegram_id=100000001, login="existing")

        response = self.bot_post(
            REGISTER_URL,
            self.registration_payload(telegram_id=100000001, login="another"),
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("telegram_id", response.data)
        self.assertFalse(User.objects.filter(login="another").exists())

    def test_duplicate_login_is_rejected(self):
        self.create_user(telegram_id=100000001, login="student01")

        response = self.bot_post(
            REGISTER_URL,
            self.registration_payload(telegram_id=100000002, login="student01"),
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("login", response.data)
        self.assertFalse(User.objects.filter(telegram_id=100000002).exists())

    def test_invalid_fields_are_rejected(self):
        invalid_cases = [
            ("username", "abc"),
            ("username", "   "),
            ("login", "abc"),
            ("login", "   "),
            ("password", "abc"),
            ("password", "abcdef"),
            ("password", "123456"),
            ("telegram_id", 0),
            ("telegram_id", -1),
        ]

        for field, value in invalid_cases:
            with self.subTest(field=field, value=value):
                response = self.bot_post(
                    REGISTER_URL, self.registration_payload(**{field: value})
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)
                self.assertFalse(User.objects.filter(login="student01").exists())

    def test_missing_fields_are_rejected(self):
        for field in ("telegram_id", "username", "login", "password"):
            with self.subTest(field=field):
                payload = self.registration_payload()
                payload.pop(field)
                response = self.bot_post(REGISTER_URL, payload)
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

    def test_registration_rolls_back_when_subscription_creation_fails(self):
        payload = self.registration_payload()

        with mock.patch(
            "apps.internal_api.services.create_free_subscription",
            side_effect=RuntimeError("forced subscription failure"),
        ):
            with self.assertRaises(RuntimeError):
                self.bot_post(REGISTER_URL, payload)

        self.assertFalse(User.objects.filter(login=payload["login"]).exists())
        self.assertFalse(
            User.objects.filter(telegram_id=payload["telegram_id"]).exists()
        )
        self.assertFalse(
            Subscription.objects.filter(
                user__login=payload["login"]
            ).exists()
        )

    def test_registration_rolls_back_when_free_plan_is_missing(self):
        Plan.objects.filter(name="Free").delete()
        payload = self.registration_payload()

        response = self.bot_post(REGISTER_URL, payload)

        self.assertEqual(response.status_code, 400)
        self.assertIn("detail", response.data)
        self.assertFalse(User.objects.filter(login=payload["login"]).exists())
