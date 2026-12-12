import requests
from celery import shared_task
from django.conf import settings
from django.utils import timezone
from django.utils.html import escape, linebreaks

from audiences.models import AudienceMember
from campaigns.models import Campaign

from .channels import ChannelError, has_consent, is_demo, send_message
from .models import Delivery, Feedback

MAX_ATTEMPTS = 3
@shared_task(bind=True)
def analyze_feedback(self, feedback_id):
    """Ask the AI service whether a piece of feedback is positive, neutral or negative."""
    fb = Feedback.objects.select_related("delivery").get(pk=feedback_id)
    base = getattr(settings, "AI_SERVICE_URL", "http://127.0.0.1:8001")
    try:
        resp = requests.post(
            f"{base}/ai/sentiment",
            json={"text": fb.text, "language": fb.delivery.language},
            timeout=60,
        )
        resp.raise_for_status()
        data = resp.json()
    except requests.RequestException as exc:
        raise self.retry(exc=exc, countdown=10, max_retries=3)
    fb.sentiment = data["sentiment"]
    fb.score = data["score"]
    fb.save(update_fields=["sentiment", "score"])
    return fb.sentiment

MAX_ATTEMPTS = 3


@shared_task
def ping():
    return "pong"


def pick_version(campaign, language):
    """The approved version in the person's language, else any approved one."""
    approved = campaign.versions.filter(status="approved")
    return approved.filter(language=language).first() or approved.first()


@shared_task
def send_campaign(campaign_id):
    """Create a Delivery for every recipient and channel, and queue each one."""
    campaign = Campaign.objects.get(pk=campaign_id)
    if campaign.segment:
        members = campaign.segment.get_members()
    else:
        members = AudienceMember.objects.filter(
            organization=campaign.organization, is_active=True
        )

    queued = skipped = 0
    for member in members:
        version = pick_version(campaign, member.preferred_language)
        if version is None:
            continue
        for channel in campaign.channels:
            if not has_consent(member, channel):
                skipped += 1
                continue
            delivery, created = Delivery.objects.get_or_create(
                campaign=campaign,
                member=member,
                channel=channel,
                defaults={
                    "version": version,
                    "language": version.language,
                    "is_demo": is_demo(channel),
                },
            )
            if created:  # running this task twice never double-sends
                send_delivery.delay(delivery.id)
                queued += 1
    Campaign.objects.filter(pk=campaign_id).update(status="completed")
    return {"queued": queued, "skipped_no_consent": skipped}


@shared_task(bind=True)
def send_delivery(self, delivery_id):
    """Send one message. Retry on failure, give up after MAX_ATTEMPTS."""
    d = Delivery.objects.select_related("member", "campaign", "version").get(
        pk=delivery_id
    )
    if d.status in (Delivery.Status.SENT, Delivery.Status.DELIVERED):
        return "already sent"

    d.attempts += 1
    text = d.version.body if d.version else d.campaign.key_message
    try:
        send_message(d.channel, d.member, d.campaign.title, text)
    except ChannelError as exc:
        d.error = str(exc)[:300]
        if d.attempts < MAX_ATTEMPTS:
            d.status = Delivery.Status.QUEUED
            d.save()
            raise self.retry(exc=exc, countdown=5 * d.attempts, max_retries=MAX_ATTEMPTS)
        d.status = Delivery.Status.FAILED
        d.save()
        return "failed"

    d.status = Delivery.Status.SENT
    d.sent_at = timezone.now()
    d.error = ""
    d.save()
    return "sent"
@shared_task
def dispatch_due_campaigns():
    """Runs every minute: send active campaigns whose scheduled time has passed."""
    due = Campaign.objects.filter(
        status="active", scheduled_at__isnull=False, scheduled_at__lte=timezone.now()
    )
    ids = list(due.values_list("id", flat=True))
    for campaign_id in ids:
        send_campaign.delay(campaign_id)
    return {"dispatched": ids}
@shared_task(bind=True, max_retries=3, default_retry_delay=10)
def score_feedback_sentiment(self, feedback_id):
    try:
        feedback = Feedback.objects.get(id=feedback_id)
    except Feedback.DoesNotExist:
        return

    try:
        response = requests.post(
            f"{settings.AI_SERVICE_URL}/ai/sentiment",
            json={"text": feedback.text},
            timeout=10,
        )
        response.raise_for_status()
        data = response.json()
    except requests.RequestException as exc:
        raise self.retry(exc=exc)

    feedback.sentiment = data["sentiment"]
    feedback.score = data["score"]
    feedback.save(update_fields=["sentiment", "score"])