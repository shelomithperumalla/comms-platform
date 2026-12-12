from django.shortcuts import get_object_or_404
from rest_framework import status 
from django.core.exceptions import ValidationError
from django.db.models import F as models_F
from django.db.models import Avg, Count, Q
from .tasks import score_feedback_sentiment
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Delivery, Feedback


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def submit_feedback(request, token):
    try:
        delivery = Delivery.objects.get(tracking_token=token)
    except (Delivery.DoesNotExist, ValidationError):
        return Response({"detail": "Invalid feedback link."}, status=status.HTTP_404_NOT_FOUND)
    text = str(request.data.get("text", "")).strip()

    if not text:
        return Response({"detail": "Feedback text is required."}, status=status.HTTP_400_BAD_REQUEST)
    if len(text) > 1000:
        return Response({"detail": "Feedback is too long (max 1000 characters)."}, status=status.HTTP_400_BAD_REQUEST)

    feedback = Feedback.objects.create(
        delivery=delivery, text=text, is_demo=delivery.is_demo
    )
    score_feedback_sentiment.delay(feedback.id)
    return Response(
        {"id": feedback.id, "detail": "Thank you for your feedback."},
        status=status.HTTP_201_CREATED,
    )
def _sentiment_counts():
    return {
        "total": Count("id"),
        "positive": Count("id", filter=Q(sentiment="positive")),
        "neutral": Count("id", filter=Q(sentiment="neutral")),
        "negative": Count("id", filter=Q(sentiment="negative")),
        "unscored": Count("id", filter=Q(sentiment="")),
        "average_score": Avg("score"),
    }


@api_view(["GET"])
def feedback_summary(request):
    queryset = Feedback.objects.all()

    campaign_id = request.query_params.get("campaign")
    if campaign_id:
        queryset = queryset.filter(delivery__campaign_id=campaign_id)

    overall = queryset.aggregate(**_sentiment_counts())
    by_campaign = list(
        queryset.values(campaign_id=models_F("delivery__campaign_id"))
        .annotate(**_sentiment_counts())
        .order_by("campaign_id")
    )

    def tidy(row):
        if row["average_score"] is not None:
            row["average_score"] = round(row["average_score"], 3)
        return row

    return Response({"overall": tidy(overall), "by_campaign": [tidy(r) for r in by_campaign]})