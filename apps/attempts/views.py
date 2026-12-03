from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.subscriptions.services import can_access_test
from apps.tests.serializers import QuestionPublicSerializer

from .models import Attempt
from .permissions import IsAttemptOwner
from .serializers import (
    AttemptResultSerializer,
    AttemptSerializer,
    AttemptStartSerializer,
    SubmitAttemptSerializer,
)
from .services import AttemptStateError, grade_attempt, start_attempt


class AttemptViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    """A user's test attempts. Attempts are always scoped to the owner."""

    serializer_class = AttemptSerializer

    def get_permissions(self):
        if self.action == "create":
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAttemptOwner()]

    def get_queryset(self):
        return Attempt.objects.filter(user=self.request.user).select_related("test")

    def create(self, request, *args, **kwargs):
        serializer = AttemptStartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        test = serializer.validated_data["test"]

        if not test.is_active or not test.subject.is_active:
            raise NotFound("Test not found.")

        if not request.user.is_staff and not can_access_test(
            request.user, is_demo=test.is_demo
        ):
            raise PermissionDenied("You do not have access to this test.")

        attempt = start_attempt(request.user, test)
        return Response(
            AttemptSerializer(attempt).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["get"])
    def questions(self, request, *args, **kwargs):
        """Questions for an active attempt, without answers or explanations."""
        attempt = self.get_object()
        if attempt.status != Attempt.Status.IN_PROGRESS:
            return Response(
                {"detail": "This attempt has already been submitted."},
                status=status.HTTP_409_CONFLICT,
            )

        questions = attempt.test.questions.prefetch_related("options").order_by(
            "order", "id"
        )
        return Response(QuestionPublicSerializer(questions, many=True).data)

    @action(detail=True, methods=["post"])
    def submit(self, request, *args, **kwargs):
        """Grade the answers, freeze the result and complete the attempt."""
        attempt = self.get_object()
        if attempt.status != Attempt.Status.IN_PROGRESS:
            return Response(
                {"detail": "This attempt has already been submitted."},
                status=status.HTTP_409_CONFLICT,
            )

        serializer = SubmitAttemptSerializer(
            data=request.data,
            context={"attempt": attempt},
        )
        serializer.is_valid(raise_exception=True)

        try:
            attempt = grade_attempt(
                attempt,
                serializer.validated_data.get("answers", []),
            )
        except AttemptStateError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(AttemptResultSerializer(attempt).data)

    @action(detail=True, methods=["get"])
    def result(self, request, *args, **kwargs):
        """Completed result with the user's answer and the correct answer."""
        attempt = self.get_object()
        if attempt.status != Attempt.Status.COMPLETED:
            return Response(
                {"detail": "This attempt has not been submitted yet."},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(AttemptResultSerializer(attempt).data)

    @action(detail=False, methods=["get"])
    def my(self, request, *args, **kwargs):
        """The current user's attempts, newest first."""
        attempts = self.get_queryset()
        return Response(AttemptSerializer(attempts, many=True).data)
