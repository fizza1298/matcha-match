import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import Header from "@/components/Header";
import ListView from "@/components/ListView";
import MapView from "@/components/MapView";
import ViewToggle from "@/components/ViewToggle";
import { mockMatchaPlaces } from "@/data/mockMatcha";
import { useState } from "react";

function readTastePreferences(): { priceRange?: string; price?: string; atmosphere?: string[] } {
  try {
    return JSON.parse(localStorage.getItem("mm_prefs") ?? "null") ?? {};
  } catch {
    return {};
  }
}

export default function Index() {
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<"list" | "map">("list");
  const query = params.get("q") ?? "";
  const preference = readTastePreferences();
  const budget = preference.priceRange ?? preference.price;
  const preferredPrices = ["low", "medium", "high", "luxury"];
  const atmosphere = (preference.atmosphere ?? []).flatMap((label) => label.toLowerCase().split(" & "));
  const places = mockMatchaPlaces.filter((place) =>
    `${place.name} ${place.tags.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase())
  ).map((place) => {
    const fitsBudget = budget === preferredPrices[place.priceRange.length - 1];
    const fitsAtmosphere = atmosphere.some((word) => place.tags.some((tag) => tag.includes(word)));
    return { ...place, matchScore: Math.min(100, place.matchScore + (fitsBudget ? 10 : 0) + (fitsAtmosphere ? 10 : 0)) };
  });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
        <h1 className="font-cute text-5xl font-semibold">Discover Sydney</h1>
        <p className="mt-2 text-muted-foreground">Browse Sydney cafés and sample listings, compare match scores and save your favorites.</p>
        <div className="my-6 flex flex-wrap items-center gap-3">
          <label className="flex w-full max-w-sm items-center gap-2 rounded-full border bg-card px-4 py-3">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search cafés"
              placeholder="Search cafés or tags"
              value={query}
              onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })}
              className="min-w-0 flex-1 bg-transparent"
            />
          </label>
          <ViewToggle currentView={view} onViewChange={setView} />
          <Link to="/preferences" className="text-sm font-semibold underline">Taste preferences</Link>
        </div>
        {places.length === 0 ? <p>No cafés match “{query}”.</p> : view === "list" ? <ListView places={places} /> : <MapView places={places} />}
      </main>
    </div>
  );
}
