from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.attempts.models import Attempt
from apps.subjects.models import Subject
from apps.subscriptions.models import Subscription, VIP_PLAN_NAME
from apps.subscriptions.services import (
    cancel_subscription,
    create_free_subscription,
    get_vip_subscription,
    grant_vip,
)
from apps.tests.models import AnswerOption, Question, Test
from apps.users.models import User


def get_dashboard_overview():
    """Return dashboard counters with as few queries as possible."""
    user_counts = User.objects.aggregate(
        total_users=Count("id"),
        total_regular_users=Count(
            "id", filter=Q(is_staff=False, is_superuser=False)
        ),
        total_administrators=Count("id", filter=Q(is_staff=True)),
    )

    now = timezone.now()
    active_vip_subscriptions = (
        Subscription.objects.filter(
            status=Subscription.Status.ACTIVE,
            plan__name=VIP_PLAN_NAME,
            plan__is_active=True,
        )
        .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
        .count()
    )

    return {
        "total_users": user_counts["total_users"],
        "total_regular_users": user_counts["total_regular_users"],
        "total_administrators": user_counts["total_administrators"],
        "total_subjects": Subject.objects.count(),
        "total_tests": Test.objects.count(),
        "total_attempts": Attempt.objects.count(),
        "active_vip_subscriptions": active_vip_subscriptions,
    }


def _ensure_superuser_remains(target):
    """Block removing the only active superuser account."""
    if not target.is_superuser or not target.is_active:
        return

    another_active_superuser = (
        User.objects.filter(is_superuser=True, is_active=True)
        .exclude(pk=target.pk)
        .exists()
    )
    if not another_active_superuser:
        raise ValidationError(
            "The last active superuser cannot be deactivated or removed."
        )


@transaction.atomic
def create_administrator(validated_data):
    """Create a regular administrator account (never a superuser)."""
    data = dict(validated_data)
    password = data.pop("password")
    is_active = data.pop("is_active", True)
    return User.objects.create_user(
        login=data["login"],
        username=data["username"],
        password=password,
        is_active=is_active,
        is_staff=True,
        is_superuser=False,
    )


@transaction.atomic
def update_administrator(actor, target, validated_data):
    """Update an administrator while protecting roles and the last superuser."""
    data = dict(validated_data)
    password = data.pop("password", None)
    permission_fields = {"is_active", "is_staff"} & set(data)

    if target.pk == actor.pk and permission_fields:
        raise ValidationError(
            "You cannot change your own administrator status or permissions."
        )

    if target.is_superuser:
        if "is_staff" in data and data["is_staff"] is not True:
            raise ValidationError("A superuser must keep administrator access.")
        if data.get("is_active") is False:
            _ensure_superuser_remains(target)

    for field in ("login", "username", "is_active", "is_staff"):
        if field in data:
            setattr(target, field, data[field])

    if password:
        target.set_password(password)

    target.save()

    if not target.is_staff and not target.is_superuser:
        create_free_subscription(target)

    return target


@transaction.atomic
def remove_administrator(actor, target):
    """Soft-delete a regular administrator, preserving account history."""
    if target.pk == actor.pk:
        raise ValidationError("You cannot remove your own administrator account.")
    if not target.is_staff and not target.is_superuser:
        raise ValidationError("This account is not an administrator.")
    if target.is_superuser:
        raise PermissionDenied(
            "Superuser accounts cannot be removed through this endpoint."
        )

    target.is_active = False
    target.is_staff = False
    target.save(update_fields=["is_active", "is_staff"])
    create_free_subscription(target)
    return target


def set_regular_user_active(target, is_active):
    """Activate or deactivate a non-administrator account."""
    if target.is_staff or target.is_superuser:
        raise PermissionDenied(
            "Administrator accounts must be managed through the administrators endpoint."
        )

    target.is_active = is_active
    target.save(update_fields=["is_active"])
    return target


@transaction.atomic
def assign_vip_subscription(user, duration_days=None):
    """Assign a new VIP subscription to a user."""
    if get_vip_subscription(user) is not None:
        raise ValidationError(
            "This user already has an active VIP subscription. Use extend instead."
        )

    try:
        return grant_vip(user, duration_days=duration_days)
    except ValueError as exc:
        raise ValidationError(str(exc))


def extend_vip_subscription(subscription, duration_days=None):
    """Extend an active VIP subscription without deleting its history row."""
    if subscription.plan.name != VIP_PLAN_NAME:
        raise ValidationError("Only VIP subscriptions can be extended.")

    if (
        subscription.status != Subscription.Status.ACTIVE
        or subscription.is_expired
        or not subscription.plan.is_active
    ):
        raise ValidationError("Only an active VIP subscription can be extended.")

    days = duration_days if duration_days is not None else subscription.plan.duration
    if not days or days <= 0:
        raise ValidationError("A positive duration is required.")

    now = timezone.now()
    base = subscription.expires_at or now
    if base < now:
        base = now
    subscription.expires_at = base + timedelta(days=days)
    subscription.save(update_fields=["expires_at"])
    return subscription


def revoke_vip_subscription(subscription):
    """Deactivate a VIP subscription while keeping the history row."""
    if subscription.plan.name != VIP_PLAN_NAME:
        raise ValidationError("Only VIP subscriptions can be revoked.")
    if subscription.status != Subscription.Status.ACTIVE:
        raise ValidationError("Only an active VIP subscription can be revoked.")

    return cancel_subscription(subscription)


@transaction.atomic
def create_admin_question(validated_data):
    """Create a question and its options in one transaction."""
    data = dict(validated_data)
    options_data = data.pop("options")
    question = Question.objects.create(**data)
    AnswerOption.objects.bulk_create(
        AnswerOption(question=question, **option_data)
        for option_data in options_data
    )
    return question


@transaction.atomic
def update_admin_question(question, validated_data):
    """Update a question and optionally replace all of its options."""
    data = dict(validated_data)
    options_data = data.pop("options", None)

    for field, value in data.items():
        setattr(question, field, value)
    question.save()

    if options_data is not None:
        question.options.all().delete()
        AnswerOption.objects.bulk_create(
            AnswerOption(question=question, **option_data)
            for option_data in options_data
        )
        question.refresh_from_db()

    return question
