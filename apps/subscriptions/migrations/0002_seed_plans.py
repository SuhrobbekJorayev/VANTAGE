from django.db import migrations
from django.utils import timezone

FREE_PLAN = "Free"
VIP_PLAN = "VIP"
DEFAULT_VIP_DURATION_DAYS = 30


def seed_plans(apps, schema_editor):
    Plan = apps.get_model("subscriptions", "Plan")
    Subscription = apps.get_model("subscriptions", "Subscription")
    User = apps.get_model("users", "User")

    free_plan, _ = Plan.objects.get_or_create(
        name=FREE_PLAN,
        defaults={"duration": None, "is_active": True},
    )
    Plan.objects.get_or_create(
        name=VIP_PLAN,
        defaults={"duration": DEFAULT_VIP_DURATION_DAYS, "is_active": True},
    )

    # Regular users created before this module existed still need their Free row.
    already_covered = set(
        Subscription.objects.filter(
            plan=free_plan,
            status="ACTIVE",
            expires_at__isnull=True,
        ).values_list("user_id", flat=True)
    )
    missing_users = (
        User.objects.filter(is_staff=False, is_superuser=False)
        .exclude(id__in=already_covered)
        .values_list("id", flat=True)
    )
    now = timezone.now()
    Subscription.objects.bulk_create(
        [
            Subscription(
                user_id=user_id,
                plan=free_plan,
                started_at=now,
                expires_at=None,
                status="ACTIVE",
            )
            for user_id in missing_users
        ]
    )


class Migration(migrations.Migration):

    dependencies = [
        ("subscriptions", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_plans, migrations.RunPython.noop),
    ]
