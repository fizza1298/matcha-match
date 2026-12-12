from django.urls import path
from .views import PlacesView, cafe_image

urlpatterns = [
    path("places/images/<slug:image_id>.jpg", cafe_image, name="cafe-image"),
    path("places/", PlacesView.as_view(), name="places"),  # <-- NO leading 'api/'
]
