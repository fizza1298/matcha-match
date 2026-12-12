import { useEffect, useRef, useState } from "react";
import { divIcon, featureGroup, map, marker, tileLayer, type Map as LeafletMap, type Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { mockMatchaPlaces, type MatchaPlace } from "@/data/mockMatcha";
import PlaceCard from "./PlaceCard";
import "./MapView.css";

const cafePin = divIcon({
  className: "cafe-map-pin",
  html: '<span aria-hidden="true"></span>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

export default function MapView({ places = mockMatchaPlaces }: { places?: MatchaPlace[] }) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap>();
  const pins = useRef(new Map<string, Marker>());
  const [selectedId, setSelectedId] = useState<string>();
  const [tilesUnavailable, setTilesUnavailable] = useState(false);
  const selected = places.find((place) => place.id === selectedId) ?? places[0];

  useEffect(() => {
    const element = container.current;
    if (!element) return;

    const streetMap = map(element, { scrollWheelZoom: false, minZoom: 3, maxZoom: 19 });
    mapRef.current = streetMap;
    const streets = tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      referrerPolicy: "strict-origin-when-cross-origin",
    });
    let loadedTile = false;
    streets.on("loading", () => { loadedTile = false; });
    streets.on("tileload", () => { loadedTile = true; });
    streets.on("load", () => setTilesUnavailable(!loadedTile));
    streets.addTo(streetMap);

    const observer = new ResizeObserver(() => streetMap.invalidateSize({ pan: false }));
    observer.observe(element);
    return () => {
      observer.disconnect();
      streetMap.remove();
      mapRef.current = undefined;
    };
  }, []);

  useEffect(() => {
    const streetMap = mapRef.current;
    if (!streetMap) return;

    const group = featureGroup();
    const markers = new Map<string, Marker>();
    for (const place of places) {
      const pin = marker([place.lat, place.lng], { icon: cafePin, title: place.name })
        .on("click", () => setSelectedId(place.id))
        .addTo(group);
      markers.set(place.id, pin);
    }
    pins.current = markers;
    const bounds = group.getBounds();
    if (bounds.isValid()) {
      streetMap.fitBounds(bounds, { padding: [32, 32], maxZoom: 16, animate: false });
    } else {
      streetMap.setView([-33.8688, 151.2093], 13);
    }
    group.addTo(streetMap);
    for (const place of places) {
      markers.get(place.id)?.getElement()?.setAttribute("aria-label", place.name);
    }
    return () => { group.remove(); };
  }, [places]);

  useEffect(() => {
    for (const [id, pin] of pins.current) {
      const active = selected?.id === id;
      pin.getElement()?.setAttribute("aria-pressed", String(active));
      pin.setZIndexOffset(active ? 1000 : 0);
    }
  }, [places, selected?.id]);

  return (
    <section aria-label="Sydney café map" className="mt-4 grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div ref={container} aria-label="Interactive Sydney street map" role="region"
          className="relative isolate z-0 h-[25rem] overflow-hidden rounded-3xl border border-[#bdcfb6] bg-[#e3eddb] sm:h-[30rem]" />
        {tilesUnavailable && (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            Street tiles are temporarily unavailable. You can still select a café.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <label className="flex flex-wrap items-center gap-3 font-medium">
            Select a café
            <select value={selected?.id ?? ""} onChange={(event) => {
              setSelectedId(event.target.value);
              const pin = pins.current.get(event.target.value);
              if (pin) mapRef.current?.panTo(pin.getLatLng());
            }} className="rounded-lg border bg-card px-3 py-2">
              {places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
            </select>
          </label>
          <a className="text-sm text-muted-foreground underline" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Report a map issue</a>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">The map includes real Sydney cafés and sample listings.</p>
      </div>
      {selected && <PlaceCard key={selected.id} place={selected} />}
    </section>
  );
}
