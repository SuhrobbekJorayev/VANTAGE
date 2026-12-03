from datetime import datetime, timedelta

from django.utils import timezone

from apps.subscriptions.models import Subscription

from .helpers import BaseAdminAPITestCase


def parse_datetime(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


class SubscriptionManagementTests(BaseAdminAPITestCase):
    def _assign_vip(self, duration_days=10):
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/admin/subscriptions/",
            {"user": self.user.pk, "duration_days": duration_days},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        return response

    def test_assign_vip_subscription(self):
        response = self._assign_vip(duration_days=10)
        self.assertEqual(response.data["plan"]["name"], "VIP")
        self.assertEqual(response.data["status"], Subscription.Status.ACTIVE)
        self.assertTrue(response.data["is_current"])
        expires_at = parse_datetime(response.data["expires_at"])
        self.assertGreater(expires_at, timezone.now() + timedelta(days=9))

    def test_duplicate_vip_assignment_is_rejected(self):
        self._assign_vip()
        response = self.client.post(
            "/api/admin/subscriptions/",
            {"user": self.user.pk, "duration_days": 10},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_extend_vip_subscription(self):
        response = self._assign_vip(duration_days=10)
        subscription_id = response.data["id"]
        before = parse_datetime(response.data["expires_at"])

        response = self.client.post(
            f"/api/admin/subscriptions/{subscription_id}/extend/",
            {"duration_days": 5},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        after = parse_datetime(response.data["expires_at"])
        self.assertAlmostEqual(
            (after - before).total_seconds(), 5 * 86400, delta=60
        )

    def test_revoke_vip_preserves_history(self):
        response = self._assign_vip(duration_days=10)
        subscription_id = response.data["id"]

        response = self.client.post(
            f"/api/admin/subscriptions/{subscription_id}/revoke/"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], Subscription.Status.CANCELLED)
        self.assertFalse(response.data["is_current"])

        response = self.client.get(
            f"/api/admin/subscriptions/?user={self.user.pk}"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)
        self.assertIn(
            subscription_id,
            {row["id"] for row in response.data["results"]},
        )

        response = self.client.post(
            f"/api/admin/subscriptions/{subscription_id}/extend/",
            {"duration_days": 5},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_free_subscription_cannot_be_extended_or_revoked(self):
        free = self.user.subscriptions.get(plan__name="Free")
        self.authenticate(self.admin)

        response = self.client.post(
            f"/api/admin/subscriptions/{free.pk}/extend/",
            {"duration_days": 5},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

        response = self.client.post(
            f"/api/admin/subscriptions/{free.pk}/revoke/"
        )
        self.assertEqual(response.status_code, 400)

    def test_subscription_filters(self):
        self._assign_vip(duration_days=10)

        response = self.client.get(
            f"/api/admin/subscriptions/?user={self.user.pk}&vip=true"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["plan"]["name"], "VIP")

        response = self.client.get("/api/admin/subscriptions/?active=true")
        self.assertEqual(response.status_code, 200)
        # The two permanent Free rows are current as well.
        self.assertEqual(response.data["count"], 3)

        response = self.client.get(
            "/api/admin/subscriptions/?active=true&vip=true"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

    def test_regular_user_cannot_manage_subscriptions(self):
        self.authenticate(self.user)
        response = self.client.post(
            "/api/admin/subscriptions/",
            {"user": self.other.pk, "duration_days": 10},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
