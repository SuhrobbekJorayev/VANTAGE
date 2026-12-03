from django.urls import path

from .views import CheckInternalRegistrationView, RegisterInternalUserView

app_name = "internal_api"

urlpatterns = [
    path(
        "users/register/",
        RegisterInternalUserView.as_view(),
        name="register",
    ),
    path(
        "users/check-registration/",
        CheckInternalRegistrationView.as_view(),
        name="check_registration",
    ),
]
