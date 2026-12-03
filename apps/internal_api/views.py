from rest_framework import status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework.views import APIView

from .authentication import InternalBotAuthentication
from .permissions import IsInternalBot
from .serializers import (
    InternalCheckRegistrationSerializer,
    InternalRegisteredUserSerializer,
    InternalRegistrationSerializer,
)
from .services import register_telegram_user, verify_telegram_registration


class InternalBotAPIView(APIView):
    """Base view for server-to-server requests from the Telegram bot."""

    authentication_classes = [InternalBotAuthentication]
    permission_classes = [IsInternalBot]


class RegisterInternalUserView(InternalBotAPIView):
    def post(self, request, *args, **kwargs):
        serializer = InternalRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = register_telegram_user(serializer.validated_data)
        return Response(
            InternalRegisteredUserSerializer(user).data,
            status=status.HTTP_201_CREATED,
        )


class CheckInternalRegistrationView(InternalBotAPIView):
    def post(self, request, *args, **kwargs):
        serializer = InternalCheckRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = verify_telegram_registration(
            telegram_id=serializer.validated_data["telegram_id"],
            login=serializer.validated_data["login"],
            password=serializer.validated_data["password"],
        )
        if user is None:
            # One generic response for unknown logins, wrong passwords,
            # inactive accounts, and mismatched Telegram IDs.
            raise AuthenticationFailed("Invalid login or password.")

        return Response(
            {
                "registered": True,
                "user": InternalRegisteredUserSerializer(user).data,
            }
        )
