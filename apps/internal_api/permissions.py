from rest_framework.permissions import BasePermission


class IsInternalBot(BasePermission):
    """Allow only requests authenticated by the internal bot API key."""

    message = "Internal bot authentication is required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.auth == "internal-bot"
        )
