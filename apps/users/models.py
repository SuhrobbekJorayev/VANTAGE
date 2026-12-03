from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    """Manager that uses ``login`` (not ``username``) as the credential."""

    use_in_migrations = True

    def _create_user(self, login, password, **extra_fields):
        if not login:
            raise ValueError("The login must be set.")

        login = self.model.normalize_username(login)
        user = self.model(login=login, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, login, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(login, password, **extra_fields)

    def create_superuser(self, login, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self._create_user(login, password, **extra_fields)


class User(AbstractUser):
    """Custom user model.

    ``login`` and ``password`` are the credentials used on the website.
    ``username`` is only the display name shown in the UI, so it is not unique.
    ``telegram_id`` is unique but nullable, because admin accounts are created
    manually and are not linked to Telegram.
    """

    telegram_id = models.BigIntegerField(
        "Telegram ID",
        unique=True,
        null=True,
        blank=True,
        help_text="Telegram user ID; empty for admin accounts.",
    )
    login = models.CharField(
        "Login",
        max_length=150,
        unique=True,
        help_text="Unique credential used to sign in.",
    )
    # AbstractUser's username is unique and validated as an identifier, but here
    # it is a display name such as "Ali Valiyev", so both are relaxed.
    username = models.CharField("Username", max_length=150)

    USERNAME_FIELD = "login"
    REQUIRED_FIELDS = ["username"]

    objects = UserManager()

    class Meta:
        verbose_name = "User"
        verbose_name_plural = "Users"
        ordering = ["id"]

    def __str__(self):
        return self.username or self.login
