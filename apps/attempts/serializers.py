from rest_framework import serializers

from apps.tests.models import AnswerOption, Test

from .models import Attempt, UserAnswer


class AttemptStartSerializer(serializers.Serializer):
    test = serializers.PrimaryKeyRelatedField(
        queryset=Test.objects.select_related("subject")
    )


class SubmittedAnswerSerializer(serializers.Serializer):
    question = serializers.IntegerField()
    selected_option = serializers.IntegerField(required=False, allow_null=True)


class SubmitAttemptSerializer(serializers.Serializer):
    answers = SubmittedAnswerSerializer(many=True, required=False)

    def validate(self, attrs):
        attempt = self.context["attempt"]
        answers = attrs.get("answers", [])

        question_ids = set(
            attempt.test.questions.values_list("id", flat=True)
        )
        option_questions = dict(
            AnswerOption.objects.filter(question__test=attempt.test).values_list(
                "id", "question_id"
            )
        )

        seen_questions = set()
        for answer in answers:
            question_id = answer["question"]
            if question_id not in question_ids:
                raise serializers.ValidationError(
                    {"answers": f"Question {question_id} does not belong to this test."}
                )
            if question_id in seen_questions:
                raise serializers.ValidationError(
                    {"answers": f"Question {question_id} was answered more than once."}
                )
            seen_questions.add(question_id)

            selected_option_id = answer.get("selected_option")
            if selected_option_id is not None:
                if option_questions.get(selected_option_id) != question_id:
                    raise serializers.ValidationError(
                        {
                            "answers": (
                                f"Answer option {selected_option_id} does not belong "
                                f"to question {question_id}."
                            )
                        }
                    )

        attrs["answers"] = answers
        return attrs


class AttemptSerializer(serializers.ModelSerializer):
    test = serializers.SerializerMethodField()

    class Meta:
        model = Attempt
        fields = (
            "id",
            "test",
            "status",
            "started_at",
            "completed_at",
            "correct_answers",
            "total_questions",
        )
        read_only_fields = fields

    def get_test(self, obj):
        return {"id": obj.test_id, "title": obj.test_title}


class UserAnswerResultSerializer(serializers.ModelSerializer):
    question = serializers.SerializerMethodField()
    selected_option = serializers.SerializerMethodField()
    correct_option = serializers.SerializerMethodField()

    class Meta:
        model = UserAnswer
        fields = (
            "question",
            "selected_option",
            "correct_option",
            "is_correct",
            "explanation",
        )
        read_only_fields = fields

    def get_question(self, obj):
        return {
            "id": obj.question_id,
            "text": obj.question_text,
            "order": obj.question_order,
        }

    def get_selected_option(self, obj):
        if obj.selected_option_id is None and not obj.selected_option_text:
            return None
        return {
            "id": obj.selected_option_id,
            "text": obj.selected_option_text,
        }

    def get_correct_option(self, obj):
        if not obj.correct_option_text:
            return None
        return {"text": obj.correct_option_text}


class AttemptResultSerializer(AttemptSerializer):
    answers = UserAnswerResultSerializer(many=True, read_only=True)

    class Meta(AttemptSerializer.Meta):
        fields = AttemptSerializer.Meta.fields + ("answers",)
        read_only_fields = fields
