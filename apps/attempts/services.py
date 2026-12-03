from django.db import transaction
from django.utils import timezone

from .models import Attempt, UserAnswer


class AttemptStateError(Exception):
    """Raised when an attempt is not in a state that allows the operation."""


def start_attempt(user, test):
    """Create a fresh in-progress attempt for the user and test."""
    return Attempt.objects.create(user=user, test=test, test_title=test.title)


@transaction.atomic
def grade_attempt(attempt, answers):
    """Grade the submitted answers and freeze the result as snapshots.

    ``answers`` is a list of ``{"question": id, "selected_option": id|None}``
    entries that has already been validated against the test.
    """
    locked_attempt = (
        Attempt.objects.select_for_update()
        .select_related("test")
        .get(pk=attempt.pk, user_id=attempt.user_id)
    )

    if locked_attempt.status != Attempt.Status.IN_PROGRESS:
        raise AttemptStateError("This attempt has already been submitted.")

    questions = list(
        locked_attempt.test.questions.prefetch_related("options").order_by("order", "id")
    )
    answers_by_question = {
        answer["question"]: answer.get("selected_option") for answer in answers
    }

    rows = []
    correct_answers = 0

    for question in questions:
        options = list(question.options.all())
        correct_option = next((option for option in options if option.is_correct), None)
        selected_option_id = answers_by_question.get(question.id)
        selected_option = (
            next((option for option in options if option.id == selected_option_id), None)
            if selected_option_id is not None
            else None
        )

        if selected_option_id is not None and selected_option is None:
            raise AttemptStateError(
                "One or more selected answer options are not valid for this test."
            )

        is_correct = (
            selected_option is not None
            and correct_option is not None
            and selected_option.id == correct_option.id
        )
        if is_correct:
            correct_answers += 1

        rows.append(
            UserAnswer(
                attempt=locked_attempt,
                question=question,
                selected_option=selected_option,
                question_text=question.text,
                explanation=question.explanation,
                question_order=question.order,
                selected_option_text=selected_option.text if selected_option else "",
                correct_option_text=correct_option.text if correct_option else "",
                is_correct=is_correct,
            )
        )

    UserAnswer.objects.bulk_create(rows)

    locked_attempt.total_questions = len(questions)
    locked_attempt.correct_answers = correct_answers
    locked_attempt.status = Attempt.Status.COMPLETED
    locked_attempt.completed_at = timezone.now()
    locked_attempt.save(
        update_fields=[
            "total_questions",
            "correct_answers",
            "status",
            "completed_at",
        ]
    )

    return locked_attempt
