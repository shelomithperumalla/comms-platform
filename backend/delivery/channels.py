import random

from django.conf import settings
from django.core.mail import send_mail


class ChannelError(Exception):
    """Raised when a message could not be sent on a channel."""


# Which consent flag on AudienceMember covers which channel.
# "web" has no flag: it is a public broadcast, not a personal message.
CONSENT_FIELD = {
    "email": "consent_email",
    "sms": "consent_sms",
    "whatsapp": "consent_whatsapp",
    "push": "consent_push",
}


def has_consent(member, channel):
    field = CONSENT_FIELD.get(channel)
    return True if field is None else bool(getattr(member, field))


def is_demo(channel):
    """True when nothing is really sent to the person."""
    if channel == "email":
        backend = settings.MAILERS.get("default", {}).get("BACKEND", "")
        return any(name in backend for name in ("console", "locmem", "dummy"))
    return True


def send_email(member, subject, text, html=None):
    if not member.email:
        raise ChannelError("Member has no email address")
    send_mail(
        subject, text, settings.DEFAULT_FROM_EMAIL, [member.email], html_message=html
    )


def simulate(channel, member, text):
    if channel in ("sms", "whatsapp") and not member.phone:
        raise ChannelError("Member has no phone number")
    if random.random() < settings.DEMO_FAILURE_RATE:
        raise ChannelError("Simulated network error")
    print(f"[DEMO {channel.upper()}] to {member.full_name}: {text[:60]}")


def send_message(channel, member, subject, text):
    """Send one message. Raises ChannelError on failure."""
    if channel == "email":
        send_email(member, subject, text)
    elif channel in ("sms", "whatsapp", "push", "web"):
        simulate(channel, member, text)
    else:
        raise ChannelError(f"Unknown channel: {channel}")