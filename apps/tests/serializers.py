from django.db import transaction
from rest_framework import serializers

from apps.subjects.models import Subject

from .models import AnswerOption, Question, Test


class SubjectSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ("id", "name")
        read_only_fields = fields


class TestReadSerializer(serializers.ModelSerializer):
    subject = SubjectSummarySerializer(read_only=True)

    class Meta:
        model = Test
        fields = (
            "id",
            "subject",
            "title",
            "description",
            "target_audience",
            "is_demo",
            "is_active",
        )
        read_only_fields = fields


class TestUpdateSerializer(serializers.ModelSerializer):
    """Metadata-only updates; questions are only created with the test."""

    class Meta:
        model = Test
        fields = (
            "id",
            "subject",
            "title",
            "description",
            "target_audience",
            "is_demo",
            "is_active",
        )
        read_only_fields = ("id",)

    def validate(self, attrs):
        if "questions" in self.initial_data:
            raise serializers.ValidationError(
                {"questions": "Questions can only be provided when creating a test."}
            )
        return attrs


class AnswerOptionWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnswerOption
        fields = ("text", "is_correct", "order")


class QuestionWriteSerializer(serializers.ModelSerializer):
    options = AnswerOptionWriteSerializer(many=True)

    class Meta:
        model = Question
        fields = ("text", "explanation", "order", "options")

    def validate_options(self, options):
        if not options:
            raise serializers.ValidationError("At least one answer option is required.")
        correct_options = sum(1 for option in options if option.get("is_correct"))
        if correct_options != 1:
            raise serializers.ValidationError(
                "Exactly one answer option must be marked as correct."
            )
        return options


class TestCreateSerializer(serializers.ModelSerializer):
    """Creates a test together with its questions and answer options."""

    questions = QuestionWriteSerializer(many=True, required=False)

    class Meta:
        model = Test
        fields = (
            "id",
            "subject",
            "title",
            "description",
            "target_audience",
            "is_demo",
            "is_active",
            "questions",
        )
        read_only_fields = ("id",)

    @transaction.atomic
    def create(self, validated_data):
        questions_data = validated_data.pop("questions", [])
        test = Test.objects.create(**validated_data)

        for question_data in questions_data:
            options_data = question_data.pop("options")
            question = Question.objects.create(test=test, **question_data)
            AnswerOption.objects.bulk_create(
                AnswerOption(question=question, **option_data)
                for option_data in options_data
            )

        return test


class AnswerOptionPublicSerializer(serializers.ModelSerializer):
    """Answer option exposed while taking a test (no correctness data)."""

    class Meta:
        model = AnswerOption
        fields = ("id", "text", "order")
        read_only_fields = fields


class QuestionPublicSerializer(serializers.ModelSerializer):
    """Question exposed while taking a test (no explanation or answer key)."""

    options = AnswerOptionPublicSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = ("id", "text", "order", "options")
        read_only_fields = fields
