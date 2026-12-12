from django.urls import path
from rest_framework.routers import SimpleRouter
from .feedback import SubmitFeedbackView
from .tracking import track_click, track_open
from .views import DeliveryViewSet, SendCampaignView
from .feedback_views import submit_feedback, feedback_summary
from .analytics_views import analytics_overview
router = SimpleRouter()
router.register("deliveries", DeliveryViewSet, basename="delivery")

urlpatterns = router.urls + [
    path("campaigns/<int:pk>/send/", SendCampaignView.as_view(), name="campaign-send"),
    path("track/open/<uuid:token>/", track_open, name="track-open"),
    path("track/click/<uuid:token>/", track_click, name="track-click"),
    path("feedback/<uuid:token>/", SubmitFeedbackView.as_view(), name="feedback"),
    path("track/feedback/<token>/", submit_feedback),
    path("feedback/summary/", feedback_summary),
    path("analytics/overview/", analytics_overview),
]