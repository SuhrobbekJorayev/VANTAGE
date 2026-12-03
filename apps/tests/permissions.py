from rest_framework.permissions import BasePermission

from apps.subscriptions.services import can_access_test


class HasTestAccess(BasePermission):
    """Object permission: demo tests for Free, all tests for VIP."""

    message = "An active VIP subscription is required to access this test."

    def has_object_permission(self, request, view, obj):
        if request.user.is_staff:
            return True
        return can_access_test(request.user, is_demo=obj.is_demo)
