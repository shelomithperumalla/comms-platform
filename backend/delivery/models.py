import uuid

from django.db import models


class Delivery(models.Model):
    class Status(models.TextChoices):
        QUEUED = "queued", "Queued"
        SENT = "sent", "Sent"
        DELIVERED = "delivered", "Delivered"
        FAILED = "failed", "Failed"

    class Channel(models.TextChoices):
        EMAIL = "email", "Email"
        SMS = "sms", "SMS"
        WHATSAPP = "whatsapp", "WhatsApp"
        PUSH = "push", "Push notification"
        WEB = "web", "Web broadcast"

    campaign = models.ForeignKey(
        "campaigns.Campaign", on_delete=models.CASCADE, related_name="deliveries"
    )
    member = models.ForeignKey(
        "audiences.AudienceMember", on_delete=models.CASCADE, related_name="deliveries"
    )
    version = models.ForeignKey(
        "campaigns.MessageVersion",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="deliveries",
    )
    channel = models.CharField(max_length=20, choices=Channel.choices)
    language = models.CharField(max_length=10)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.QUEUED
    )
    is_demo = models.BooleanField(default=False)  # True = simulated, not really sent
    attempts = models.PositiveSmallIntegerField(default=0)
    error = models.CharField(max_length=300, blank=True)
    # Used later for open and click tracking links
    tracking_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    queued_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-queued_at"]
        # One message per person per channel for each campaign
        unique_together = ("campaign", "member", "channel")

    def __str__(self):
        return f"{self.campaign_id} -> {self.member_id} via {self.channel} ({self.status})"
class EngagementEvent(models.Model):
    class Kind(models.TextChoices):
        OPEN = "open", "Open"
        CLICK = "click", "Click"

    delivery = models.ForeignKey(
        Delivery, on_delete=models.CASCADE, related_name="events"
    )
    kind = models.CharField(max_length=10, choices=Kind.choices)
    is_demo = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
class Feedback(models.Model):
    class Sentiment(models.TextChoices):
        POSITIVE = "positive", "Positive"
        NEUTRAL = "neutral", "Neutral"
        NEGATIVE = "negative", "Negative"

    delivery = models.ForeignKey(
        Delivery, on_delete=models.CASCADE, related_name="feedback"
    )
    text = models.TextField()
    sentiment = models.CharField(
        max_length=10, choices=Sentiment.choices, blank=True
    )  # filled in by the AI step
    score = models.FloatField(null=True, blank=True)  # -1 (negative) to +1 (positive)
    is_demo = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
