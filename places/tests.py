from io import StringIO

from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse

from .catalogue import CAFES
from .models import Place


class PlacesTests(TestCase):
    def test_catalogue_has_stable_ids_and_local_images(self):
        endpoint = reverse("places")
        first = self.client.get(endpoint).json()
        second = self.client.get(endpoint, {"lat": 0, "lng": 0}).json()
        self.assertEqual(len(first), len(CAFES))
        self.assertEqual({item["id"] for item in first}, {item["id"] for item in second})
        self.assertTrue(all(item["photos"][0].startswith("/api/places/images/") for item in first))
        self.assertGreater(second[0]["distance"], first[0]["distance"])
        photo = self.client.get(next(item for item in first if item["id"] == "kahii-kent-st")["photos"][0])
        self.addCleanup(photo.close)
        self.assertEqual(photo.status_code, 200)
        self.assertEqual(photo["Content-Type"], "image/jpeg")

    def test_seed_is_idempotent_and_api_uses_stored_records(self):
        for _ in range(2):
            call_command("seed_cafes", stdout=StringIO())
        self.assertEqual(Place.objects.count(), len(CAFES))
        Place.objects.filter(catalogue_id="kahii-kent-st").update(name="Kahii Sydney")
        catalogue = self.client.get(reverse("places")).json()
        kahii = next(item for item in catalogue if item["id"] == "kahii-kent-st")
        self.assertEqual(kahii["name"], "Kahii Sydney")
        self.assertEqual(kahii["source"], "directory")

    def test_invalid_coordinates_return_bad_request(self):
        for params in ({"lat": 0}, {"lat": "nan", "lng": 0}, {"lat": 91, "lng": 0}):
            with self.subTest(params=params):
                self.assertEqual(self.client.get(reverse("places"), params).status_code, 400)
