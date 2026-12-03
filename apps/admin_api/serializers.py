from rest_framework import serializers

from apps.subscriptions.models import Subscription
from apps.subscriptions.serializers import PlanSerializer
from apps.tests.models import AnswerOption, Question, Test
from apps.tests.serializers import (
    AnswerOptionWriteSerializer,
    QuestionWriteSerializer,
)
from apps.users.models import User


class AdminUserSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "login", "username")
        read_only_fields = fields


class AdminUserSerializer(serializers.ModelSerializer):
    """Safe user data for the Admin Dashboard (never authentication secrets)."""

    class Meta:
        model = User
        fields = (
            "id",
            "login",
            "username",
            "telegram_id",
            "is_active",
            "is_staff",
            "is_superuser",
            "date_joined",
            "last_login",
        )
        read_only_fields = fields


class AdminSubscriptionSerializer(serializers.ModelSerializer):
    user = AdminUserSummarySerializer(read_only=True)
    plan = PlanSerializer(read_only=True)
    is_current = serializers.SerializerMethodField()

    class Meta:
        model = Subscription
        fields = (
            "id",
            "user",
            "plan",
            "status",
            "started_at",
            "expires_at",
            "is_current",
        )
        read_only_fields = fields

    def get_is_current(self, obj):
        """Match the access rules: the row must also belong to an active plan."""
        return obj.is_current and obj.plan.is_active


class AdminSubscriptionCreateSerializer(serializers.Serializer):
    user = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    duration_days = serializers.IntegerField(
        required=False, min_value=1, max_value=3650
    )


class AdminSubscriptionExtendSerializer(serializers.Serializer):
    duration_days = serializers.IntegerField(
        required=False, min_value=1, max_value=3650
    )


class AdminCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, min_length=4, trim_whitespace=False
    )

    class Meta:
        model = User
        fields = ("login", "username", "password", "is_active")

    def validate(self, attrs):
        if self.initial_data.get("is_superuser") is True:
            raise serializers.ValidationError(
                {"is_superuser": "Administrators created here cannot be superusers."}
            )
        return attrs


class AdminUpdateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, required=False, min_length=4, trim_whitespace=False
    )

    class Meta:
        model = User
        fields = ("login", "username", "password", "is_active", "is_staff")

    def validate(self, attrs):
        if self.initial_data.get("is_superuser") is True:
            raise serializers.ValidationError(
                {"is_superuser": "Superuser status cannot be changed here."}
            )
        return attrs


class AdminReadSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "login",
            "username",
            "is_active",
            "is_staff",
            "is_superuser",
            "date_joined",
            "last_login",
        )
        read_only_fields = fields


class AdminAnswerOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnswerOption
        fields = ("id", "text", "is_correct", "order")
        read_only_fields = fields


class AdminQuestionSerializer(serializers.ModelSerializer):
    test = serializers.IntegerField(source="test_id", read_only=True)
    test_title = serializers.CharField(source="test.title", read_only=True)
    options = AdminAnswerOptionSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = (
            "id",
            "test",
            "test_title",
            "text",
            "explanation",
            "order",
            "options",
        )
        read_only_fields = fields


class AdminQuestionCreateSerializer(QuestionWriteSerializer):
    test = serializers.PrimaryKeyRelatedField(
        queryset=Test.objects.select_related("subject")
    )

    class Meta(QuestionWriteSerializer.Meta):
        fields = ("test",) + QuestionWriteSerializer.Meta.fields


class AdminQuestionUpdateSerializer(QuestionWriteSerializer):
    options = AnswerOptionWriteSerializer(many=True, required=False)

    def validate(self, attrs):
        if "test" in self.initial_data:
            raise serializers.ValidationError(
                {"test": "A question cannot be moved to another test."}
            )
        return attrs
