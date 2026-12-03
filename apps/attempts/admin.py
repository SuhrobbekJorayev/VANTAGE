from django.contrib import admin

from .models import Attempt, UserAnswer


class UserAnswerInline(admin.TabularInline):
    model = UserAnswer
    extra = 0
    can_delete = False
    fields = (
        "question",
        "question_text",
        "selected_option",
        "selected_option_text",
        "correct_option_text",
        "is_correct",
        "explanation",
    )
    readonly_fields = fields

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Attempt)
class AttemptAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "test_title",
        "status",
        "correct_answers",
        "total_questions",
        "started_at",
        "completed_at",
    )
    list_filter = ("status", "test__subject")
    search_fields = ("user__login", "test_title")
    list_select_related = ("user", "test")
    inlines = [UserAnswerInline]
    readonly_fields = (
        "user",
        "test",
        "test_title",
        "started_at",
        "completed_at",
        "correct_answers",
        "total_questions",
        "status",
    )
    ordering = ("-started_at", "-id")

    def has_add_permission(self, request):
        return False
