from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Organization, User


class UserSerializer(serializers.ModelSerializer):
    """What we show about a user. Read-only: nobody edits themselves here."""

    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "role", "organization")
        read_only_fields = fields


class RegisterSerializer(serializers.ModelSerializer):
    # write_only: accepted on input, never sent back
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ("email", "password", "first_name", "last_name")

    def create(self, validated_data):
        # Role and organization are NOT accepted from the request.
        # The user gets the model default (Communication Team, no organization).
        return User.objects.create_user(**validated_data)


class LoginSerializer(TokenObtainPairSerializer):
    """Normal JWT login, plus the user's details in the response."""

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class UserManagementSerializer(serializers.ModelSerializer):
    """Used by administrators to view users and change role / organization."""

    class Meta:
        model = User
        fields = (
            "id", "email", "first_name", "last_name",
            "role", "organization", "is_active",
        )
        # Admins may change only: role, organization, is_active
        read_only_fields = ("id", "email", "first_name", "last_name")

    def validate_organization(self, value):
        admin_org = self.context["request"].user.organization
        if value is not None and value != admin_org:
            raise serializers.ValidationError(
                "You can only assign users to your own organization."
            )
        return value

    def validate(self, attrs):
        me = self.context["request"].user
        if self.instance == me:
            new_role = attrs.get("role", me.role)
            still_active = attrs.get("is_active", me.is_active)
            if new_role != User.Role.ADMINISTRATOR or not still_active:
                raise serializers.ValidationError(
                    "You cannot remove your own administrator access "
                    "or deactivate your own account."
                )
        return attrs
class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ("id", "name", "org_type")
        read_only_fields = ("id",)