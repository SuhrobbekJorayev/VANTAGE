from django.urls import path

from .views import MySubscriptionView

app_name = "subscriptions"

urlpatterns = [
    path("subscriptions/me/", MySubscriptionView.as_view(), name="my_subscription"),
]
