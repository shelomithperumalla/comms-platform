from django.conf import settings
from django.db import models


class Campaign(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        COMPLETED = "completed", "Completed"

    organization = models.ForeignKey(
        "accounts.Organization",
        on_delete=models.CASCADE,
        related_name="campaigns",
    )
    title = models.CharField(max_length=200)
    objective = models.TextField()
    location = models.CharField(max_length=150, blank=True)
    # The "audience" in the form: a saved segment
    segment = models.ForeignKey(
        "audiences.Segment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="campaigns",
    )
    key_message = models.TextField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT
    )
    scheduled_at = models.DateTimeField(null=True, blank=True)
    channels = models.JSONField(default=list, blank=True)
    # Filled automatically when language versions are created in Content Studio
    languages = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="campaigns_created",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    def languages_missing_approval(self):
        """Languages of this campaign that have no approved version yet."""
        approved = set(
            self.versions.filter(status="approved").values_list("language", flat=True)
        )
        return [lang for lang in (self.languages or []) if lang not in approved]


class MessageTemplate(models.Model):
    class Channel(models.TextChoices):
        EMAIL = "email", "Email"
        SMS = "sms", "SMS"
        WHATSAPP = "whatsapp", "WhatsApp"
        PUSH = "push", "Push notification"

    organization = models.ForeignKey(
        "accounts.Organization",
        on_delete=models.CASCADE,
        related_name="message_templates",
    )
    name = models.CharField(max_length=150)
    channel = models.CharField(max_length=20, choices=Channel.choices)
    language = models.CharField(max_length=10, default="en")
    subject = models.CharField(max_length=200, blank=True)
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class MessageVersion(models.Model):
    """One language version of a campaign's message."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        IN_REVIEW = "in_review", "In review"
        APPROVED = "approved", "Approved"
        NEEDS_EDITS = "needs_edits", "Needs edits"

    campaign = models.ForeignKey(
        Campaign, on_delete=models.CASCADE, related_name="versions"
    )
    language = models.CharField(max_length=10)
    tone = models.CharField(max_length=20, default="informative")
    body = models.TextField(blank=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT
    )
    source = models.CharField(max_length=20, default="manual")  # manual, ai_draft, ai_translation
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="versions_reviewed",
    )
    reviewer_note = models.CharField(max_length=300, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    review_score = models.PositiveSmallIntegerField(null=True, blank=True)
    review_passed = models.BooleanField(null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="versions_created",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [("campaign", "language")]
        ordering = ["language"]

    def __str__(self):
        return f"{self.campaign.title} ({self.language})"