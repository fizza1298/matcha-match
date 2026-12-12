import { Star, MapPin, Heart } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { type MatchaPlace } from "@/data/mockMatcha";
import { useFavorites } from "@/hooks/useFavorites";
import ReviewsSection from "./ReviewsSection";

export default function PlaceCard({ place }: { place: MatchaPlace }) {
  const { toggleHeart, isHearted, getHeartCount } = useFavorites();
  const saved = isHearted(place.id);

  return (
    <Card className="overflow-hidden rounded-3xl border bg-card">
      <div className="relative">
        <img src={place.image} alt="" loading="lazy" className="h-48 w-full object-cover" />
        <span className="absolute bottom-2 right-2 rounded-full bg-white/95 px-2 py-1 text-xs text-foreground">
          {place.website ? "Illustrative photo" : "Sample café"}
        </span>
        <button
          type="button" aria-label={`Save ${place.name}`} aria-pressed={saved}
          onClick={() => toggleHeart(place.id, place.name)}
          className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-medium shadow"
        >
          <Heart className={`size-4 ${saved ? "fill-current text-rose-600" : "text-[#284b34]"}`} />
          {getHeartCount(place.id)}
        </button>
        <span className="absolute right-3 top-3 rounded-full bg-[#284b34] px-3 py-1.5 text-sm font-semibold text-white">
          {place.matchScore}% match
        </span>
      </div>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-cute text-xl font-semibold">{place.name}</h3>
          {place.rating > 0 && <span className="flex items-center gap-1 text-sm font-semibold"><Star className="size-4 fill-current text-[#44744d]" />{place.rating.toFixed(1)}</span>}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin size={15} />{place.address}</p>
        <p className="mt-1 text-sm text-muted-foreground">{!place.website && `${place.priceRange} · `}{(place.distance * 1.609344).toFixed(1)} km from central Sydney</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {place.tags.map((tag) => <span key={tag} className="rounded-full bg-[#e7efdf] px-2.5 py-1 text-sm">{tag}</span>)}
        </div>
        {place.website && <a href={place.website} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-semibold underline">Visit café website</a>}
        <ReviewsSection place={place} />
      </CardContent>
    </Card>
  );
}
