"""URL configuration for the VANTAGE backend."""

from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("apps.users.urls")),
    path("api/", include("apps.subscriptions.urls")),
    path("api/", include("apps.subjects.urls")),
    path("api/", include("apps.tests.urls")),
    path("api/", include("apps.attempts.urls")),
    path("api/admin/", include("apps.admin_api.urls")),
    path("api/internal/", include("apps.internal_api.urls")),
]
