from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

FREE_PLAN_NAME = "Free"
VIP_PLAN_NAME = "VIP"


class Plan(models.Model):
    """A subscription plan (Free or VIP)."""

    name = models.CharField("Name", max_length=50, unique=True)
    duration = models.PositiveIntegerField(
        "Duration (days)",
        null=True,
        blank=True,
        validators=[MinValueValidator(1)],
        help_text="Length of the plan in days; empty means the plan never expires.",
    )
    is_active = models.BooleanField("Active", default=True)

    class Meta:
        verbose_name = "Plan"
        verbose_name_plural = "Plans"
        ordering = ["id"]

    def __str__(self):
        return self.name


class Subscription(models.Model):
    """A user's subscription to a plan.

    A user keeps a permanent Free subscription and may additionally receive
    time-limited VIP subscriptions. The effective plan is resolved from the
    active rows, so an expired VIP row automatically falls back to Free.
    """

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        EXPIRED = "EXPIRED", "Expired"
        CANCELLED = "CANCELLED", "Cancelled"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="subscriptions",
    )
    plan = models.ForeignKey(
        Plan,
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )
    started_at = models.DateTimeField("Started at", default=timezone.now)
    expires_at = models.DateTimeField(
        "Expires at",
        null=True,
        blank=True,
        help_text="Empty means the subscription does not expire.",
    )
    status = models.CharField(
        "Status",
        max_length=10,
        choices=Status.choices,
        default=Status.ACTIVE,
    )

    class Meta:
        verbose_name = "Subscription"
        verbose_name_plural = "Subscriptions"
        ordering = ["-started_at", "-id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(expires_at__isnull=True) | Q(expires_at__gt=F("started_at")),
                name="subscription_expires_after_start",
            ),
            models.UniqueConstraint(
                fields=["user", "plan"],
                condition=Q(status="ACTIVE", expires_at__isnull=True),
                name="unique_active_indefinite_subscription_per_plan",
            ),
        ]

    def __str__(self):
        return f"{self.user} - {self.plan} ({self.status})"

    @property
    def is_expired(self):
        return self.expires_at is not None and self.expires_at <= timezone.now()

    @property
    def is_current(self):
        """Whether this row currently grants its plan."""
        return self.status == self.Status.ACTIVE and not self.is_expired
