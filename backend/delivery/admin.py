from django.contrib import admin

from .models import Delivery, EngagementEvent, Feedback

@admin.register(Delivery)
class DeliveryAdmin(admin.ModelAdmin):
    list_display = ("campaign", "member", "channel", "language", "status", "is_demo", "attempts")
    list_filter = ("status", "channel", "language", "is_demo")
@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ("delivery", "text", "sentiment", "score", "created_at")
    list_filter = ("sentiment",)