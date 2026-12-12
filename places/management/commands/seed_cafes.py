from django.core.management.base import BaseCommand
from django.db import transaction

from places.catalogue import CAFES
from places.models import Place


class Command(BaseCommand):
    help = "Import the shared Sydney café catalogue into the Place table."

    @transaction.atomic
    def handle(self, *args, **options):
        for cafe in CAFES:
            Place.objects.update_or_create(
                catalogue_id=cafe["id"],
                defaults={
                    "name": cafe["name"],
                    "address": cafe["address"],
                    "website": cafe.get("website"),
                    "latitude": cafe["lat"],
                    "longitude": cafe["lng"],
                    "rating": cafe["rating"],
                    "price_level": {"$": "budget", "$$": "moderate"}.get(cafe["priceRange"], "premium"),
                    "image_id": cafe["imageId"],
                },
            )
        self.stdout.write(self.style.SUCCESS(f"Synced {len(CAFES)} cafés."))
