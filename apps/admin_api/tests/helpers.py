from rest_framework.test import APIClient, APITestCase

from apps.subjects.models import Subject
from apps.tests.models import AnswerOption, Question, Test
from apps.users.models import User


class BaseAdminAPITestCase(APITestCase):
    def setUp(self):
        self.client = APIClient(HTTP_HOST="localhost")
        self.superuser = User.objects.create_superuser(
            login="root", password="Secret123", username="Root"
        )
        self.admin = User.objects.create_user(
            login="admin", password="Secret123", username="Admin", is_staff=True
        )
        self.user = User.objects.create_user(
            login="user", password="Secret123", username="User"
        )
        self.other = User.objects.create_user(
            login="other", password="Secret123", username="Other"
        )

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def unauthenticate(self):
        self.client.force_authenticate(user=None)

    def create_subject(self, name="Matematika"):
        return Subject.objects.create(name=name)

    def create_test(
        self,
        subject=None,
        title="Test 01",
        is_demo=True,
        is_active=True,
        audience=Test.TargetAudience.STUDENT,
    ):
        subject = subject or self.create_subject()
        return Test.objects.create(
            subject=subject,
            title=title,
            description="Test description",
            target_audience=audience,
            is_demo=is_demo,
            is_active=is_active,
        )

    def add_question(
        self,
        test,
        text="2 + 2 = ?",
        explanation="2 + 2 equals 4.",
        order=1,
    ):
        question = Question.objects.create(
            test=test, text=text, explanation=explanation, order=order
        )
        AnswerOption.objects.create(
            question=question, text="4", is_correct=True, order=1
        )
        AnswerOption.objects.create(
            question=question, text="5", is_correct=False, order=2
        )
        return question
