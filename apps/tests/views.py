from django.db.models import Q
from django.db.models.deletion import ProtectedError
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from apps.subscriptions.services import (
    get_effective_subscription,
    has_vip_access,
)

from .models import Test
from .permissions import HasTestAccess
from .serializers import (
    QuestionPublicSerializer,
    TestCreateSerializer,
    TestReadSerializer,
    TestUpdateSerializer,
)


class TestViewSet(viewsets.ModelViewSet):
    """Tests are readable by users (subscription-filtered) and managed by staff."""

    queryset = Test.objects.select_related("subject")
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ("list", "retrieve", "questions"):
            return [IsAuthenticated(), HasTestAccess()]
        return [IsAdminUser()]

    def get_queryset(self):
        queryset = Test.objects.select_related("subject")
        if not self.request.user.is_staff:
            queryset = queryset.filter(is_active=True, subject__is_active=True)
        return queryset

    def get_serializer_class(self):
        if self.action == "create":
            return TestCreateSerializer
        if self.action in ("update", "partial_update"):
            return TestUpdateSerializer
        return TestReadSerializer

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        queryset = self._apply_filters(queryset, request)

        if not request.user.is_staff:
            queryset = self._apply_subscription_access(queryset, request.user)

        serializer = TestReadSerializer(queryset, many=True)
        return Response(serializer.data)

    def _apply_subscription_access(self, queryset, user):
        if get_effective_subscription(user) is None:
            return queryset.none()
        if not has_vip_access(user):
            return queryset.filter(is_demo=True)
        return queryset

    def _apply_filters(self, queryset, request):
        params = request.query_params

        subject_id = params.get("subject")
        if subject_id:
            try:
                subject_id = int(subject_id)
            except (TypeError, ValueError):
                raise ValidationError({"subject": "Must be an integer subject id."})
            queryset = queryset.filter(subject_id=subject_id)

        audience = params.get("target_audience")
        if audience:
            valid_audiences = Test.TargetAudience.values
            if audience not in valid_audiences:
                raise ValidationError(
                    {
                        "target_audience": (
                            "Invalid audience. Choose one of: "
                            + ", ".join(valid_audiences)
                            + "."
                        )
                    }
                )
            if audience == Test.TargetAudience.STUDENT:
                queryset = queryset.filter(
                    Q(target_audience=Test.TargetAudience.STUDENT)
                    | Q(target_audience=Test.TargetAudience.ALL)
                )
            elif audience == Test.TargetAudience.TEACHER:
                queryset = queryset.filter(
                    Q(target_audience=Test.TargetAudience.TEACHER)
                    | Q(target_audience=Test.TargetAudience.ALL)
                )
            else:
                queryset = queryset.filter(target_audience=Test.TargetAudience.ALL)

        is_demo = self._parse_bool(params.get("is_demo"), "is_demo")
        if is_demo is not None:
            queryset = queryset.filter(is_demo=is_demo)

        is_active = self._parse_bool(params.get("is_active"), "is_active")
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)

        return queryset.order_by("id")

    @staticmethod
    def _parse_bool(value, field_name):
        if value is None:
            return None
        normalized = value.lower()
        if normalized in ("true", "1"):
            return True
        if normalized in ("false", "0"):
            return False
        raise ValidationError({field_name: "Must be 'true' or 'false'."})

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This test has attempts and cannot be deleted."},
                status=status.HTTP_409_CONFLICT,
            )

    @action(detail=True, methods=["get"])
    def questions(self, request, *args, **kwargs):
        """Questions and options for a test, without answers or explanations."""
        test = self.get_object()
        questions = test.questions.prefetch_related("options").all()
        serializer = QuestionPublicSerializer(questions, many=True)
        return Response(serializer.data)
