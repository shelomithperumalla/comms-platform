import requests
from django.conf import settings
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsContentRole

LANGS = ["en", "hi", "ta", "te", "bn", "mr"]
TONES = ["informative", "urgent", "reassuring", "friendly", "formal"]
CHANNELS = ["sms", "email", "whatsapp", "push"]


class GenerateSerializer(serializers.Serializer):
    objective = serializers.CharField(min_length=5, max_length=300)
    audience = serializers.CharField(min_length=2, max_length=200)
    tone = serializers.ChoiceField(choices=TONES, default="informative")
    language = serializers.ChoiceField(choices=LANGS, default="en")
    channel = serializers.ChoiceField(choices=CHANNELS, default="sms")
    direction = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")


class TranslateSerializer(serializers.Serializer):
    text = serializers.CharField(min_length=1, max_length=1000)
    source = serializers.ChoiceField(choices=LANGS, default="en")
    target = serializers.ChoiceField(choices=LANGS)


class ProfileSerializer(serializers.Serializer):
    age_group = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")
    occupation = serializers.CharField(max_length=60, required=False, allow_blank=True, default="")
    region = serializers.CharField(max_length=60, required=False, allow_blank=True, default="")
    preferred_language = serializers.ChoiceField(choices=LANGS, default="en")


class PersonalizeSerializer(serializers.Serializer):
    message = serializers.CharField(min_length=5, max_length=700)
    objective = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")
    profile = ProfileSerializer()


class OptimizeSerializer(serializers.Serializer):
    message = serializers.CharField(min_length=5, max_length=700)
    objective = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")
    audience = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    language = serializers.ChoiceField(choices=LANGS, default="en")


class ReviewSerializer(serializers.Serializer):
    message = serializers.CharField(min_length=1, max_length=1500)
    language = serializers.ChoiceField(choices=LANGS, default="en")
    channel = serializers.ChoiceField(choices=CHANNELS, default="sms")


class AIProxyView(APIView):
    """Checks the user's role and the input, then forwards it to the AI service."""

    permission_classes = [IsContentRole]
    serializer_class = None
    ai_path = ""

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)

        base = getattr(settings, "AI_SERVICE_URL", "http://127.0.0.1:8001")
        try:
            resp = requests.post(
                f"{base}{self.ai_path}", json=serializer.validated_data, timeout=120
            )
        except requests.RequestException:
            return Response(
                {"detail": "The AI service is not reachable. Start it and try again."},
                status=502,
            )

        try:
            data = resp.json()
        except ValueError:
            data = {}

        if resp.status_code >= 400:
            detail = data.get("detail") if isinstance(data, dict) else None
            if not isinstance(detail, str):
                detail = "The AI service could not process this request."
            return Response(
                {"detail": detail},
                status=resp.status_code if resp.status_code < 500 else 502,
            )
        return Response(data)


class GenerateView(AIProxyView):
    serializer_class = GenerateSerializer
    ai_path = "/ai/generate"


class TranslateView(AIProxyView):
    serializer_class = TranslateSerializer
    ai_path = "/ai/translate"


class PersonalizeView(AIProxyView):
    serializer_class = PersonalizeSerializer
    ai_path = "/ai/personalize"


class OptimizeToneView(AIProxyView):
    serializer_class = OptimizeSerializer
    ai_path = "/ai/optimize-tone"


class ReviewView(AIProxyView):
    serializer_class = ReviewSerializer
    ai_path = "/ai/review"