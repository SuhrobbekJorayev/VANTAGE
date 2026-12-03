from apps.subscriptions.models import Subscription
from apps.users.models import User

from .helpers import BaseAdminAPITestCase


class AdminAccountManagementTests(BaseAdminAPITestCase):
    def test_superuser_creates_regular_admin(self):
        self.authenticate(self.superuser)
        response = self.client.post(
            "/api/admin/admins/",
            {
                "login": "new_admin",
                "username": "New Admin",
                "password": "Secret123",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertNotIn("password", response.data)
        self.assertTrue(response.data["is_staff"])
        self.assertFalse(response.data["is_superuser"])

        created = User.objects.get(login="new_admin")
        self.assertTrue(created.check_password("Secret123"))
        self.assertTrue(created.is_staff)
        self.assertFalse(created.is_superuser)
        self.assertFalse(created.subscriptions.exists())

    def test_regular_admin_cannot_manage_administrators(self):
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/admin/admins/",
            {"login": "hacked", "username": "Hacked", "password": "Secret123"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.assertFalse(User.objects.filter(login="hacked").exists())

    def test_superuser_status_cannot_be_requested(self):
        self.authenticate(self.superuser)
        response = self.client.post(
            "/api/admin/admins/",
            {
                "login": "wannabe_root",
                "username": "Wannabe",
                "password": "Secret123",
                "is_superuser": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(login="wannabe_root").exists())

    def test_update_administrator_information_and_password(self):
        self.authenticate(self.superuser)
        response = self.client.patch(
            f"/api/admin/admins/{self.admin.pk}/",
            {"username": "Updated Admin", "password": "NewSecret123"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.username, "Updated Admin")
        self.assertTrue(self.admin.check_password("NewSecret123"))

    def test_revoke_regular_admin_access(self):
        self.authenticate(self.superuser)
        response = self.client.patch(
            f"/api/admin/admins/{self.admin.pk}/",
            {"is_staff": False},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_staff"])
        self.admin.refresh_from_db()
        self.assertFalse(self.admin.is_staff)
        self.assertTrue(
            self.admin.subscriptions.filter(
                plan__name="Free", status=Subscription.Status.ACTIVE
            ).exists()
        )

    def test_administrator_cannot_change_own_permissions(self):
        self.authenticate(self.superuser)
        response = self.client.patch(
            f"/api/admin/admins/{self.superuser.pk}/",
            {"is_active": False},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.superuser.refresh_from_db()
        self.assertTrue(self.superuser.is_active)

    def test_superuser_cannot_be_deleted(self):
        second_root = User.objects.create_superuser(
            login="root2", password="Secret123", username="Root 2"
        )
        self.authenticate(self.superuser)
        response = self.client.delete(f"/api/admin/admins/{second_root.pk}/")
        self.assertEqual(response.status_code, 403)
        self.assertTrue(User.objects.filter(pk=second_root.pk).exists())

    def test_regular_admin_delete_is_soft_and_preserves_account(self):
        self.authenticate(self.superuser)
        response = self.client.delete(f"/api/admin/admins/{self.admin.pk}/")
        self.assertEqual(response.status_code, 204)
        self.admin.refresh_from_db()
        self.assertFalse(self.admin.is_active)
        self.assertFalse(self.admin.is_staff)
        self.assertTrue(
            self.admin.subscriptions.filter(
                plan__name="Free", status=Subscription.Status.ACTIVE
            ).exists()
        )

    def test_admin_list_never_exposes_passwords(self):
        self.authenticate(self.superuser)
        response = self.client.get("/api/admin/admins/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["results"])
        for row in response.data["results"]:
            self.assertNotIn("password", row)

    def test_activate_and_deactivate_administrator(self):
        self.authenticate(self.superuser)

        response = self.client.post(
            f"/api/admin/admins/{self.admin.pk}/deactivate/"
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_active"])
        self.admin.refresh_from_db()
        self.assertFalse(self.admin.is_active)

        response = self.client.post(f"/api/admin/admins/{self.admin.pk}/activate/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_active"])
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_grant_and_revoke_staff_access_for_regular_user(self):
        self.authenticate(self.superuser)

        response = self.client.post(f"/api/admin/admins/{self.user.pk}/grant/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_staff"])
        self.user.refresh_from_db()
        self.assertTrue(self.user.is_staff)

        response = self.client.get("/api/admin/admins/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(
            self.user.pk, {row["id"] for row in response.data["results"]}
        )

        response = self.client.post(f"/api/admin/admins/{self.user.pk}/revoke/")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_staff"])
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_staff)
        self.assertTrue(
            self.user.subscriptions.filter(
                plan__name="Free", status=Subscription.Status.ACTIVE
            ).exists()
        )

    def test_regular_admin_cannot_update_or_delete_administrators(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/admin/admins/{self.superuser.pk}/",
            {"is_active": False},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

        response = self.client.delete(f"/api/admin/admins/{self.admin.pk}/")
        self.assertEqual(response.status_code, 403)

        self.superuser.refresh_from_db()
        self.assertTrue(self.superuser.is_active)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)
