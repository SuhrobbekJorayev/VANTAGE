from apps.attempts.models import Attempt
from apps.subscriptions.services import grant_vip

from .helpers import BaseAdminAPITestCase


class AdminPermissionsAndOverviewTests(BaseAdminAPITestCase):
    def test_unauthenticated_access_is_rejected(self):
        self.unauthenticate()
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 401)
        self.assertEqual(self.client.get("/api/admin/users/").status_code, 401)
        self.assertEqual(self.client.get("/api/admin/admins/").status_code, 401)
        self.assertEqual(self.client.get("/api/admin/questions/").status_code, 401)

    def test_regular_user_is_forbidden(self):
        self.authenticate(self.user)
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/users/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/admins/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/subscriptions/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/questions/").status_code, 403)

    def test_regular_admin_can_use_dashboard_but_not_admin_management(self):
        self.authenticate(self.admin)
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 200)
        self.assertEqual(self.client.get("/api/admin/users/").status_code, 200)
        self.assertEqual(self.client.get("/api/admin/subscriptions/").status_code, 200)
        self.assertEqual(self.client.get("/api/admin/questions/").status_code, 200)
        self.assertEqual(self.client.get("/api/admin/admins/").status_code, 403)

    def test_superuser_can_use_admin_management(self):
        self.authenticate(self.superuser)
        self.assertEqual(self.client.get("/api/admin/admins/").status_code, 200)

    def test_overview_counts_are_correct(self):
        subject = self.create_subject()
        test = self.create_test(subject=subject)
        self.add_question(test)
        Attempt.objects.create(user=self.user, test=test, test_title=test.title)
        grant_vip(self.user)

        self.authenticate(self.admin)
        response = self.client.get("/api/admin/overview/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data,
            {
                "total_users": 4,
                "total_regular_users": 2,
                "total_administrators": 2,
                "total_subjects": 1,
                "total_tests": 1,
                "total_attempts": 1,
                "active_vip_subscriptions": 1,
            },
        )
