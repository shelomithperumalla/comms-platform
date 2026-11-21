from rest_framework import viewsets
from rest_framework.exceptions import ValidationError

from .models import AudienceMember, Segment
from .serializers import AudienceMemberSerializer, SegmentSerializer


class AudienceMemberViewSet(viewsets.ModelViewSet):
    serializer_class = AudienceMemberSerializer

    def get_queryset(self):
        return AudienceMember.objects.filter(
            organization=self.request.user.organization
        )

    def perform_create(self, serializer):
        org = self.request.user.organization
        if org is None:
            raise ValidationError("Your user is not linked to an organization.")
        serializer.save(organization=org)
class SegmentViewSet(viewsets.ModelViewSet):
    serializer_class = SegmentSerializer

    def get_queryset(self):
        return Segment.objects.filter(
            organization=self.request.user.organization
        )

    def perform_create(self, serializer):
        org = self.request.user.organization
        if org is None:
            raise ValidationError("Your user is not linked to an organization.")
        serializer.save(organization=org)