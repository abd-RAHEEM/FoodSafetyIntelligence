"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { RestaurantMapResponse } from "@/lib/types/restaurant";

const LeafletMap = dynamic(() => import("@/components/restaurant-leaflet-map"), {
  ssr: false,
  loading: () => <div className="map-loading"><span className="loading-spinner" /> Loading OpenStreetMap…</div>
});

export default function RestaurantMap({ onOpenProfile }: { onOpenProfile: (id: string) => void }) {
  const [data, setData] = useState<RestaurantMapResponse | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/restaurants/map", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          const payload = await response.json() as { error?: string };
          throw new Error(payload.error ?? "Restaurant information could not be loaded.");
        }
        return response.json() as Promise<RestaurantMapResponse>;
      })
      .then(setData)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Restaurant information could not be loaded.");
        }
      });
    return () => controller.abort();
  }, [retry]);

  if (error) {
    return <section className="map-state-card" role="alert">
      <span className="map-state-icon">!</span>
      <h2>Restaurant information is unavailable</h2>
      <p>{error}</p>
      <button className="map-primary-button" onClick={() => { setError(""); setData(null); setRetry((value) => value + 1); }}>Try again</button>
    </section>;
  }

  if (!data) {
    return <div className="map-loading"><span className="loading-spinner" /> Loading restaurant information…</div>;
  }

  return <LeafletMap
    restaurants={data.restaurants}
    dataSource={data.dataSource}
    onOpenProfile={onOpenProfile}
  />;
}
