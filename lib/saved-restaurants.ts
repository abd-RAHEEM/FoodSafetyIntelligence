import { useSyncExternalStore } from "react";

const STORAGE_KEY = "foodtrust:saved-restaurant-ids";
const CHANGE_EVENT = "foodtrust:saved-restaurant-ids:change";
const ERROR_PREFIX = "__foodtrust_storage_error__:";

export function subscribeToSavedRestaurants(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function getSavedRestaurantsSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Saved places are unavailable in this browser.";
    return `${ERROR_PREFIX}${message}`;
  }
}

export function getServerSavedRestaurantsSnapshot() {
  return "";
}

export function parseSavedRestaurantsSnapshot(snapshot: string) {
  if (snapshot.startsWith(ERROR_PREFIX)) {
    return { ids: [], error: snapshot.slice(ERROR_PREFIX.length) };
  }
  return { ids: snapshot.split(",").filter(Boolean), error: "" };
}

export function useSavedRestaurantSnapshot() {
  return useSyncExternalStore(
    subscribeToSavedRestaurants,
    getSavedRestaurantsSnapshot,
    getServerSavedRestaurantsSnapshot
  );
}

export function getSavedRestaurantIds() {
  return (window.localStorage.getItem(STORAGE_KEY) ?? "").split(",").filter(Boolean);
}

export function setSavedRestaurantIds(ids: string[]) {
  window.localStorage.setItem(STORAGE_KEY, ids.join(","));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function toggleSavedRestaurant(id: string) {
  const savedIds = getSavedRestaurantIds();
  const isSaved = savedIds.includes(id);
  setSavedRestaurantIds(isSaved ? savedIds.filter((savedId) => savedId !== id) : [...savedIds, id]);
  return !isSaved;
}
