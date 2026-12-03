from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import (
    AdminAdminViewSet,
    AdminQuestionViewSet,
    AdminSubscriptionViewSet,
    AdminUserViewSet,
    DashboardOverviewView,
)

app_name = "admin_api"

router = SimpleRouter()
router.register("users", AdminUserViewSet, basename="admin-user")
router.register("subscriptions", AdminSubscriptionViewSet, basename="admin-subscription")
router.register("questions", AdminQuestionViewSet, basename="admin-question")
router.register("admins", AdminAdminViewSet, basename="admin-admin")

urlpatterns = [
    path("overview/", DashboardOverviewView.as_view(), name="overview"),
] + router.urls
