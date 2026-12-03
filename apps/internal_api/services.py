from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
from rest_framework.exceptions import ValidationError

from apps.subscriptions.services import create_free_subscription
from apps.users.models import User


def register_telegram_user(validated_data):
    """Create a regular user and its Free subscription atomically.

    The Telegram ID, login, and username are the only profile fields accepted
    here. Staff and superuser flags are always forced to ``False``.
    """
    telegram_id = validated_data["telegram_id"]
    login = validated_data["login"]

    try:
        with transaction.atomic():
            user = User.objects.create_user(
                login=login,
                password=validated_data["password"],
                username=validated_data["username"],
                telegram_id=telegram_id,
                is_active=True,
                is_staff=False,
                is_superuser=False,
            )

            # The user signal already ensures this for regular accounts; the
            # explicit call keeps registration correct even if the signal is
            # disabled and guarantees the plan exists before committing.
            subscription = create_free_subscription(user)
            if subscription is None:
                raise ValidationError(
                    {
                        "detail": (
                            "The Free plan is not available. "
                            "Contact an administrator."
                        )
                    }
                )

            return user
    except IntegrityError:
        # A concurrent request may have claimed one of the unique values after
        # serializer validation. The transaction has rolled back, so report the
        # conflicting field(s) without leaking database details.
        errors = {}
        if User.objects.filter(telegram_id=telegram_id).exists():
            errors["telegram_id"] = (
                "This Telegram ID is already associated with an account."
            )
        if User.objects.filter(login=login).exists():
            errors["login"] = "This login is already in use."
        if not errors:
            errors["detail"] = "Registration failed because of a data conflict."
        raise ValidationError(errors) from None


def verify_telegram_registration(*, telegram_id, login, password):
    """Return the matching active account, or ``None`` for every failure mode.

    Unknown logins, wrong passwords, inactive accounts, and a Telegram ID that
    does not belong to the account deliberately share one result so callers
    cannot use this endpoint to discover whether a login exists.
    """
    user = authenticate(login=login, password=password)
    if user is None or not user.is_active or user.telegram_id != telegram_id:
        return None
    return user
