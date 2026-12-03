from rest_framework.test import APIClient, APITestCase

from apps.users.models import User


class ExistingAuthenticationRegressionTests(APITestCase):
    def setUp(self):
        self.client = APIClient(HTTP_HOST="localhost")
        self.user = User.objects.create_user(
            login="student01",
            username="Student One",
            password="Secret123",
            telegram_id=100000001,
        )
        self.admin = User.objects.create_user(
            login="admin01",
            username="Admin One",
            password="Secret123",
            is_staff=True,
        )

    def login(self, login, password="Secret123"):
        return self.client.post(
            "/api/auth/login/",
            {"login": login, "password": password},
            format="json",
        )

    def test_login_refresh_logout_and_me_still_work(self):
        response = self.login("student01")
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

        access = response.data["access"]
        refresh = response.data["refresh"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["login"], "student01")
        self.assertNotIn("password", response.data)

        self.client.credentials()
        response = self.client.post(
            "/api/auth/token/refresh/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        response = self.client.post(
            "/api/auth/logout/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(response.status_code, 205)

        self.client.credentials()
        response = self.client.post(
            "/api/auth/token/refresh/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(response.status_code, 401)

    def test_subscription_endpoint_still_returns_free_plan(self):
        response = self.login("student01")
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )

        response = self.client.get("/api/subscriptions/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["plan"]["name"], "Free")
        self.assertEqual(response.data["access_level"], "FREE")

    def test_admin_permissions_are_unchanged(self):
        response = self.login("student01")
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 403)

        response = self.login("admin01")
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 200)
