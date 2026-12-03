from django.conf import settings
from django.db import models
from django.utils import timezone


class Attempt(models.Model):
    """One user's run through a test."""

    class Status(models.TextChoices):
        IN_PROGRESS = "IN_PROGRESS", "In progress"
        COMPLETED = "COMPLETED", "Completed"
        ABANDONED = "ABANDONED", "Abandoned"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="attempts",
    )
    test = models.ForeignKey(
        "tests.Test",
        on_delete=models.PROTECT,
        related_name="attempts",
    )
    # Snapshot so historical results do not depend on later title changes.
    test_title = models.CharField("Test title", max_length=255)
    started_at = models.DateTimeField("Started at", default=timezone.now)
    completed_at = models.DateTimeField("Completed at", null=True, blank=True)
    correct_answers = models.PositiveIntegerField("Correct answers", default=0)
    total_questions = models.PositiveIntegerField("Total questions", default=0)
    status = models.CharField(
        "Status",
        max_length=12,
        choices=Status.choices,
        default=Status.IN_PROGRESS,
    )

    class Meta:
        verbose_name = "Attempt"
        verbose_name_plural = "Attempts"
        ordering = ["-started_at", "-id"]

    def __str__(self):
        return f"{self.user} - {self.test_title} ({self.status})"


class UserAnswer(models.Model):
    """A per-question snapshot captured when an attempt is submitted.

    Live foreign keys are kept for traceability, but every value needed to
    render the historical result is copied here. If a question or option is
    later edited or deleted, the result stays intact.
    """

    attempt = models.ForeignKey(
        Attempt,
        on_delete=models.CASCADE,
        related_name="answers",
    )
    question = models.ForeignKey(
        "tests.Question",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="user_answers",
    )
    selected_option = models.ForeignKey(
        "tests.AnswerOption",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="selected_in_answers",
    )
    question_text = models.TextField("Question text")
    explanation = models.TextField("Explanation", blank=True)
    question_order = models.PositiveIntegerField("Question order", default=0)
    selected_option_text = models.TextField("Selected option text", blank=True)
    correct_option_text = models.TextField("Correct option text", blank=True)
    is_correct = models.BooleanField("Correct", default=False)

    class Meta:
        verbose_name = "User answer"
        verbose_name_plural = "User answers"
        ordering = ["question_order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["attempt", "question"],
                name="unique_answer_per_question_per_attempt",
            ),
        ]

    def __str__(self):
        return f"{self.attempt} - question {self.question_order}"
