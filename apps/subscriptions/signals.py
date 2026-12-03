from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

from .services import create_free_subscription


@receiver(
    post_save,
    sender=settings.AUTH_USER_MODEL,
    dispatch_uid="subscriptions.create_free_subscription_for_new_user",
)
def create_free_subscription_for_new_user(sender, instance, created, **kwargs):
    """Give every newly registered regular user the Free plan."""
    if not created or instance.is_staff or instance.is_superuser:
        return
    create_free_subscription(instance)
