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


class IsContentRole(BasePermission):
    """Any signed-in team member may use the AI drafting tools."""

    message = "Your role cannot use the AI content tools."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.role
            in {
                User.Role.ADMINISTRATOR,
                User.Role.CAMPAIGN_MANAGER,
                User.Role.COMMUNICATION_TEAM,
            }
        )


class IsManagerOrAdmin(BasePermission):
    """Used for approving messages and scheduling (Content Studio)."""

    message = "Only campaign managers and administrators can do this."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.role in {User.Role.ADMINISTRATOR, User.Role.CAMPAIGN_MANAGER}
        )