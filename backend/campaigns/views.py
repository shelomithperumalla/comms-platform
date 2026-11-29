import requests
from django.conf import settings
from django.utils import timezone
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from accounts.permissions import IsContentRole, IsManagerOrAdmin

from .models import Campaign, MessageTemplate, MessageVersion
from .serializers import (
    CampaignSerializer,
    MessageTemplateSerializer,
    MessageVersionSerializer,
)


class CampaignViewSet(viewsets.ModelViewSet):
    serializer_class = CampaignSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "objective", "location"]

    def get_queryset(self):
        queryset = Campaign.objects.filter(
            organization=self.request.user.organization
        ).order_by("-created_at")
        status_param = self.request.query_params.get("status")
        if status_param:
            queryset = queryset.filter(status=status_param)
        return queryset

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


class MessageVersionViewSet(viewsets.ModelViewSet):
    serializer_class = MessageVersionSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_permissions(self):
        if self.action in ("approve", "request_edits"):
            return [IsManagerOrAdmin()]
        return [IsContentRole()]

    def get_queryset(self):
        queryset = MessageVersion.objects.filter(
            campaign__organization=self.request.user.organization
        ).select_related("campaign", "reviewer")
        campaign_id = self.request.query_params.get("campaign")
        if campaign_id:
            queryset = queryset.filter(campaign_id=campaign_id)
        return queryset

    def perform_destroy(self, instance):
        campaign, language = instance.campaign, instance.language
        instance.delete()
        campaign.languages = [l for l in (campaign.languages or []) if l != language]
        campaign.save(update_fields=["languages"])

    @action(detail=True, methods=["post"])
    def review(self, request, pk=None):
        """Run the AI quality and compliance check on this version."""
        version = self.get_object()
        if not version.body.strip():
            raise ValidationError("Write the message before running a review.")

        channels = version.campaign.channels or []
        channel = channels[0] if channels else "sms"
        base = getattr(settings, "AI_SERVICE_URL", "http://127.0.0.1:8001")
        try:
            resp = requests.post(
                f"{base}/ai/review",
                json={"message": version.body, "language": version.language, "channel": channel},
                timeout=90,
            )
        except requests.RequestException as exc:
            return Response(
                {"detail": f"The AI service is not reachable ({type(exc).__name__}). Start it on port 8001."},
                status=502,
            )
        if resp.status_code >= 400:
            try:
                reason = resp.json().get("detail")
            except ValueError:
                reason = None
            return Response(
                {"detail": f"AI review failed ({resp.status_code}): {reason or 'no details'}"},
                status=502,
            )
        try:
            result = resp.json()
        except ValueError:
            return Response({"detail": "The AI service sent an unreadable reply."}, status=502)

        version.review_score = result.get("score")
        version.review_passed = bool(result.get("passed"))
        version.save(update_fields=["review_score", "review_passed", "updated_at"])
        return Response(
            {
                "version": MessageVersionSerializer(version, context={"request": request}).data,
                "issues": result.get("issues", []),
            }
        )

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        version = self.get_object()
        if version.review_passed is not True:
            raise ValidationError("Run the quality review and pass it before approving.")
        version.status = MessageVersion.Status.APPROVED
        version.reviewer = request.user
        version.reviewed_at = timezone.now()
        version.reviewer_note = ""
        version.save()
        return Response(MessageVersionSerializer(version, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="request-edits")
    def request_edits(self, request, pk=None):
        version = self.get_object()
        note = str(request.data.get("note", "")).strip()[:300]
        if not note:
            raise ValidationError("Tell the writer what to change.")
        version.status = MessageVersion.Status.NEEDS_EDITS
        version.reviewer = request.user
        version.reviewed_at = timezone.now()
        version.reviewer_note = note
        version.save()
        return Response(MessageVersionSerializer(version, context={"request": request}).data)