from rest_framework.routers import SimpleRouter

from .views import TestViewSet

router = SimpleRouter()
router.register("tests", TestViewSet, basename="test")

urlpatterns = router.urls
