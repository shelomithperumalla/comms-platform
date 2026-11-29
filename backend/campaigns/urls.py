from django.urls import path
from rest_framework.routers import DefaultRouter

from .ai_views import (
    GenerateView,
    OptimizeToneView,
    PersonalizeView,
    ReviewView,
    TranslateView,
)
from .views import CampaignViewSet, MessageTemplateViewSet, MessageVersionViewSet

router = DefaultRouter()
router.register("campaigns", CampaignViewSet, basename="campaign")
router.register("templates", MessageTemplateViewSet, basename="template")
router.register("message-versions", MessageVersionViewSet, basename="message-version")

urlpatterns = router.urls + [
    path("ai/generate/", GenerateView.as_view(), name="ai-generate"),
    path("ai/translate/", TranslateView.as_view(), name="ai-translate"),
    path("ai/personalize/", PersonalizeView.as_view(), name="ai-personalize"),
    path("ai/optimize-tone/", OptimizeToneView.as_view(), name="ai-optimize-tone"),
    path("ai/review/", ReviewView.as_view(), name="ai-review"),
]