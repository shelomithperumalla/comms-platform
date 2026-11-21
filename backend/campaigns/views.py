from rest_framework import viewsets
from rest_framework.exceptions import ValidationError

from .models import Campaign
from .serializers import CampaignSerializer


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