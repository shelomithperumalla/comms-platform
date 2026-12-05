from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsManagerOrAdmin
from campaigns.models import Campaign

from .models import Delivery
from .serializers import DeliverySerializer
from .tasks import send_campaign, send_delivery


class DeliveryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = DeliverySerializer

    def get_permissions(self):
        if self.action == "retry":
            return [IsManagerOrAdmin()]
        return super().get_permissions()

    def get_queryset(self):
        qs = Delivery.objects.filter(
            campaign__organization=self.request.user.organization
        ).select_related("member", "campaign")
        for param in ("campaign", "status", "channel", "language"):
            value = self.request.query_params.get(param)
            if value:
                qs = qs.filter(**{param: value})
        return qs

    @action(detail=True, methods=["post"])
    def retry(self, request, pk=None):
        delivery = self.get_object()
        if delivery.status != Delivery.Status.FAILED:
            raise ValidationError("Only failed deliveries can be retried.")
        delivery.status = Delivery.Status.QUEUED
        delivery.attempts = 0
        delivery.error = ""
        delivery.save()
        send_delivery.delay(delivery.id)
        return Response(self.get_serializer(delivery).data)


class SendCampaignView(APIView):
    permission_classes = [IsManagerOrAdmin]

    def post(self, request, pk):
        campaign = get_object_or_404(
            Campaign, pk=pk, organization=request.user.organization
        )
        if not campaign.channels:
            raise ValidationError("Choose at least one channel for this campaign.")
        if not campaign.languages:
            raise ValidationError("Add and approve a message in Content Studio before sending.")
        missing = campaign.languages_missing_approval()
        if missing:
            raise ValidationError(
                f"Approve every language before sending. Still waiting: {', '.join(missing)}."
            )
        send_campaign.delay(campaign.id)
        return Response({"detail": "Sending started."}, status=202)