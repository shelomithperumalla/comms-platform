from rest_framework import serializers

from .models import Delivery


class DeliverySerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source="member.full_name", read_only=True)
    campaign_title = serializers.CharField(source="campaign.title", read_only=True)

    class Meta:
        model = Delivery
        fields = [
            "id", "campaign", "campaign_title", "member", "member_name",
            "channel", "language", "status", "is_demo", "attempts", "error",
            "queued_at", "sent_at", "delivered_at",
        ]
        read_only_fields = fields