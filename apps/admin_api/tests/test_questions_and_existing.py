from apps.tests.models import AnswerOption, Question

from .helpers import BaseAdminAPITestCase


class QuestionAndExistingManagementTests(BaseAdminAPITestCase):
    def test_regular_admin_can_manage_subjects_and_tests(self):
        self.authenticate(self.admin)

        response = self.client.post(
            "/api/subjects/", {"name": "Fizika", "description": "Physics"}, format="json"
        )
        self.assertEqual(response.status_code, 201)
        subject_id = response.data["id"]

        response = self.client.post(
            "/api/tests/",
            {
                "subject": subject_id,
                "title": "Admin Test",
                "description": "Created by admin",
                "target_audience": "STUDENT",
                "is_demo": True,
                "is_active": True,
                "questions": [
                    {
                        "text": "1 + 1 = ?",
                        "explanation": "One plus one is two.",
                        "order": 1,
                        "options": [
                            {"text": "2", "is_correct": True, "order": 1},
                            {"text": "3", "is_correct": False, "order": 2},
                        ],
                    }
                ],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        test_id = response.data["id"]

        response = self.client.patch(
            f"/api/tests/{test_id}/", {"is_active": False}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        response = self.client.patch(
            f"/api/subjects/{subject_id}/", {"is_active": False}, format="json"
        )
        self.assertEqual(response.status_code, 200)

        self.authenticate(self.user)
        self.assertEqual(self.client.get(f"/api/tests/{test_id}/").status_code, 404)
        self.assertEqual(
            self.client.get(f"/api/subjects/{subject_id}/").status_code, 404
        )
        self.assertEqual(
            self.client.post(
                "/api/subjects/", {"name": "Blocked"}, format="json"
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                "/api/tests/",
                {"subject": subject_id, "title": "Blocked"},
                format="json",
            ).status_code,
            403,
        )

    def test_student_question_endpoint_stays_sanitized(self):
        subject = self.create_subject()
        test = self.create_test(subject=subject, is_demo=True)
        self.add_question(test, explanation="Secret explanation")

        self.authenticate(self.user)
        response = self.client.get(f"/api/tests/{test.id}/questions/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertNotIn("explanation", response.data[0])
        self.assertNotIn("is_correct", response.data[0]["options"][0])

    def test_admin_creates_question_with_options(self):
        subject = self.create_subject()
        test = self.create_test(subject=subject)
        self.authenticate(self.admin)

        response = self.client.post(
            "/api/admin/questions/",
            {
                "test": test.id,
                "text": "3 * 3 = ?",
                "explanation": "Three times three is nine.",
                "order": 2,
                "options": [
                    {"text": "9", "is_correct": True, "order": 1},
                    {"text": "6", "is_correct": False, "order": 2},
                ],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["test"], test.id)
        self.assertEqual(response.data["test_title"], test.title)
        self.assertEqual(response.data["explanation"], "Three times three is nine.")
        self.assertEqual(len(response.data["options"]), 2)
        self.assertEqual(
            sum(option["is_correct"] for option in response.data["options"]), 1
        )

    def test_question_requires_exactly_one_correct_option(self):
        subject = self.create_subject()
        test = self.create_test(subject=subject)
        self.authenticate(self.admin)

        base = {
            "test": test.id,
            "text": "Invalid question",
            "explanation": "",
            "order": 1,
        }

        zero_correct = dict(
            base,
            options=[
                {"text": "A", "is_correct": False, "order": 1},
                {"text": "B", "is_correct": False, "order": 2},
            ],
        )
        response = self.client.post(
            "/api/admin/questions/", zero_correct, format="json"
        )
        self.assertEqual(response.status_code, 400)

        two_correct = dict(
            base,
            options=[
                {"text": "A", "is_correct": True, "order": 1},
                {"text": "B", "is_correct": True, "order": 2},
            ],
        )
        response = self.client.post(
            "/api/admin/questions/", two_correct, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Question.objects.filter(text="Invalid question").exists())

    def test_update_question_replaces_options(self):
        subject = self.create_subject()
        test = self.create_test(subject=subject)
        question = self.add_question(test)
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/admin/questions/{question.pk}/",
            {
                "text": "Updated question",
                "explanation": "Updated explanation",
                "options": [
                    {"text": "A", "is_correct": False, "order": 1},
                    {"text": "B", "is_correct": True, "order": 2},
                    {"text": "C", "is_correct": False, "order": 3},
                ],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        question.refresh_from_db()
        self.assertEqual(question.text, "Updated question")
        self.assertEqual(question.explanation, "Updated explanation")
        self.assertEqual(question.options.count(), 3)
        self.assertEqual(question.options.filter(is_correct=True).count(), 1)
        self.assertEqual(
            list(question.options.values_list("text", flat=True)), ["A", "B", "C"]
        )

    def test_question_cannot_be_moved_to_another_test(self):
        subject = self.create_subject()
        first = self.create_test(subject=subject, title="First")
        second = self.create_test(subject=subject, title="Second")
        question = self.add_question(first)
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/admin/questions/{question.pk}/",
            {"test": second.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_delete_question(self):
        subject = self.create_subject()
        test = self.create_test(subject=subject)
        question = self.add_question(test)
        self.authenticate(self.admin)

        response = self.client.delete(f"/api/admin/questions/{question.pk}/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Question.objects.filter(pk=question.pk).exists())

    def test_question_list_filters(self):
        subject = self.create_subject()
        first = self.create_test(subject=subject, title="First")
        second = self.create_test(subject=subject, title="Second")
        self.add_question(first, text="Alpha question", order=1)
        self.add_question(first, text="Beta question", order=2)
        self.add_question(second, text="Gamma question", order=1)

        self.authenticate(self.admin)
        response = self.client.get(f"/api/admin/questions/?test={first.pk}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)

        response = self.client.get("/api/admin/questions/?search=gamma")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["text"], "Gamma question")

    def test_regular_user_cannot_manage_questions(self):
        self.authenticate(self.user)
        self.assertEqual(self.client.get("/api/admin/questions/").status_code, 403)
        response = self.client.post(
            "/api/admin/questions/",
            {"test": 1, "text": "Blocked", "options": []},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
