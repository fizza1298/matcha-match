from django.test import SimpleTestCase
from django.urls import reverse


class PlacesTests(SimpleTestCase):
    def test_demo_catalogue_has_stable_ids_and_no_provider_urls(self):
        endpoint = reverse("places")
        first = self.client.get(endpoint).json()
        second = self.client.get(endpoint, {"lat": 0, "lng": 0}).json()
        self.assertEqual(len(first), 10)
        self.assertEqual({item["id"] for item in first}, {item["id"] for item in second})
        self.assertTrue(all(item["source"] == "demo" and item["photos"] == [] for item in first))
        self.assertGreater(second[0]["distance"], first[0]["distance"])

    def test_invalid_coordinates_return_bad_request(self):
        for params in ({"lat": 0}, {"lat": "nan", "lng": 0}, {"lat": 91, "lng": 0}):
            with self.subTest(params=params):
                self.assertEqual(self.client.get(reverse("places"), params).status_code, 400)
