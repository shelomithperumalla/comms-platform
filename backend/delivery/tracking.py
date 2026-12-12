import base64

from django.conf import settings
from django.http import HttpResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET

from .models import Delivery, EngagementEvent

# A 1x1 transparent GIF
PIXEL = base64.b64decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7")


@require_GET
def track_open(request, token):
    delivery = get_object_or_404(Delivery, tracking_token=token)
    EngagementEvent.objects.create(delivery=delivery, kind="open")
    return HttpResponse(PIXEL, content_type="image/gif")


@require_GET
def track_click(request, token):
    delivery = get_object_or_404(Delivery, tracking_token=token)
    EngagementEvent.objects.create(delivery=delivery, kind="click")
    # Always redirect to our own landing page, never to a link from the URL
    return HttpResponseRedirect(settings.TRACKING_LANDING_URL)