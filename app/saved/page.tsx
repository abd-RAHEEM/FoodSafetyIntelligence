"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { RestaurantMapResponse, RestaurantRecord } from "@/lib/types/restaurant";
import { parseSavedRestaurantsSnapshot, setSavedRestaurantIds, useSavedRestaurantSnapshot } from "@/lib/saved-restaurants";

export default function SavedRestaurantsPage() {
  const snapshot = useSavedRestaurantSnapshot();
  const savedState = parseSavedRestaurantsSnapshot(snapshot);
  const [loadResult, setLoadResult] = useState<{ snapshot: string; restaurants: RestaurantRecord[]; error: string } | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const savedIds = parseSavedRestaurantsSnapshot(snapshot).ids;
    if (savedIds.length === 0 || parseSavedRestaurantsSnapshot(snapshot).error) return () => controller.abort();

    fetch("/api/restaurants/map", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Saved restaurant information could not be loaded.");
        return response.json() as Promise<RestaurantMapResponse>;
      })
      .then((data) => {
        setLoadResult({ snapshot, restaurants: data.restaurants.filter((restaurant) => savedIds.includes(restaurant.id)), error: "" });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setLoadResult({
            snapshot,
            restaurants: [],
            error: cause instanceof Error ? cause.message : "Saved restaurant information could not be loaded."
          });
        }
      });
    return () => controller.abort();
  }, [snapshot]);

  const currentResult = loadResult?.snapshot === snapshot ? loadResult : null;
  const restaurants = currentResult?.restaurants ?? [];
  const error = savedState.error || currentResult?.error || actionError;
  const loading = !savedState.error && savedState.ids.length > 0 && !currentResult;

  const removeSaved = (id: string) => {
    try {
      const savedIds = savedState.ids.filter((savedId) => savedId !== id);
      setSavedRestaurantIds(savedIds);
      setActionError("");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "This restaurant could not be removed from saved places.");
    }
  };

  return <main className="restaurant-profile-page saved-page">
    <header className="profile-app-header">
      <Link className="map-brand" href="/" aria-label="Food Safety Intelligence home"><span className="map-brand-mark">F</span><span>Food Safety Intelligence</span></Link>
      <Link href="/" className="profile-back-link">← Map</Link>
    </header>
    <section className="saved-content">
      <div className="profile-breadcrumb"><Link href="/">Hyderabad map</Link><span>/</span><span>Saved places</span></div>
      <p className="profile-overline">YOUR COLLECTION</p>
      <h1>Saved places</h1>
      <p className="workspace-subtitle">Saved in this browser only.</p>
      {error && <p className="save-error" role="alert">{error}</p>}
      {loading ? <div className="saved-empty" role="status"><span className="loading-spinner" /> Loading saved places…</div>
        : restaurants.length ? <div className="saved-restaurant-list">{restaurants.map((restaurant) => <article className="saved-restaurant-row" key={restaurant.id}>
          <div className="owner-choice-monogram">{restaurant.name.charAt(0)}</div>
          <div><strong>{restaurant.name}</strong><span>{restaurant.area} · {restaurant.cuisine}</span><small>{restaurant.reviewCount ? `★ ${restaurant.rating.toFixed(1)}` : "No ratings"} · {restaurant.riskScore === null ? "No risk indicator" : `Visual risk indicator ${restaurant.riskScore}/100`}</small></div>
          <Link className="owner-action subtle" href={`/restaurant/${encodeURIComponent(restaurant.id)}`}>Details</Link>
          <button className="saved-remove-button" onClick={() => removeSaved(restaurant.id)} aria-label={`Remove ${restaurant.name} from saved places`}>×</button>
        </article>)}</div>
          : <div className="saved-empty"><span aria-hidden="true">☆</span><strong>No saved restaurants yet</strong><p>Save a restaurant from its details page to keep it here.</p><Link className="owner-action" href="/">Explore the map</Link></div>}
    </section>
  </main>;
}
