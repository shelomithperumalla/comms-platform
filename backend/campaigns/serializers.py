from rest_framework import serializers
from .models import Campaign, MessageTemplate


class CampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        fields = [
            "id", "title", "objective", "location",
            "segment", "key_message", "status", "created_at",
        ]
        read_only_fields = ["id", "status", "created_at"]

    def validate_segment(self, value):
        org = self.context["request"].user.organization
        if value is not None and value.organization != org:
            raise serializers.ValidationError("Segment not found.")
        return value
class MessageTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = MessageTemplate
        fields = [
            "id", "name", "channel", "language",
            "subject", "body", "created_at",
        ]
        read_only_fields = ["id", "created_at"]