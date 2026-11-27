from rest_framework import serializers
from .models import Campaign, MessageTemplate


ALLOWED_CHANNELS = {"sms", "email", "whatsapp", "push"}


class CampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        fields = [
            "id", "title", "objective", "location",
            "segment", "key_message", "scheduled_at", "channels",
            "status", "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_segment(self, value):
        org = self.context["request"].user.organization
        if value is not None and value.organization != org:
            raise serializers.ValidationError("Segment not found.")
        return value

    def validate_channels(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Channels must be a list.")
        invalid = [c for c in value if c not in ALLOWED_CHANNELS]
        if invalid:
            raise serializers.ValidationError(
                "Unsupported channels: " + ", ".join(invalid)
            )
        return value
class MessageTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = MessageTemplate
        fields = [
            "id", "name", "channel", "language",
            "subject", "body", "created_at",
        ]
        read_only_fields = ["id", "created_at"]