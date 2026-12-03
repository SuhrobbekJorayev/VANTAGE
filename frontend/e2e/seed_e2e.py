"""Create deterministic data for the VANTAGE frontend E2E suite.

Run with the local SQLite database only:

    python frontend/e2e/seed_e2e.py

The script forces DATABASE_URL to an empty value so Django never picks up a
remote PostgreSQL URL from the environment or ``.env``.
"""

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
os.environ["DATABASE_URL"] = ""
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")

import django  # noqa: E402

django.setup()

from django.contrib.auth import get_user_model  # noqa: E402

from apps.subjects.models import Subject  # noqa: E402
from apps.subscriptions.models import Plan  # noqa: E402
from apps.subscriptions.services import (  # noqa: E402
    create_free_subscription,
    grant_vip,
)
from apps.tests.models import AnswerOption, Question, Test  # noqa: E402

User = get_user_model()

FREE_LOGIN = "e2e_free"
FREE_PASSWORD = "E2eFree123"
FRESH_LOGIN = "e2e_fresh"
FRESH_PASSWORD = "E2eFresh123"
VIP_LOGIN = "e2e_vip"
VIP_PASSWORD = "E2eVip123"
ADMIN_LOGIN = "e2e_admin"
ADMIN_PASSWORD = "E2eAdmin123"
SUPERUSER_LOGIN = "e2e_superuser"
SUPERUSER_PASSWORD = "E2eSuper123"

SUBJECT_NAME = "E2E Matematika"
EMPTY_SUBJECT_NAME = "E2E Bosh fan"

DEMO_TEST_TITLE = "E2E Demo Test"
VIP_TEST_TITLE = "E2E VIP Test"
TEACHER_TEST_TITLE = "E2E Teacher Test"


def cleanup() -> None:
    User.objects.filter(login__in=[FREE_LOGIN, FRESH_LOGIN, VIP_LOGIN, ADMIN_LOGIN, SUPERUSER_LOGIN]).delete()
    Test.objects.filter(
        title__in=[DEMO_TEST_TITLE, VIP_TEST_TITLE, TEACHER_TEST_TITLE]
    ).delete()
    Subject.objects.filter(name__in=[SUBJECT_NAME, EMPTY_SUBJECT_NAME]).delete()


def add_question(test, text, options, correct, explanation, order):
    question = Question.objects.create(
        test=test,
        text=text,
        explanation=explanation,
        order=order,
    )
    AnswerOption.objects.bulk_create(
        [
            AnswerOption(
                question=question,
                text=option,
                is_correct=option == correct,
                order=index,
            )
            for index, option in enumerate(options, start=1)
        ]
    )


def main() -> None:
    cleanup()

    Plan.objects.get_or_create(name="Free", defaults={"duration": None, "is_active": True})
    Plan.objects.get_or_create(name="VIP", defaults={"duration": 30, "is_active": True})

    free_user = User.objects.create_user(
        login=FREE_LOGIN,
        username="E2E Free",
        password=FREE_PASSWORD,
    )
    fresh_user = User.objects.create_user(
        login=FRESH_LOGIN,
        username="E2E Fresh",
        password=FRESH_PASSWORD,
    )
    vip_user = User.objects.create_user(
        login=VIP_LOGIN,
        username="E2E VIP",
        password=VIP_PASSWORD,
    )
    User.objects.create_user(
        login=ADMIN_LOGIN,
        username="E2E Admin",
        password=ADMIN_PASSWORD,
        is_staff=True,
        is_superuser=False,
    )
    User.objects.create_superuser(
        login=SUPERUSER_LOGIN,
        username="E2E Superuser",
        password=SUPERUSER_PASSWORD,
    )

    for user in (free_user, fresh_user, vip_user):
        create_free_subscription(user)
    grant_vip(vip_user, duration_days=30)

    subject = Subject.objects.create(
        name=SUBJECT_NAME,
        description="E2E sinovlari uchun matematika fani.",
    )
    Subject.objects.create(
        name=EMPTY_SUBJECT_NAME,
        description="Testlarsiz fan — bo‘sh holatni tekshirish uchun.",
    )

    demo_test = Test.objects.create(
        subject=subject,
        title=DEMO_TEST_TITLE,
        description="Bepul demo test: arifmetika asoslari.",
        target_audience=Test.TargetAudience.STUDENT,
        is_demo=True,
    )
    vip_test = Test.objects.create(
        subject=subject,
        title=VIP_TEST_TITLE,
        description="VIP test: ko‘paytirish va bo‘lish.",
        target_audience=Test.TargetAudience.STUDENT,
        is_demo=False,
    )
    teacher_test = Test.objects.create(
        subject=subject,
        title=TEACHER_TEST_TITLE,
        description="O‘qituvchilar uchun qisqa test.",
        target_audience=Test.TargetAudience.TEACHER,
        is_demo=False,
    )

    add_question(
        demo_test,
        "2 + 2 = ?",
        ["3", "4", "5", "6"],
        "4",
        "2 + 2 = 4.",
        1,
    )
    add_question(
        demo_test,
        "3 * 9 = ?",
        ["27", "29", "30"],
        "27",
        "3 × 9 = 27.",
        2,
    )
    add_question(
        demo_test,
        "10 - 9 = ?",
        ["0", "1", "2"],
        "1",
        "10 − 9 = 1.",
        3,
    )

    add_question(
        vip_test,
        "5 * 6 = ?",
        ["30", "25", "36"],
        "30",
        "5 × 6 = 30.",
        1,
    )
    add_question(
        vip_test,
        "12 / 4 = ?",
        ["2", "3", "4"],
        "3",
        "12 ÷ 4 = 3.",
        2,
    )

    add_question(
        teacher_test,
        "2 + 6 = ?",
        ["7", "8", "9"],
        "8",
        "2 + 6 = 8.",
        1,
    )

    print("E2E data seeded:")
    print(f"  free:  {FREE_LOGIN} / {FREE_PASSWORD}")
    print(f"  fresh: {FRESH_LOGIN} / {FRESH_PASSWORD}")
    print(f"  vip:   {VIP_LOGIN} / {VIP_PASSWORD}")
    print(f"  admin: {ADMIN_LOGIN} / {ADMIN_PASSWORD}")
    print(f"  root:  {SUPERUSER_LOGIN} / {SUPERUSER_PASSWORD}")
    print(f"  subject={subject.id} demo_test={demo_test.id} "
          f"vip_test={vip_test.id} teacher_test={teacher_test.id}")


if __name__ == "__main__":
    main()
