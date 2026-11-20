from rest_framework.routers import DefaultRouter
from .views import AudienceMemberViewSet

router = DefaultRouter()
router.register("audiences", AudienceMemberViewSet, basename="audience")

urlpatterns = router.urls