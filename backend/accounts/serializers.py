from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User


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