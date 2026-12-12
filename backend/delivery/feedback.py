from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from .tasks import analyze_feedback
from .models import Delivery, Feedback


class SubmitFeedbackView(APIView):
    """Public: a recipient sends feedback using the secret code in their link."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, token):
        delivery = get_object_or_404(Delivery, tracking_token=token)
        text = (request.data.get("text") or "").strip()
        if not text:
            raise ValidationError({"text": "Please write your feedback."})
        if len(text) > 1000:
            raise ValidationError({"text": "Please keep it under 1000 characters."})
        fb = Feedback.objects.create(
            delivery=delivery, text=text, is_demo=delivery.is_demo
        )
        analyze_feedback.delay(fb.id)
        return Response(
            {"detail": "Thank you for your feedback.", "id": fb.id}, status=201
        )