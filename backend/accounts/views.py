from django.db.models import Q
from rest_framework import generics, mixins, permissions, viewsets
from rest_framework.exceptions import NotFound
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import User
from .permissions import IsAdministrator
from .serializers import (
    LoginSerializer,
    OrganizationSerializer,
    RegisterSerializer,
    UserManagementSerializer,
    UserSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer


class MeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class OrganizationView(generics.RetrieveUpdateAPIView):
    """Anyone logged in can read their organization; only administrators edit it."""

    serializer_class = OrganizationSerializer
    http_method_names = ["get", "patch", "head", "options"]

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.IsAuthenticated()]
        return [IsAdministrator()]

    def get_object(self):
        org = self.request.user.organization
        if org is None:
            raise NotFound("You are not part of an organization yet.")
        return org


class UserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Administrator-only: list users, view one, change role/organization."""

    serializer_class = UserManagementSerializer
    permission_classes = [IsAdministrator]
    http_method_names = ["get", "patch", "head", "options"]  # no PUT, POST, DELETE

    def get_queryset(self):
        org = self.request.user.organization
        # My organization's users + newly registered users with no organization
        return User.objects.filter(
            Q(organization=org) | Q(organization__isnull=True)
        ).order_by("email")