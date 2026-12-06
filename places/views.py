import json
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

from django.http import JsonResponse
from django.views import View

SYDNEY = (-33.8688, 151.2093)
CATALOGUE_PATH = Path(__file__).resolve().parent.parent / "src" / "data" / "sydneyCafes.json"
CAFES = json.loads(CATALOGUE_PATH.read_text(encoding="utf-8"))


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
    for cafe in CAFES:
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
            "name": cafe["name"],
            "lat": cafe["lat"],
            "lng": cafe["lng"],
            "vicinity": cafe["address"],
            "rating": cafe["rating"],
            "price_range": cafe["priceRange"],
            "price_level": price,
            "distance": distance_miles(origin, (cafe["lat"], cafe["lng"])),
            "match_score": min(score, 100),
            "tags": cafe["tags"],
            "photos": [],
            "source": "demo",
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
