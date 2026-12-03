from apps.attempts.models import Attempt
from apps.subscriptions.services import grant_vip

from .helpers import BaseAdminAPITestCase


class UserManagementTests(BaseAdminAPITestCase):
    def test_list_search_and_filter_users(self):
        self.authenticate(self.admin)

        response = self.client.get("/api/admin/users/?search=user")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["login"] for row in response.data["results"]], ["user"]
        )

        response = self.client.get("/api/admin/users/?is_staff=true")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {row["login"] for row in response.data["results"]},
            {"root", "admin"},
        )

        response = self.client.get("/api/admin/users/?is_active=false")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["results"], [])

    def test_user_detail_does_not_expose_password(self):
        self.authenticate(self.admin)
        response = self.client.get(f"/api/admin/users/{self.user.pk}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["login"], "user")
        self.assertNotIn("password", response.data)

    def test_deactivate_and_activate_regular_user(self):
        self.authenticate(self.admin)

        response = self.client.post(f"/api/admin/users/{self.user.pk}/deactivate/")
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_active)

        response = self.client.post(f"/api/admin/users/{self.user.pk}/activate/")
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.is_active)

    def test_regular_admin_cannot_modify_administrator_through_users(self):
        self.authenticate(self.admin)
        response = self.client.post(f"/api/admin/users/{self.admin.pk}/deactivate/")
        self.assertEqual(response.status_code, 403)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_regular_user_cannot_manage_users(self):
        self.authenticate(self.user)
        response = self.client.post(f"/api/admin/users/{self.user.pk}/deactivate/")
        self.assertEqual(response.status_code, 403)
        self.user.refresh_from_db()
        self.assertTrue(self.user.is_active)

    def test_view_user_subscriptions(self):
        grant_vip(self.user)
        self.authenticate(self.admin)

        response = self.client.get(
            f"/api/admin/users/{self.user.pk}/subscriptions/"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)
        plans = {row["plan"]["name"] for row in response.data["results"]}
        self.assertEqual(plans, {"Free", "VIP"})
        vip = next(
            row for row in response.data["results"] if row["plan"]["name"] == "VIP"
        )
        self.assertTrue(vip["is_current"])

    def test_view_user_attempt_history(self):
        subject = self.create_subject()
        test = self.create_test(subject=subject)
        attempt = Attempt.objects.create(
            user=self.user,
            test=test,
            test_title=test.title,
            status=Attempt.Status.COMPLETED,
            correct_answers=1,
            total_questions=1,
        )
        self.authenticate(self.admin)

        response = self.client.get(f"/api/admin/users/{self.user.pk}/attempts/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], attempt.pk)
        self.assertEqual(response.data["results"][0]["test"]["title"], test.title)

        response = self.client.get(
            f"/api/admin/users/{self.user.pk}/attempts/?status=IN_PROGRESS"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)
