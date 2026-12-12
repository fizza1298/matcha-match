from math import asin, cos, radians, sin, sqrt

from django.http import FileResponse, Http404, JsonResponse
from django.urls import reverse
from django.views import View
from django.views.decorators.http import require_safe

from .catalogue import CAFES, IMAGE_DIR, IMAGE_IDS
from .models import Place

SYDNEY = (-33.8688, 151.2093)


def coordinates(lat=None, lng=None):
    if lat is None and lng is None:
        return SYDNEY
    try:
        lat, lng = float(lat), float(lng)
    except (TypeError, ValueError):
        raise ValueError("Provide both lat and lng as numbers.") from None
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        raise ValueError("Coordinates are outside their valid ranges.")
    return lat, lng


def distance_miles(origin, destination):
    lat, lng = map(radians, origin)
    target_lat, target_lng = map(radians, destination)
    a = sin((target_lat - lat) / 2) ** 2 + cos(lat) * cos(target_lat) * sin((target_lng - lng) / 2) ** 2
    return round(2 * 3959 * asin(min(1, sqrt(a))), 1)


def list_cafes(origin=SYDNEY, *, budget=None, vibe=None):
    results = []
    stored = Place.objects.in_bulk([cafe["id"] for cafe in CAFES], field_name="catalogue_id")
    for cafe in CAFES:
        place = stored.get(cafe["id"])
        lat = place.latitude if place else cafe["lat"]
        lng = place.longitude if place else cafe["lng"]
        image = place.image_id if place else cafe["imageId"]
        website = place.website if place else cafe.get("website")
        price = len(cafe["priceRange"])
        tags = " ".join(cafe["tags"])
        score = cafe["matchScore"]
        if budget == "low" and price <= 2 or budget == "high" and price >= 3:
            score += 10
        if vibe and vibe.lower() in tags:
            score += 10
        results.append({
            "id": cafe["id"],
            "place_id": cafe["id"],
            "name": place.name if place else cafe["name"],
            "lat": lat,
            "lng": lng,
            "vicinity": place.address if place else cafe["address"],
            "rating": place.rating if place else cafe["rating"],
            "price_range": cafe["priceRange"],
            "price_level": price,
            "distance": distance_miles(origin, (lat, lng)),
            "match_score": min(score, 100),
            "tags": cafe["tags"],
            "photos": [reverse("cafe-image", args=[image])] if image in IMAGE_IDS else [],
            "website": website,
            "source": "directory" if website else "demo",
        })
    return sorted(results, key=lambda cafe: (-cafe["match_score"], cafe["distance"]))


class PlacesView(View):
    def get(self, request):
        try:
            origin = coordinates(request.GET.get("lat"), request.GET.get("lng"))
        except ValueError as error:
            return JsonResponse({"error": str(error)}, status=400)
        return JsonResponse(list_cafes(
            origin,
            budget=request.GET.get("budget"),
            vibe=request.GET.get("vibe"),
        ), safe=False)


@require_safe
def cafe_image(request, image_id):
    if image_id not in IMAGE_IDS:
        raise Http404
    response = FileResponse((IMAGE_DIR / f"{image_id}.jpg").open("rb"), content_type="image/jpeg")
    response["Cache-Control"] = "public, max-age=3600"
    return response
