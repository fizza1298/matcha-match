import { useState } from "react";
import { MapPin } from "lucide-react";
import { mockMatchaPlaces, type MatchaPlace } from "@/data/mockMatcha";
import PlaceCard from "./PlaceCard";

export default function MapView({ places = mockMatchaPlaces }: { places?: MatchaPlace[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  const selected = places.find((place) => place.id === selectedId) ?? places[0];

  return (
    <section aria-label="Sydney café map" className="mt-4 grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
      <div>
        <div className="relative h-[25rem] rounded-3xl border border-[#bdcfb6] bg-[#e3eddb] sm:h-[30rem]"
          style={{ backgroundImage: "linear-gradient(#fff9 1px, transparent 1px), linear-gradient(90deg, #fff9 1px, transparent 1px)", backgroundSize: "40px 40px" }}>
          <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-sm font-medium">Sydney · schematic map</span>
          {places.map((place) => (
            <button key={place.id} type="button" aria-label={place.name} aria-pressed={selected?.id === place.id}
              title={place.name} onClick={() => setSelectedId(place.id)}
              style={{ left: `${12 + (place.lng - 151.18) * 1350}%`, top: `${18 + (-33.856 - place.lat) * 2170}%` }}
              className="absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#53765a] bg-white text-[#284b34] shadow hover:z-10 focus:z-10 aria-pressed:z-10 aria-pressed:bg-[#284b34] aria-pressed:text-white"
            >
              <MapPin size={18} />
            </button>
          ))}
        </div>
        <label className="mt-4 flex flex-wrap items-center gap-3 font-medium">
          Select a café
          <select value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)} className="rounded-lg border bg-card px-3 py-2">
            {places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
          </select>
        </label>
      </div>
      {selected && <PlaceCard key={selected.id} place={selected} />}
    </section>
  );
}
