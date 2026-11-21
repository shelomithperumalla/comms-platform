from rest_framework.routers import DefaultRouter
from .views import CampaignViewSet, MessageTemplateViewSet

router = DefaultRouter()
router.register("campaigns", CampaignViewSet, basename="campaign")
router.register("templates", MessageTemplateViewSet, basename="template")

urlpatterns = router.urls