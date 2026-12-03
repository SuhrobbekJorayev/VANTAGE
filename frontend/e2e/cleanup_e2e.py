"""Remove the deterministic data created by seed_e2e.py.

The script forces DATABASE_URL to an empty value so it can only touch the local
SQLite database.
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
from apps.tests.models import Test  # noqa: E402

User = get_user_model()

LOGINS = ["e2e_free", "e2e_fresh", "e2e_vip", "e2e_admin", "e2e_superuser"]
TEST_TITLES = ["E2E Demo Test", "E2E VIP Test", "E2E Teacher Test"]
SUBJECT_NAMES = ["E2E Matematika", "E2E Bosh fan"]


def main() -> None:
    User.objects.filter(login__in=LOGINS).delete()
    Test.objects.filter(title__in=TEST_TITLES).delete()
    Subject.objects.filter(name__in=SUBJECT_NAMES).delete()
    print("E2E data cleaned.")


if __name__ == "__main__":
    main()
