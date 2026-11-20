from rest_framework import serializers
from .models import AudienceMember


class AudienceMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = AudienceMember
        fields = [
            "id", "full_name", "email", "phone",
            "preferred_language", "location",
            "consent_email", "consent_sms",
            "consent_whatsapp", "consent_push",
            "is_active", "created_at",
        ]
        read_only_fields = ["id", "created_at"]