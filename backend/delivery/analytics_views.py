from django.db.models import Avg, Count, F, Q
from rest_framework.decorators import api_view
from rest_framework.response import Response

from campaigns.models import Campaign

from .models import Delivery, Feedback

SENT_STATUSES = ["sent", "delivered"]


def _pct(part, whole):
    return round(part * 100 / whole, 1) if whole else 0.0


@api_view(["GET"])
def analytics_overview(request):
    org = getattr(request.user, "organization", None)
    campaigns = (
        Campaign.objects.filter(organization=org) if org else Campaign.objects.none()
    )
    deliveries = Delivery.objects.filter(campaign__in=campaigns)
    feedback = Feedback.objects.filter(delivery__campaign__in=campaigns)

    # distinct=True everywhere, because joining to events repeats rows
    delivery_stats = {
        row["campaign_id"]: row
        for row in deliveries.values("campaign_id").annotate(
            total=Count("id", distinct=True),
            sent=Count("id", filter=Q(status__in=SENT_STATUSES), distinct=True),
            failed=Count("id", filter=Q(status="failed"), distinct=True),
            opened=Count("id", filter=Q(events__kind="open"), distinct=True),
            clicked=Count("id", filter=Q(events__kind="click"), distinct=True),
        )
    }

    feedback_stats = {
        row["campaign_id"]: row
        for row in feedback.values(campaign_id=F("delivery__campaign_id")).annotate(
            total=Count("id"),
            positive=Count("id", filter=Q(sentiment="positive")),
            neutral=Count("id", filter=Q(sentiment="neutral")),
            negative=Count("id", filter=Q(sentiment="negative")),
            unscored=Count("id", filter=Q(sentiment="")),
            average_score=Avg("score"),
        )
    }

    by_channel = list(
        deliveries.values("channel")
        .annotate(
            total=Count("id"),
            sent=Count("id", filter=Q(status__in=SENT_STATUSES)),
            failed=Count("id", filter=Q(status="failed")),
        )
        .order_by("channel")
    )

    rows = []
    for c in campaigns.order_by("-created_at"):
        d = delivery_stats.get(c.id, {})
        f = feedback_stats.get(c.id, {})
        sent = d.get("sent", 0)
        avg = f.get("average_score")
        rows.append(
            {
                "id": c.id,
                "title": c.title,
                "status": c.status,
                "total": d.get("total", 0),
                "sent": sent,
                "failed": d.get("failed", 0),
                "opened": d.get("opened", 0),
                "clicked": d.get("clicked", 0),
                "open_rate": _pct(d.get("opened", 0), sent),
                "click_rate": _pct(d.get("clicked", 0), sent),
                "feedback": f.get("total", 0),
                "positive": f.get("positive", 0),
                "neutral": f.get("neutral", 0),
                "negative": f.get("negative", 0),
                "average_score": round(avg, 3) if avg is not None else None,
            }
        )

    total = sum(r["total"] for r in rows)
    sent = sum(r["sent"] for r in rows)
    failed = sum(r["failed"] for r in rows)
    opened = sum(r["opened"] for r in rows)
    clicked = sum(r["clicked"] for r in rows)
    overall_avg = feedback.aggregate(avg=Avg("score"))["avg"]

    return Response(
        {
            "totals": {
                "campaigns": len(rows),
                "deliveries": total,
                "sent": sent,
                "failed": failed,
                "delivery_rate": _pct(sent, total),
                "opened": opened,
                "clicked": clicked,
                "open_rate": _pct(opened, sent),
                "click_rate": _pct(clicked, sent),
                "feedback": sum(r["feedback"] for r in rows),
                "average_sentiment": round(overall_avg, 3) if overall_avg is not None else None,
            },
            "sentiment": {
                "positive": sum(r["positive"] for r in rows),
                "neutral": sum(r["neutral"] for r in rows),
                "negative": sum(r["negative"] for r in rows),
            },
            "by_channel": by_channel,
            "campaigns": rows,
        }
    )