from rest_framework import serializers

from .models import Campaign, MessageTemplate, MessageVersion

ALLOWED_CHANNELS = {"sms", "email", "whatsapp", "push"}

LANG_NAMES = {
    "en": "English", "hi": "Hindi", "ta": "Tamil",
    "te": "Telugu", "bn": "Bengali", "mr": "Marathi",
}
TONES = ["informative", "urgent", "reassuring", "friendly", "formal"]


class CampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        fields = [
            "id", "title", "objective", "location",
            "segment", "key_message", "scheduled_at", "channels",
            "languages", "status", "created_at",
        ]
        read_only_fields = ["id", "created_at", "languages"]

    def validate_segment(self, value):
        org = self.context["request"].user.organization
        if value is not None and value.organization != org:
            raise serializers.ValidationError("Segment not found.")
        return value

    def validate_channels(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Channels must be a list.")
        invalid = [c for c in value if c not in ALLOWED_CHANNELS]
        if invalid:
            raise serializers.ValidationError(
                "Unsupported channels: " + ", ".join(invalid)
            )
        return value

    def validate(self, attrs):
        """A draft campaign can only go live once every language is approved."""
        new_status = attrs.get("status")
        current = self.instance.status if self.instance else None
        going_live = new_status in (Campaign.Status.ACTIVE, Campaign.Status.COMPLETED)
        if going_live and current in (None, Campaign.Status.DRAFT):
            languages = (self.instance.languages if self.instance else []) or []
            if not languages:
                raise serializers.ValidationError(
                    {"status": "Add and approve a message in Content Studio before scheduling."}
                )
            missing = self.instance.languages_missing_approval()
            if missing:
                names = ", ".join(LANG_NAMES.get(m, m) for m in missing)
                raise serializers.ValidationError(
                    {"status": f"Approve every language before scheduling. Still waiting: {names}."}
                )
        return attrs


class MessageTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = MessageTemplate
        fields = [
            "id", "name", "channel", "language",
            "subject", "body", "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class MessageVersionSerializer(serializers.ModelSerializer):
    language = serializers.ChoiceField(choices=list(LANG_NAMES))
    tone = serializers.ChoiceField(choices=TONES, default="informative", required=False)
    body = serializers.CharField(max_length=1500, allow_blank=True, required=False, default="")
    source = serializers.ChoiceField(
        choices=["manual", "ai_draft", "ai_translation"], default="manual", required=False
    )
    reviewer_name = serializers.SerializerMethodField()

    class Meta:
        model = MessageVersion
        fields = [
            "id", "campaign", "language", "tone", "body", "status", "source",
            "reviewer_name", "reviewer_note", "reviewed_at",
            "review_score", "review_passed", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "status", "reviewer_name", "reviewer_note", "reviewed_at",
            "review_score", "review_passed", "created_at", "updated_at",
        ]
        validators = []  # we check "one version per language" ourselves below

    def get_reviewer_name(self, obj):
        if not obj.reviewer:
            return None
        return obj.reviewer.get_full_name() or obj.reviewer.email

    def validate_campaign(self, value):
        if value.organization != self.context["request"].user.organization:
            raise serializers.ValidationError("Campaign not found.")
        return value

    def validate(self, attrs):
        if self.instance is None:
            exists = MessageVersion.objects.filter(
                campaign=attrs["campaign"], language=attrs["language"]
            ).exists()
            if exists:
                raise serializers.ValidationError(
                    {"language": "This campaign already has a version in that language."}
                )
        return attrs

    def create(self, validated_data):
        source = validated_data.get("source", "manual")
        validated_data["status"] = (
            MessageVersion.Status.DRAFT if source == "manual"
            else MessageVersion.Status.IN_REVIEW
        )
        validated_data["created_by"] = self.context["request"].user
        version = super().create(validated_data)

        campaign = version.campaign
        languages = list(campaign.languages or [])
        if version.language not in languages:
            languages.append(version.language)
            campaign.languages = languages
            campaign.save(update_fields=["languages"])
        return version

    def update(self, instance, validated_data):
        validated_data.pop("campaign", None)   # the campaign and language never change
        validated_data.pop("language", None)
        if "body" in validated_data and validated_data["body"] != instance.body:
            # new text means the old review and approval no longer apply
            instance.review_score = None
            instance.review_passed = None
            instance.reviewer = None
            instance.reviewed_at = None
            instance.reviewer_note = ""
            if instance.status in (
                MessageVersion.Status.APPROVED, MessageVersion.Status.NEEDS_EDITS
            ):
                instance.status = MessageVersion.Status.IN_REVIEW
        return super().update(instance, validated_data)