from rest_framework.permissions import BasePermission


class IsStaffAdmin(BasePermission):
    """Allow access to active administrator accounts (regular or superuser)."""

    message = "Administrator access is required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_staff
        )


class IsSuperuserAdmin(BasePermission):
    """Allow administrator management only to superusers."""

    message = "Only superusers can manage administrators."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_superuser
        )
