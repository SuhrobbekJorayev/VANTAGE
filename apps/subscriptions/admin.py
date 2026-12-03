from django.contrib import admin

from .models import Plan, Subscription


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "duration", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name",)
    ordering = ("id",)


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "plan", "status", "started_at", "expires_at")
    list_filter = ("status", "plan")
    search_fields = ("user__login", "user__username", "=user__telegram_id")
    list_select_related = ("user", "plan")
    date_hierarchy = "started_at"
    ordering = ("-started_at", "-id")
