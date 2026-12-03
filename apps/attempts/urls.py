from rest_framework.routers import SimpleRouter

from .views import AttemptViewSet

router = SimpleRouter()
router.register("attempts", AttemptViewSet, basename="attempt")

urlpatterns = router.urls
