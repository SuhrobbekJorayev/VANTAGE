from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import SubscriptionSerializer
from .services import get_effective_subscription


class MySubscriptionView(APIView):
    """Read-only view of the authenticated user's current subscription."""

    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        subscription = get_effective_subscription(request.user)
        if subscription is None:
            return Response(
                {"detail": "No active subscription found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = SubscriptionSerializer(subscription, context={"user": request.user})
        return Response(serializer.data)
