from rest_framework.permissions import BasePermission


class IsAttemptOwner(BasePermission):
    """Only the owner may read or submit an attempt."""

    message = "You do not have access to this attempt."

    def has_object_permission(self, request, view, obj):
        return obj.user_id == request.user.id
