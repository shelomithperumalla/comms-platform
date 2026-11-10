from django.shortcuts import render

# Create your views here.
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def health_check(request):
    """Lets the frontend (and us) confirm the Django backend is alive."""
    return Response({"status": "ok", "service": "django_backend"})