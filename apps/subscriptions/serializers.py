from rest_framework import serializers

from .models import Plan, Subscription
from .services import get_access_level as resolve_access_level


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = ("id", "name", "duration", "is_active")
        read_only_fields = fields


class SubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)
    access_level = serializers.SerializerMethodField()

    class Meta:
        model = Subscription
        fields = (
            "id",
            "plan",
            "status",
            "started_at",
            "expires_at",
            "access_level",
        )
        read_only_fields = fields

    def get_access_level(self, obj):
        user = self.context.get("user")
        return str(resolve_access_level(user)) if user is not None else None
