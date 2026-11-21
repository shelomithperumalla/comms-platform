from rest_framework import viewsets
from rest_framework.exceptions import ValidationError

from .models import Campaign, MessageTemplate
from .serializers import CampaignSerializer, MessageTemplateSerializer


class CampaignViewSet(viewsets.ModelViewSet):
    serializer_class = CampaignSerializer

    def get_queryset(self):
        return Campaign.objects.filter(
            organization=self.request.user.organization
        ).order_by("-created_at")

    def perform_create(self, serializer):
        user = self.request.user
        if user.organization is None:
            raise ValidationError("Your user is not linked to an organization.")
        serializer.save(organization=user.organization, created_by=user)

class MessageTemplateViewSet(viewsets.ModelViewSet):
    serializer_class = MessageTemplateSerializer

    def get_queryset(self):
        return MessageTemplate.objects.filter(
            organization=self.request.user.organization
        )

    def perform_create(self, serializer):
        org = self.request.user.organization
        if org is None:
            raise ValidationError("Your user is not linked to an organization.")
        serializer.save(organization=org)
        