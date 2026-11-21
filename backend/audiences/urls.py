from rest_framework.routers import DefaultRouter
from .views import AudienceMemberViewSet, SegmentViewSet

router = DefaultRouter()
router.register("audiences", AudienceMemberViewSet, basename="audience")
router.register("segments", SegmentViewSet, basename="segment")

urlpatterns = router.urls