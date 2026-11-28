"use client";

import L from "leaflet";
import Supercluster from "supercluster";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { PointFeature } from "supercluster";
import type { RestaurantRecord } from "@/lib/types/restaurant";

const HYDERABAD: [number, number] = [17.4065, 78.4772];
type RestaurantPoint = { restaurantId: string };
type RiskBand = "low" | "moderate" | "elevated" | "high" | "unknown";

function displayableCertifications(restaurant: RestaurantRecord) {
  const now = Date.now();
  return restaurant.certifications.filter((certification) => {
    if (certification.demonstrationOnly) return true;
    if (!certification.verified) return false;
    if (!certification.validUntil) return true;
    const expiresAt = /^\d{4}-\d{2}-\d{2}$/.test(certification.validUntil)
      ? Date.parse(`${certification.validUntil}T23:59:59.999Z`)
      : Date.parse(certification.validUntil);
    return Number.isFinite(expiresAt) && expiresAt >= now;
  });
}

function certificationLabel(certification: RestaurantRecord["certifications"][number]) {
  return certification.demonstrationOnly ? `Sample ${certification.name}` : certification.name;
}

function distanceFrom(position: [number, number], restaurant: RestaurantRecord) {
  if (restaurant.latitude === null || restaurant.longitude === null) return Number.POSITIVE_INFINITY;
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const [latitude, longitude] = position;
  const deltaLatitude = radians(restaurant.latitude - latitude);
  const deltaLongitude = radians(restaurant.longitude - longitude);
  const value = Math.sin(deltaLatitude / 2) ** 2
    + Math.cos(radians(latitude)) * Math.cos(radians(restaurant.latitude)) * Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function riskBand(score: number | null): RiskBand {
  if (score === null) return "unknown";
  if (score <= 25) return "low";
  if (score <= 50) return "moderate";
  if (score <= 75) return "elevated";
  return "high";
}

function restaurantIcon(restaurant: RestaurantRecord, selected: boolean) {
  const classes = ["restaurant-map-marker", `risk-${riskBand(restaurant.riskScore)}`, selected ? "is-selected" : ""].filter(Boolean).join(" ");
  return L.divIcon({
    className: "restaurant-div-icon",
    html: `<span class="${classes}"><span class="marker-restaurant-glyph" aria-hidden="true">⌂</span></span>`,
    iconSize: [46, 54],
    iconAnchor: [23, 50]
  });
}

function clusterIcon(count: number) {
  return L.divIcon({
    className: "restaurant-cluster-icon",
    html: `<span>${count}</span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22]
  });
}

function MoveToRestaurant({ restaurant }: { restaurant: RestaurantRecord | null }) {
  const map = useMap();
  useEffect(() => {
    if (restaurant?.latitude !== null && restaurant?.latitude !== undefined && restaurant.longitude !== null) {
      map.flyTo([restaurant.latitude, restaurant.longitude], Math.max(map.getZoom(), 15), { duration: 0.75 });
    }
  }, [map, restaurant]);
  return null;
}

function MoveToUserLocation({
  position,
  selected
}: {
  position: [number, number] | null;
  selected: RestaurantRecord | null;
}) {
  const map = useMap();
  const hasCentered = useRef(false);
  useEffect(() => {
    if (position && !hasCentered.current) {
      hasCentered.current = true;
      if (!selected) map.flyTo(position, Math.max(map.getZoom(), 14), { duration: 0.8 });
    }
  }, [map, position, selected]);
  return null;
}

function MapControls({
  onReset,
  onLocationRequest,
  onLocationFound,
  onLocationUnavailable
}: {
  onReset: () => void;
  onLocationRequest: () => void;
  onLocationFound: (position: [number, number]) => void;
  onLocationUnavailable: () => void;
}) {
  const map = useMap();
  const locateUser = () => {
    if (!navigator.geolocation) {
      onLocationUnavailable();
      return;
    }
    onLocationRequest();
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates: [number, number] = [position.coords.latitude, position.coords.longitude];
        onLocationFound(coordinates);
        map.flyTo(coordinates, 14, { duration: 0.65 });
      },
      onLocationUnavailable,
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 }
    );
  };
  return <div className="map-controls" aria-label="Map controls">
    <button aria-label="Zoom in" title="Zoom in" onClick={() => map.zoomIn()}>+</button>
    <button aria-label="Zoom out" title="Zoom out" onClick={() => map.zoomOut()}>−</button>
    <span />
    <button aria-label="Locate me" title="Locate me" onClick={locateUser}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 4.5 21.5 12 17l7.5 4.5L12 2.5Z" /></svg>
    </button>
    <button aria-label="Reset map to Hyderabad" title="Reset map to Hyderabad" onClick={() => { map.flyTo(HYDERABAD, 12, { duration: 0.65 }); onReset(); }}>↺</button>
  </div>;
}

function ClusteredMarkers({
  restaurants,
  selectedId,
  onSelect
}: {
  restaurants: RestaurantRecord[];
  selectedId: string | null;
  onSelect: (restaurant: RestaurantRecord) => void;
}) {
  const map = useMap();
  const points = useMemo<PointFeature<RestaurantPoint>[]>(() => restaurants
    .filter((item) => item.latitude !== null && item.longitude !== null)
    .map((item) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [item.longitude as number, item.latitude as number] },
      properties: { restaurantId: item.id }
    })), [restaurants]);
  const clusters = useMemo(() => new Supercluster<RestaurantPoint>({ radius: 68, maxZoom: 18 }).load(points), [points]);
  const [viewport, setViewport] = useState(() => {
    const bounds = map.getBounds();
    return {
      bounds: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()] as [number, number, number, number],
      zoom: Math.floor(map.getZoom())
    };
  });
  const updateViewport = useCallback(() => {
    const bounds = map.getBounds();
    setViewport({
      bounds: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
      zoom: Math.floor(map.getZoom())
    });
  }, [map]);
  useMapEvents({ moveend: updateViewport, zoomend: updateViewport });

  const restaurantById = useMemo(() => new Map(restaurants.map((item) => [item.id, item])), [restaurants]);
  const visibleFeatures = clusters.getClusters(viewport.bounds, viewport.zoom);
  return <>
    {visibleFeatures.map((feature) => {
      const [longitude, latitude] = feature.geometry.coordinates;
      if ("cluster" in feature.properties) {
        const clusterId = feature.properties.cluster_id;
        const count = feature.properties.point_count;
        return <Marker
          key={`cluster-${clusterId}`}
          position={[latitude, longitude]}
          icon={clusterIcon(count)}
          title={`${count} restaurants; zoom in to explore`}
          eventHandlers={{
            click: () => {
              const expansionZoom = clusters.getClusterExpansionZoom(clusterId);
              map.flyTo([latitude, longitude], expansionZoom, { duration: 0.65 });
            }
          }}
        />;
      }

      const restaurant = restaurantById.get(feature.properties.restaurantId);
      if (!restaurant) return null;
      return <Marker
        key={restaurant.id}
        position={[latitude, longitude]}
        icon={restaurantIcon(restaurant, restaurant.id === selectedId)}
        title={`${restaurant.name}, risk score ${restaurant.riskScore ?? "not available"}`}
        eventHandlers={{ click: () => onSelect(restaurant) }}
      />;
    })}
  </>;
}

function MapSurface({
  restaurants,
  selected,
  selectedId,
  userPosition,
  tileRetry,
  tileLoading,
  setTileLoading,
  setTileError,
  onSelect,
  onReset,
  onLocationRequest,
  onLocationFound,
  onLocationUnavailable
}: {
  restaurants: RestaurantRecord[];
  selected: RestaurantRecord | null;
  selectedId: string | null;
  userPosition: [number, number] | null;
  tileRetry: number;
  tileLoading: boolean;
  setTileLoading: (loading: boolean) => void;
  setTileError: (failed: boolean) => void;
  onSelect: (restaurant: RestaurantRecord) => void;
  onReset: () => void;
  onLocationRequest: () => void;
  onLocationFound: (position: [number, number]) => void;
  onLocationUnavailable: () => void;
}) {
  return <div className="leaflet-map-frame">
    <MapContainer center={HYDERABAD} zoom={12} scrollWheelZoom zoomControl={false} className="leaflet-map">
      <TileLayer
        key={tileRetry}
        attribution='Tiles &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, and the GIS user community'
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        eventHandlers={{
          loading: () => { setTileLoading(true); setTileError(false); },
          load: () => { setTileLoading(false); setTileError(false); },
          tileerror: () => { setTileLoading(false); setTileError(true); }
        }}
      />
      <ClusteredMarkers restaurants={restaurants} selectedId={selectedId} onSelect={onSelect} />
      {userPosition && <CircleMarker center={userPosition} radius={7} pathOptions={{ className: "user-location-dot", color: "#fff", weight: 3, fillColor: "#3b82f6", fillOpacity: 1 }} />}
      <MoveToRestaurant restaurant={selected} />
      <MoveToUserLocation position={userPosition} selected={selected} />
      <MapControls
        onReset={onReset}
        onLocationRequest={onLocationRequest}
        onLocationFound={onLocationFound}
        onLocationUnavailable={onLocationUnavailable}
      />
    </MapContainer>
    {tileLoading && <div className="tile-loading"><span className="loading-spinner" /> Loading map tiles</div>}
  </div>;
}

export default function RestaurantLeafletMap({
  restaurants,
  dataSource,
  onOpenProfile
}: {
  restaurants: RestaurantRecord[];
  dataSource: "illustrative" | "api";
  onOpenProfile: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<RestaurantRecord | null>(null);
  const [locationState, setLocationState] = useState<"checking" | "located" | "fallback">("checking");
  const [userPosition, setUserPosition] = useState<[number, number] | null>(null);
  const [tileLoading, setTileLoading] = useState(true);
  const [tileError, setTileError] = useState(false);
  const [tileRetry, setTileRetry] = useState(0);
  const mappable = useMemo(() => restaurants.filter((item) => item.latitude !== null && item.longitude !== null), [restaurants]);
  const nearbyRestaurants = useMemo(() => {
    const matching = restaurants.filter((item) => !query.trim()
      || `${item.name} ${item.area} ${item.cuisine}`.toLowerCase().includes(query.trim().toLowerCase()));
    return userPosition
      ? matching.sort((left, right) => distanceFrom(userPosition, left) - distanceFrom(userPosition, right))
      : matching;
  }, [restaurants, query, userPosition]);
  const suggestions = useMemo(() => query.trim()
    ? selected
      ? []
      : restaurants.filter((item) => `${item.name} ${item.area} ${item.cuisine}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 5)
    : [], [query, restaurants, selected]);

  useEffect(() => {
    if (!navigator.geolocation) {
      const timeout = window.setTimeout(() => setLocationState("fallback"), 0);
      return () => window.clearTimeout(timeout);
    }
    let active = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!active) return;
        setUserPosition([position.coords.latitude, position.coords.longitude]);
        setLocationState("located");
      },
      () => {
        if (active) setLocationState("fallback");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
    return () => { active = false; };
  }, []);

  const chooseRestaurant = (restaurant: RestaurantRecord) => {
    setSelected(restaurant);
    setQuery(restaurant.name);
  };
  const resetMap = () => {
    setSelected(null);
    setQuery("");
  };
  const selectedCertifications = selected ? displayableCertifications(selected) : [];

  return <section className="map-dashboard" aria-label="Hyderabad restaurant hygiene map">
    <div className="map-view-panel">
      <MapSurface
        restaurants={mappable}
        selected={selected}
        selectedId={selected?.id ?? null}
        userPosition={userPosition}
        tileRetry={tileRetry}
        tileLoading={tileLoading}
        setTileLoading={setTileLoading}
        setTileError={setTileError}
        onSelect={chooseRestaurant}
        onReset={resetMap}
        onLocationRequest={() => setLocationState("checking")}
        onLocationFound={(position) => {
          setUserPosition(position);
          setLocationState("located");
        }}
        onLocationUnavailable={() => setLocationState("fallback")}
      />
      <div className="map-search-wrap">
      <form className="map-search" onSubmit={(event) => {
        event.preventDefault();
        if (suggestions[0]) chooseRestaurant(suggestions[0]);
      }}>
        <span className="map-search-glyph" aria-hidden="true">⌕</span>
        <input
          aria-label="Search restaurant name or area"
          placeholder="Search restaurants or areas"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setSelected(null); }}
          onFocus={() => undefined}
        />
        {query && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => { setQuery(""); setSelected(null); }}>×</button>}
        <button className="map-search-submit" aria-label="Search" type="submit">Search</button>
      </form>
      {suggestions.length > 0 && <div className="map-suggestions" role="listbox" aria-label="Restaurant suggestions">
        {suggestions.map((restaurant) => <button
          key={restaurant.id}
          role="option"
          aria-selected={selected?.id === restaurant.id}
          onClick={() => chooseRestaurant(restaurant)}
        >
          <span className={`suggestion-score risk-${riskBand(restaurant.riskScore)}`}>{restaurant.riskScore ?? "—"}</span>
          <span><strong>{restaurant.name}</strong><small>{restaurant.area} · {restaurant.cuisine}</small></span>
          <span className="suggestion-rating">{restaurant.reviewCount ? `★ ${restaurant.rating.toFixed(1)}` : "No ratings"}</span>
        </button>)}
      </div>}
      </div>
      <div className="map-top-status">
        <span className={`data-mode ${dataSource}`}>{dataSource === "api" ? "Live restaurant data" : "Sample restaurant data"}</span>
        <span className="location-status">{locationState === "checking" ? "Detecting your location…" : locationState === "located" ? "Near your location" : "Showing Hyderabad · location unavailable"}</span>
      </div>
      {tileError && <div className="tile-error" role="status">Map tiles could not load. Check your connection or retry.<button onClick={() => { setTileLoading(true); setTileError(false); setTileRetry((value) => value + 1); }}>Retry</button></div>}
      {mappable.length === 0 && <div className="map-no-markers" role="status"><strong>No locations with coordinates</strong><span>Search still includes records without map locations.</span></div>}
      {selected && <article className="map-selected-card" aria-label={`Selected restaurant: ${selected.name}`}>
        <button className="selected-card-close" aria-label="Close restaurant preview" onClick={() => { setSelected(null); setQuery(""); }}>×</button>
        <div className="selected-card-kicker">RESTAURANT PREVIEW</div>
        <div className="selected-card-main">
          <div><h2>{selected.name}</h2><p>{selected.area}, Hyderabad</p></div>
        </div>
        <div className="selected-card-meta">
          <span>{selected.reviewCount ? `★ ${selected.rating.toFixed(1)}` : "No ratings"}</span>
          <span>{selected.grade ? `Grade ${selected.grade}` : "Grade not listed"}</span>
          {selectedCertifications.length > 0
            ? selectedCertifications.map((certification, index) => <span className={`certificate-badge${certification.demonstrationOnly ? " sample" : ""}`} key={`${certification.name}-${index}`}>{certificationLabel(certification)}</span>)
            : <span>No verified certificate listed</span>}
        </div>
        <button className="selected-card-action" onClick={() => onOpenProfile(selected.id)}>View restaurant details <span>→</span></button>
      </article>}
      <div className="map-legend"><span>Visual risk indicator</span><i className="legend-low" />0–25<i className="legend-moderate" />26–50<i className="legend-elevated" />51–75<i className="legend-high" />76–100</div>
    </div>
    <aside className="nearby-restaurants-panel" aria-label="Nearby restaurants">
      <div className="nearby-panel-heading"><div><p>HYDERABAD</p><h2>Nearby restaurants</h2></div><span>{nearbyRestaurants.length}</span></div>
      <div className="nearby-restaurant-list">
        {nearbyRestaurants.length > 0 ? nearbyRestaurants.map((restaurant) => {
          const certifications = displayableCertifications(restaurant);
          return <button className={`nearby-restaurant-row${selected?.id === restaurant.id ? " selected" : ""}`} key={restaurant.id} onClick={() => chooseRestaurant(restaurant)}>
            <strong>{restaurant.name}</strong>
            <span className="nearby-restaurant-rating">{restaurant.reviewCount ? `★ ${restaurant.rating.toFixed(1)}` : "No ratings"}</span>
            <span className="nearby-restaurant-certifications">{certifications.length
              ? certifications.map((certification, index) => <span className={`certificate-badge${certification.demonstrationOnly ? " sample" : ""}`} key={`${certification.name}-${index}`}>{certificationLabel(certification)}</span>)
              : "No verified certificate listed"}</span>
            <span className="nearby-restaurant-area">{restaurant.area}</span>
          </button>;
        }) : <p className="nearby-empty">No restaurants match this search.</p>}
      </div>
    </aside>
    <span className="visually-hidden" aria-live="polite">{mappable.length} restaurant locations loaded.</span>
  </section>;
}
