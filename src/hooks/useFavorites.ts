import { useSyncExternalStore } from "react";
import { mockFavorites, type FavoritesData } from "@/data/favorites";

const favoritesKey = "mm_favorites";
const heartsKey = "mm_user_hearts";
const changeEvent = "matcha-favorites";

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

function getSnapshot() {
  return JSON.stringify([localStorage.getItem(favoritesKey), localStorage.getItem(heartsKey)]);
}

function toggleHeart(placeId: string, placeName: string) {
  const favorites = { ...read<FavoritesData>(favoritesKey, mockFavorites) };
  const hearts = new Set(read<string[]>(heartsKey, []));
  const wasSaved = hearts.delete(placeId);
  if (!wasSaved) hearts.add(placeId);
  const count = (favorites[placeId]?.heartsCount ?? 0) + (wasSaved ? -1 : 1);
  if (count <= 0) delete favorites[placeId];
  else favorites[placeId] = { placeId, placeName, heartsCount: count, lastHearted: new Date() };
  localStorage.setItem(favoritesKey, JSON.stringify(favorites));
  localStorage.setItem(heartsKey, JSON.stringify([...hearts]));
  window.dispatchEvent(new Event(changeEvent));
}

export function useFavorites() {
  useSyncExternalStore(subscribe, getSnapshot);
  const favorites = read<FavoritesData>(favoritesKey, mockFavorites);
  const hearts = new Set(read<string[]>(heartsKey, []));
  return {
    toggleHeart,
    isHearted: (id: string) => hearts.has(id),
    getHeartCount: (id: string) => favorites[id]?.heartsCount ?? 0,
  };
}
