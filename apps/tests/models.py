from django.db import models
from django.db.models import Q


class Test(models.Model):
    """A test belonging to a subject."""

    class TargetAudience(models.TextChoices):
        STUDENT = "STUDENT", "Student"
        TEACHER = "TEACHER", "Teacher"
        ALL = "ALL", "All"

    subject = models.ForeignKey(
        "subjects.Subject",
        on_delete=models.PROTECT,
        related_name="tests",
    )
    title = models.CharField("Title", max_length=255)
    description = models.TextField("Description", blank=True)
    target_audience = models.CharField(
        "Target audience",
        max_length=10,
        choices=TargetAudience.choices,
        default=TargetAudience.ALL,
    )
    is_demo = models.BooleanField("Demo", default=False)
    is_active = models.BooleanField("Active", default=True)

    class Meta:
        verbose_name = "Test"
        verbose_name_plural = "Tests"
        ordering = ["id"]

    def __str__(self):
        return self.title


class Question(models.Model):
    test = models.ForeignKey(
        Test,
        on_delete=models.CASCADE,
        related_name="questions",
    )
    text = models.TextField("Text")
    explanation = models.TextField("Explanation", blank=True)
    order = models.PositiveIntegerField("Order", default=0)

    class Meta:
        verbose_name = "Question"
        verbose_name_plural = "Questions"
        ordering = ["order", "id"]

    def __str__(self):
        return self.text[:80]


class AnswerOption(models.Model):
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="options",
    )
    text = models.TextField("Text")
    is_correct = models.BooleanField("Correct", default=False)
    order = models.PositiveIntegerField("Order", default=0)

    class Meta:
        verbose_name = "Answer option"
        verbose_name_plural = "Answer options"
        ordering = ["order", "id"]
        constraints = [
            # The API validates that exactly one option is correct; this
            # constraint guarantees at most one even outside the API.
            models.UniqueConstraint(
                fields=["question"],
                condition=Q(is_correct=True),
                name="one_correct_answer_option_per_question",
            ),
        ]

    def __str__(self):
        return self.text[:80]
