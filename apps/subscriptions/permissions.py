from rest_framework.permissions import BasePermission

from .services import has_vip_access


class HasActiveVipSubscription(BasePermission):
    """Permission for endpoints that require VIP access (Tests module, later)."""

    message = "An active VIP subscription is required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and has_vip_access(request.user)
        )
