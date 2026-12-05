from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import SimpleRouter

from accounts.views import UserViewSet

# One central router: later modules (audiences, campaigns...) register here too.
router = SimpleRouter()
router.register("users", UserViewSet, basename="user")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("core.urls")),
    path("api/auth/", include("accounts.urls")),
    path("api/", include(router.urls)),
    path("api/", include("audiences.urls")),
    path("api/", include("campaigns.urls")),
    path("api/", include("delivery.urls")),
]