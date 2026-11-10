from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Lets the frontend (and us) confirm the Django backend is alive."""
    return Response({"status": "ok", "service": "django_backend"})