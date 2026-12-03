from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.attempts.models import Attempt
from apps.attempts.serializers import AttemptSerializer
from apps.subscriptions.models import Subscription, VIP_PLAN_NAME
from apps.tests.models import Question
from apps.users.models import User

from .pagination import AdminPagination
from .permissions import IsStaffAdmin, IsSuperuserAdmin
from .serializers import (
    AdminCreateSerializer,
    AdminQuestionCreateSerializer,
    AdminQuestionSerializer,
    AdminQuestionUpdateSerializer,
    AdminReadSerializer,
    AdminSubscriptionCreateSerializer,
    AdminSubscriptionExtendSerializer,
    AdminSubscriptionSerializer,
    AdminUpdateSerializer,
    AdminUserSerializer,
)
from .services import (
    assign_vip_subscription,
    create_admin_question,
    create_administrator,
    extend_vip_subscription,
    get_dashboard_overview,
    remove_administrator,
    revoke_vip_subscription,
    set_regular_user_active,
    update_admin_question,
    update_administrator,
)


def parse_bool(value, field_name):
    if value is None:
        return None
    normalized = value.lower()
    if normalized in ("true", "1"):
        return True
    if normalized in ("false", "0"):
        return False
    raise ValidationError({field_name: "Must be 'true' or 'false'."})


def parse_int(value, field_name):
    if value is None:
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        raise ValidationError({field_name: "Must be an integer id."})


class DashboardOverviewView(APIView):
    permission_classes = [IsAuthenticated, IsStaffAdmin]

    def get(self, request, *args, **kwargs):
        return Response(get_dashboard_overview())


class AdminUserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Read-only user management plus activation and history actions."""

    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, IsStaffAdmin]
    pagination_class = AdminPagination
    queryset = User.objects.all()

    def get_queryset(self):
        queryset = User.objects.all().order_by("id")
        params = self.request.query_params

        search = params.get("search")
        if search:
            lookup = Q(login__icontains=search) | Q(username__icontains=search)
            if search.isdigit():
                lookup |= Q(telegram_id=int(search))
            queryset = queryset.filter(lookup)

        is_active = parse_bool(params.get("is_active"), "is_active")
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)

        is_staff = parse_bool(params.get("is_staff"), "is_staff")
        if is_staff is not None:
            queryset = queryset.filter(is_staff=is_staff)

        is_superuser = parse_bool(params.get("is_superuser"), "is_superuser")
        if is_superuser is not None:
            queryset = queryset.filter(is_superuser=is_superuser)

        return queryset

    def _get_user(self):
        return get_object_or_404(User, pk=self.kwargs["pk"])

    def _set_active(self, is_active):
        user = set_regular_user_active(self._get_user(), is_active)
        return Response(AdminUserSerializer(user).data)

    @action(detail=True, methods=["post"])
    def activate(self, request, *args, **kwargs):
        return self._set_active(True)

    @action(detail=True, methods=["post"])
    def deactivate(self, request, *args, **kwargs):
        return self._set_active(False)

    @action(detail=True, methods=["get"])
    def subscriptions(self, request, *args, **kwargs):
        user = self._get_user()
        subscriptions = user.subscriptions.select_related("plan").order_by(
            "-started_at", "-id"
        )
        page = self.paginate_queryset(subscriptions)
        serializer = AdminSubscriptionSerializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=True, methods=["get"])
    def attempts(self, request, *args, **kwargs):
        user = self._get_user()
        attempts = Attempt.objects.filter(user=user).select_related("test")

        params = request.query_params
        attempt_status = params.get("status")
        if attempt_status:
            if attempt_status not in Attempt.Status.values:
                raise ValidationError(
                    {
                        "status": (
                            "Invalid status. Choose one of: "
                            + ", ".join(Attempt.Status.values)
                            + "."
                        )
                    }
                )
            attempts = attempts.filter(status=attempt_status)

        test_id = parse_int(params.get("test"), "test")
        if test_id is not None:
            attempts = attempts.filter(test_id=test_id)

        page = self.paginate_queryset(attempts)
        serializer = AttemptSerializer(page, many=True)
        return self.get_paginated_response(serializer.data)


class AdminSubscriptionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    """Subscription history and VIP management."""

    permission_classes = [IsAuthenticated, IsStaffAdmin]
    pagination_class = AdminPagination
    queryset = Subscription.objects.select_related("user", "plan")

    def get_serializer_class(self):
        if self.action == "create":
            return AdminSubscriptionCreateSerializer
        if self.action == "extend":
            return AdminSubscriptionExtendSerializer
        return AdminSubscriptionSerializer

    def get_queryset(self):
        queryset = (
            Subscription.objects.select_related("user", "plan")
            .order_by("-started_at", "-id")
        )
        params = self.request.query_params

        user_id = parse_int(params.get("user"), "user")
        if user_id is not None:
            queryset = queryset.filter(user_id=user_id)

        subscription_status = params.get("status")
        if subscription_status:
            if subscription_status not in Subscription.Status.values:
                raise ValidationError(
                    {
                        "status": (
                            "Invalid status. Choose one of: "
                            + ", ".join(Subscription.Status.values)
                            + "."
                        )
                    }
                )
            queryset = queryset.filter(status=subscription_status)

        plan_name = params.get("plan")
        if plan_name:
            queryset = queryset.filter(plan__name__iexact=plan_name)

        vip = parse_bool(params.get("vip"), "vip")
        if vip is True:
            queryset = queryset.filter(plan__name=VIP_PLAN_NAME)
        elif vip is False:
            queryset = queryset.exclude(plan__name=VIP_PLAN_NAME)

        active = parse_bool(params.get("active"), "active")
        if active is not None:
            now = timezone.now()
            current = Q(
                status=Subscription.Status.ACTIVE, plan__is_active=True
            ) & (Q(expires_at__isnull=True) | Q(expires_at__gt=now))
            queryset = queryset.filter(current) if active else queryset.exclude(current)

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = AdminSubscriptionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        subscription = assign_vip_subscription(
            serializer.validated_data["user"],
            duration_days=serializer.validated_data.get("duration_days"),
        )
        return Response(
            AdminSubscriptionSerializer(subscription).data,
            status=status.HTTP_201_CREATED,
        )

    def _get_subscription(self):
        return get_object_or_404(
            Subscription.objects.select_related("user", "plan"),
            pk=self.kwargs["pk"],
        )

    @action(detail=True, methods=["post"])
    def extend(self, request, *args, **kwargs):
        subscription = self._get_subscription()
        serializer = AdminSubscriptionExtendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        subscription = extend_vip_subscription(
            subscription,
            duration_days=serializer.validated_data.get("duration_days"),
        )
        return Response(AdminSubscriptionSerializer(subscription).data)

    @action(detail=True, methods=["post"])
    def revoke(self, request, *args, **kwargs):
        subscription = revoke_vip_subscription(self._get_subscription())
        return Response(AdminSubscriptionSerializer(subscription).data)


class AdminQuestionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Full question and answer-option management for administrators."""

    permission_classes = [IsAuthenticated, IsStaffAdmin]
    pagination_class = AdminPagination

    def get_serializer_class(self):
        if self.action == "create":
            return AdminQuestionCreateSerializer
        if self.action in ("update", "partial_update"):
            return AdminQuestionUpdateSerializer
        return AdminQuestionSerializer

    def get_queryset(self):
        queryset = (
            Question.objects.select_related("test")
            .prefetch_related("options")
            .order_by("test_id", "order", "id")
        )
        params = self.request.query_params

        test_id = parse_int(params.get("test"), "test")
        if test_id is not None:
            queryset = queryset.filter(test_id=test_id)

        subject_id = parse_int(params.get("subject"), "subject")
        if subject_id is not None:
            queryset = queryset.filter(test__subject_id=subject_id)

        search = params.get("search")
        if search:
            queryset = queryset.filter(
                Q(text__icontains=search) | Q(explanation__icontains=search)
            )

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = AdminQuestionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = create_admin_question(serializer.validated_data)
        return Response(
            AdminQuestionSerializer(question).data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        question = self.get_object()
        serializer = AdminQuestionUpdateSerializer(
            question, data=request.data, partial=partial
        )
        serializer.is_valid(raise_exception=True)
        question = update_admin_question(question, serializer.validated_data)
        return Response(AdminQuestionSerializer(question).data)


class AdminAdminViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Superuser-only administrator account management."""

    permission_classes = [IsAuthenticated, IsSuperuserAdmin]
    pagination_class = AdminPagination
    queryset = User.objects.filter(is_staff=True)

    def get_serializer_class(self):
        if self.action == "create":
            return AdminCreateSerializer
        if self.action in ("update", "partial_update"):
            return AdminUpdateSerializer
        return AdminReadSerializer

    def get_queryset(self):
        queryset = User.objects.all().order_by("id")

        # Only current administrators are listed. Detail actions also accept
        # regular users so a superuser can grant staff access with a PATCH.
        if self.action != "list":
            return queryset

        queryset = queryset.filter(is_staff=True)
        params = self.request.query_params

        search = params.get("search")
        if search:
            queryset = queryset.filter(
                Q(login__icontains=search) | Q(username__icontains=search)
            )

        is_active = parse_bool(params.get("is_active"), "is_active")
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)

        is_superuser = parse_bool(params.get("is_superuser"), "is_superuser")
        if is_superuser is not None:
            queryset = queryset.filter(is_superuser=is_superuser)

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = AdminCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        admin = create_administrator(serializer.validated_data)
        return Response(
            AdminReadSerializer(admin).data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        target = self.get_object()
        serializer = AdminUpdateSerializer(
            target, data=request.data, partial=partial
        )
        serializer.is_valid(raise_exception=True)
        target = update_administrator(request.user, target, serializer.validated_data)
        return Response(AdminReadSerializer(target).data)

    def _set_active(self, request, is_active):
        target = update_administrator(
            request.user, self.get_object(), {"is_active": is_active}
        )
        return Response(AdminReadSerializer(target).data)

    @action(detail=True, methods=["post"])
    def activate(self, request, *args, **kwargs):
        return self._set_active(request, True)

    @action(detail=True, methods=["post"])
    def deactivate(self, request, *args, **kwargs):
        return self._set_active(request, False)

    def _set_staff(self, request, is_staff):
        target = update_administrator(
            request.user, self.get_object(), {"is_staff": is_staff}
        )
        return Response(AdminReadSerializer(target).data)

    @action(detail=True, methods=["post"])
    def grant(self, request, *args, **kwargs):
        return self._set_staff(request, True)

    @action(detail=True, methods=["post"])
    def revoke(self, request, *args, **kwargs):
        return self._set_staff(request, False)

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        remove_administrator(request.user, target)
        return Response(status=status.HTTP_204_NO_CONTENT)
