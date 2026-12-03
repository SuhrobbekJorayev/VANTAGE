from django.contrib.auth import authenticate
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed

from .models import User


class LoginSerializer(serializers.Serializer):
    """Validates ``login`` + ``password`` credentials."""

    login = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        request = self.context.get("request")
        user = authenticate(
            request=request,
            login=attrs["login"],
            password=attrs["password"],
        )
        # A single message for both unknown logins and wrong passwords avoids
        # revealing which accounts exist.
        if user is None:
            raise AuthenticationFailed("Invalid login or password.")

        attrs["user"] = user
        return attrs


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class UserSerializer(serializers.ModelSerializer):
    """Public account data returned by ``/api/auth/me/``."""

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
        )
        read_only_fields = fields
