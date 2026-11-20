from rest_framework.permissions import BasePermission

from .models import User


class IsAdministrator(BasePermission):
    """Allows access only to logged-in users whose role is Administrator."""

    message = "Only administrators can do this."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user and user.is_authenticated and user.role == User.Role.ADMINISTRATOR
        )