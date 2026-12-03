"""Local development settings: SQLite by default, debug enabled."""

from .base import *  # noqa: F401,F403
from .base import env_list

DEBUG = True

SECRET_KEY = SECRET_KEY or "django-insecure-development-only-secret-key"  # noqa: F405

ALLOWED_HOSTS = env_list("ALLOWED_HOSTS", "localhost,127.0.0.1,[::1]")
