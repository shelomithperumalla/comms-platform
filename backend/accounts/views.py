from django.db.models import Q
from rest_framework import generics, mixins, permissions, viewsets
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import User
from .permissions import IsAdministrator
from .serializers import (
    LoginSerializer,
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