from rest_framework import serializers

from apps.users.models import User


TELEGRAM_ID_MAX = 2**63 - 1


class InternalRegisteredUserSerializer(serializers.ModelSerializer):
    """Minimum account data shared with the trusted Telegram bot."""

    class Meta:
        model = User
        fields = ("id", "login", "username")
        read_only_fields = fields


class InternalRegistrationSerializer(serializers.Serializer):
    """Validates Telegram bot registration data using the project rules.

    ``PROJECTS.md`` requires every credential field to contain at least four
    characters and the password to include at least one letter and one digit.
    """

    telegram_id = serializers.IntegerField(
        min_value=1, max_value=TELEGRAM_ID_MAX
    )
    username = serializers.CharField(max_length=150)
    login = serializers.CharField(max_length=150)
    password = serializers.CharField(
        write_only=True, trim_whitespace=False
    )

    def validate_username(self, value):
        if len(value) < 4:
            raise serializers.ValidationError(
                "Username must contain at least 4 characters."
            )
        return value

    def validate_login(self, value):
        value = User.normalize_username(value)
        if len(value) < 4:
            raise serializers.ValidationError(
                "Login must contain at least 4 characters."
            )
        return value

    def validate_password(self, value):
        if len(value) < 4:
            raise serializers.ValidationError(
                "Password must contain at least 4 characters."
            )
        if not any(character.isalpha() for character in value):
            raise serializers.ValidationError(
                "Password must contain at least one letter."
            )
        if not any(character.isdigit() for character in value):
            raise serializers.ValidationError(
                "Password must contain at least one digit."
            )
        return value

    def validate(self, attrs):
        errors = {}

        if User.objects.filter(telegram_id=attrs["telegram_id"]).exists():
            errors["telegram_id"] = (
                "This Telegram ID is already associated with an account."
            )

        if User.objects.filter(login=attrs["login"]).exists():
            errors["login"] = "This login is already in use."

        if errors:
            raise serializers.ValidationError(errors)

        return attrs


class InternalCheckRegistrationSerializer(serializers.Serializer):
    """Validates the credentials collected by the Telegram bot."""

    telegram_id = serializers.IntegerField(
        min_value=1, max_value=TELEGRAM_ID_MAX
    )
    login = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
