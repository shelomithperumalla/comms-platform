from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import DeliveryViewSet, SendCampaignView

router = SimpleRouter()
router.register("deliveries", DeliveryViewSet, basename="delivery")

urlpatterns = router.urls + [
    path("campaigns/<int:pk>/send/", SendCampaignView.as_view(), name="campaign-send"),
]