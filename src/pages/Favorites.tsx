import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import Header from "@/components/Header";
import PlaceCard from "@/components/PlaceCard";
import { mockMatchaPlaces } from "@/data/mockMatcha";
import { useFavorites } from "@/hooks/useFavorites";

export default function Favorites() {
  const { isHearted } = useFavorites();
  const saved = mockMatchaPlaces.filter((place) => isHearted(place.id));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
        <h1 className="font-cute text-5xl font-semibold">Your favorites</h1>
        <p className="mb-8 mt-2 text-muted-foreground">Cafés you’ve saved on this device.</p>
        {saved.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((place) => <PlaceCard key={place.id} place={place} />)}
          </div>
        ) : (
          <div className="rounded-3xl border bg-card p-8 text-center">
            <Heart className="mx-auto mb-3 text-[#44744d]" />
            <p>Tap the heart on a café to save it here.</p>
            <Link to="/home" className="mt-4 inline-block rounded-full bg-[#284b34] px-5 py-2.5 font-semibold text-white">Explore cafés</Link>
          </div>
        )}
      </main>
    </div>
  );
}
