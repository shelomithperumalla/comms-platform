from django.contrib import admin

from .models import Delivery


@admin.register(Delivery)
class DeliveryAdmin(admin.ModelAdmin):
    list_display = ("campaign", "member", "channel", "language", "status", "is_demo", "attempts")
    list_filter = ("status", "channel", "language", "is_demo")