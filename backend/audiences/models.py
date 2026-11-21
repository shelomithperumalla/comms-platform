from django.db import models


class AudienceMember(models.Model):
    organization = models.ForeignKey(
        "accounts.Organization",
        on_delete=models.CASCADE,
        related_name="audience_members",
    )
    full_name = models.CharField(max_length=150)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    preferred_language = models.CharField(max_length=10, default="en")
    location = models.CharField(max_length=150, blank=True)

    # Consent flags: can we contact this person on each channel?
    consent_email = models.BooleanField(default=False)
    consent_sms = models.BooleanField(default=False)
    consent_whatsapp = models.BooleanField(default=False)
    consent_push = models.BooleanField(default=False)

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.full_name
class Segment(models.Model):
    organization = models.ForeignKey(
        "accounts.Organization",
        on_delete=models.CASCADE,
        related_name="segments",
    )
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    # Optional filters: leave blank to match everyone
    language = models.CharField(max_length=10, blank=True)
    location = models.CharField(max_length=150, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def get_members(self):
        members = AudienceMember.objects.filter(
            organization=self.organization, is_active=True
        )
        if self.language:
            members = members.filter(preferred_language=self.language)
        if self.location:
            members = members.filter(location__iexact=self.location)
        return members

    def __str__(self):
        return self.name