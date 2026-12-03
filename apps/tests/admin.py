from django.contrib import admin
from django.core.exceptions import ValidationError
from django.forms.models import BaseInlineFormSet

from .models import AnswerOption, Question, Test


class AnswerOptionInlineFormSet(BaseInlineFormSet):
    def clean(self):
        super().clean()
        if any(self.errors):
            return

        correct_options = sum(
            1
            for form in self.forms
            if form.cleaned_data
            and not form.cleaned_data.get("DELETE")
            and form.cleaned_data.get("is_correct")
        )
        if correct_options != 1:
            raise ValidationError("Exactly one answer option must be marked as correct.")


class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    formset = AnswerOptionInlineFormSet
    extra = 0


class QuestionInline(admin.StackedInline):
    model = Question
    extra = 0
    show_change_link = True


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("id", "test", "short_text", "order")
    list_filter = ("test__subject",)
    search_fields = ("text", "test__title")
    list_select_related = ("test",)
    inlines = [AnswerOptionInline]
    ordering = ("test", "order", "id")

    @admin.display(description="Text")
    def short_text(self, obj):
        return str(obj)


@admin.register(Test)
class TestAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "subject", "target_audience", "is_demo", "is_active")
    list_filter = ("subject", "target_audience", "is_demo", "is_active")
    search_fields = ("title", "description", "subject__name")
    list_select_related = ("subject",)
    inlines = [QuestionInline]
    ordering = ("id",)
