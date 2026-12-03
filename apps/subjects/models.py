from django.db import models


class Subject(models.Model):
    """A school subject (Matematika, Fizika, ...)."""

    name = models.CharField("Name", max_length=255, unique=True)
    description = models.TextField("Description", blank=True)
    is_active = models.BooleanField("Active", default=True)

    class Meta:
        verbose_name = "Subject"
        verbose_name_plural = "Subjects"
        ordering = ["name"]

    def __str__(self):
        return self.name
