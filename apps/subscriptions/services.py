from datetime import timedelta
from enum import StrEnum

from django.db.models import Q
from django.utils import timezone

from .models import FREE_PLAN_NAME, VIP_PLAN_NAME, Plan, Subscription


class AccessLevel(StrEnum):
    FREE = "FREE"
    VIP = "VIP"


def get_active_subscriptions(user):
    """Return the user's currently valid (active and not expired) rows."""
    if not user or not user.is_authenticated:
        return Subscription.objects.none()

    now = timezone.now()
    return (
        Subscription.objects.filter(
            user=user,
            status=Subscription.Status.ACTIVE,
            plan__is_active=True,
        )
        .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
        .select_related("plan")
    )


def get_vip_subscription(user):
    """Return the user's current VIP subscription, if any."""
    return (
        get_active_subscriptions(user)
        .filter(plan__name=VIP_PLAN_NAME)
        .order_by("-started_at", "-id")
        .first()
    )


def get_effective_subscription(user):
    """Return the subscription that currently determines the user's access.

    An active VIP subscription always wins. Otherwise the permanent Free
    subscription is returned, which is what makes expired VIP access fall back
    to Free automatically.
    """
    vip_subscription = get_vip_subscription(user)
    if vip_subscription is not None:
        return vip_subscription

    return (
        get_active_subscriptions(user)
        .filter(plan__name=FREE_PLAN_NAME)
        .order_by("-started_at", "-id")
        .first()
    )


def has_vip_access(user):
    """Whether the user currently has VIP-level access."""
    return get_vip_subscription(user) is not None


def get_access_level(user):
    return AccessLevel.VIP if has_vip_access(user) else AccessLevel.FREE


def can_access_test(user, *, is_demo):
    """Reusable access rule for the Tests module.

    Demo tests are available to every user with a valid subscription; regular
    tests require an active VIP subscription.
    """
    if get_effective_subscription(user) is None:
        return False
    return is_demo or has_vip_access(user)


def create_free_subscription(user):
    """Ensure the user has a permanent Free subscription.

    Used for newly registered regular users (via signal) and safe to call
    again; it never creates a duplicate Free row.
    """
    plan = Plan.objects.filter(name=FREE_PLAN_NAME, is_active=True).first()
    if plan is None:
        return None

    subscription = Subscription.objects.filter(
        user=user,
        plan=plan,
        status=Subscription.Status.ACTIVE,
        expires_at__isnull=True,
    ).first()
    if subscription is None:
        subscription = Subscription.objects.create(user=user, plan=plan)
    return subscription


def grant_subscription(user, plan, *, duration_days=None, started_at=None):
    """Create a subscription row for the user.

    Free subscriptions are always permanent. Other plans require a positive
    duration, taken from the plan unless an explicit ``duration_days`` is
    passed. This is the entry point the Admin module will use later; it is not
    exposed through any user-facing endpoint.
    """
    if not plan.is_active:
        raise ValueError("Cannot grant an inactive plan.")

    started_at = started_at or timezone.now()

    if plan.name == FREE_PLAN_NAME:
        expires_at = None
    else:
        days = plan.duration if duration_days is None else duration_days
        if not days or days <= 0:
            raise ValueError("A positive duration is required for this plan.")
        expires_at = started_at + timedelta(days=days)

    return Subscription.objects.create(
        user=user,
        plan=plan,
        started_at=started_at,
        expires_at=expires_at,
    )


def grant_vip(user, *, duration_days=None):
    """Grant the user a VIP subscription using the current VIP plan."""
    plan = Plan.objects.filter(name=VIP_PLAN_NAME, is_active=True).first()
    if plan is None:
        raise ValueError("The VIP plan is not available.")
    return grant_subscription(user, plan, duration_days=duration_days)


def cancel_subscription(subscription):
    """Revoke a subscription without deleting its history."""
    subscription.status = Subscription.Status.CANCELLED
    subscription.save(update_fields=["status"])
    return subscription


def mark_expired_subscriptions():
    """Flag stored ACTIVE rows whose expiry has passed as EXPIRED.

    Access checks do not depend on this; it exists for admin/reporting use and
    can be run by a future scheduled task.
    """
    return Subscription.objects.filter(
        status=Subscription.Status.ACTIVE,
        expires_at__lte=timezone.now(),
    ).update(status=Subscription.Status.EXPIRED)
