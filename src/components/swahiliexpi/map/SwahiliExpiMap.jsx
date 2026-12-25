"use client";
import { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  useMapEvents,
  useMap,
  Polyline,
  CircleMarker,
  Tooltip,
} from "react-leaflet";
import MapMarkers from "./MapMarkers";
import CurrentLocationMarker from "./CurrentLocationMarker";
import MapControls from "./MapControls";
import MapTileSwitcher from "./MapTileSwitcher";
const DAR_ES_SALAAM = [-6.7924, 39.2083];
const TILE_LAYERS = {
  street: {
    name: "street",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
  },
  satellite: {
    name: "satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri",
  },
};
export default function SwahiliExpiMap({
  locations,
  activeCategory = "explore",
  search = "",
  center = DAR_ES_SALAAM,
  onViewportChange,
  currentLocation = null,
  categoryDrawerOpen,
  navigationDrawerOpen,
  onPlaceSelect,
  hoveredPlace,
  route,
  onClearRoute,
  routeLoading,
  onRequestDirections,
}) {
  const [activeTile, setActiveTile] = useState("street");
  const currentLayer = TILE_LAYERS[activeTile];
  const saveViewRef = useRef(null);
  const [routeError, setRouteError] = useState("");
  return (
    <div className="sw-map-container">
      <MapContainer
        center={center || DAR_ES_SALAAM}
        zoom={12}
        minZoom={8}
        maxZoom={19}
        zoomControl={false}
        scrollWheelZoom
        dragging
        doubleClickZoom
        touchZoom
        className="sw-map"
      >
        <MapResizeHandler />
        <MapViewMemory
          categoryDrawerOpen={categoryDrawerOpen}
          navigationDrawerOpen={navigationDrawerOpen}
          saveViewRef={saveViewRef}
          route={route}
        />
        <MapViewportListener onViewportChange={onViewportChange} />
        <HoveredPlaceController hoveredPlace={route ? null : hoveredPlace} />
        <TileLayer
          key={activeTile}
          url={currentLayer.url}
          attribution={currentLayer.attribution}
        />
        <MapCenterController center={route ? null : center} />
        <CurrentLocationMarker location={currentLocation} />
        <MapMarkers
          locations={locations}
          activeCategory={activeCategory}
          search={search}
          onPlaceSelect={onPlaceSelect}
          hoveredPlace={hoveredPlace}
        />
        {route && <RouteLayer route={route} />}
        <MapControls
          currentLocation={currentLocation}
          fallbackLocation={DAR_ES_SALAAM}
        />
        <MapTileSwitcher
          activeTile={activeTile}
          onTileChange={setActiveTile}
          streetUrl="https://tile.openstreetmap.org/13/6220/4500.png"
          satelliteUrl="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/13/6220/4500"
        />
      </MapContainer>
      {route && (
        <section className="sw-route-summary" aria-label="Route summary">
          <div className="sw-route-heading">
            <strong>{route.title || "Event directions"}</strong>
            <button
              type="button"
              onClick={() => {
                setRouteError("");
                onClearRoute();
              }}
              aria-label="Clear route"
            >
              <i className="bi bi-x-lg" />
            </button>
          </div>
          <div className="sw-directions-modes">
            {[
              ["auto", "Car", "bi-car-front"],
              ["pedestrian", "Walk", "bi-person-walking"],
              ["bicycle", "Bicycle", "bi-bicycle"],
            ].map(([mode, label, icon]) => (
              <button
                key={mode}
                type="button"
                disabled={routeLoading}
                aria-pressed={route.mode === mode}
                className={`sw-directions-mode ${route.mode === mode ? "active" : ""}`}
                onClick={async () => {
                  setRouteError("");
                  try {
                    await onRequestDirections({
                      destination: route.destination,
                      title: route.title,
                      mode,
                    });
                  } catch (error) {
                    setRouteError(error.message);
                  }
                }}
              >
                <i className={`bi ${icon}`} />
                {label}
              </button>
            ))}
          </div>
          <div className="sw-route-metrics" aria-live="polite">
            {routeLoading ? (
              "Calculating route…"
            ) : (
              <>
                <strong>{Math.ceil(route.duration / 60)} min</strong>
                <span>{Number(route.distance).toFixed(1)} km</span>
              </>
            )}
          </div>
          {routeError && <small role="alert">{routeError}</small>}
        </section>
      )}
    </div>
  );
}
function RouteLayer({ route }) {
  const map = useMap();
  useEffect(() => {
    map.stop();
    map.invalidateSize();
    map.fitBounds([...route.positions, route.origin, route.destination], {
      padding: [45, 45],
      maxZoom: 17,
    });
  }, [map, route]);
  return (
    <>
      <Polyline
        positions={route.positions}
        pathOptions={{ color: "#ffffff", weight: 10, opacity: 0.95 }}
        interactive={false}
      />
      <Polyline
        positions={route.positions}
        pathOptions={{ color: "#0077b6", weight: 6, opacity: 1 }}
        interactive={false}
      />
      <CircleMarker
        center={route.origin}
        radius={7}
        pathOptions={{
          color: "white",
          weight: 3,
          fillColor: "#0077b6",
          fillOpacity: 1,
        }}
      >
        <Tooltip>Your location</Tooltip>
      </CircleMarker>
      <CircleMarker
        center={route.destination}
        radius={9}
        pathOptions={{
          color: "white",
          weight: 3,
          fillColor: "#ff7a00",
          fillOpacity: 1,
        }}
      >
        <Tooltip>{route.title || "Event location"}</Tooltip>
      </CircleMarker>
    </>
  );
}
function MapResizeHandler() {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 100);
    const resize = () => map.invalidateSize();
    window.addEventListener("resize", resize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", resize);
    };
  }, [map]);
  return null;
}
function MapCenterController({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, 13, { duration: 1 });
  }, [center, map]);
  return null;
}
function HoveredPlaceController({ hoveredPlace }) {
  const map = useMap();
  useEffect(() => {
    if (hoveredPlace)
      map.flyTo(
        [hoveredPlace.latitude, hoveredPlace.longitude],
        Math.max(map.getZoom(), 14),
        { animate: true, duration: 0.5 },
      );
  }, [hoveredPlace, map]);
  return null;
}
function MapViewMemory({
  categoryDrawerOpen,
  navigationDrawerOpen,
  saveViewRef,
  route,
}) {
  const map = useMap();
  useEffect(() => {
    if (route) {
      saveViewRef.current = null;
      return;
    }
    if (categoryDrawerOpen || navigationDrawerOpen) {
      const center = map.getCenter();
      saveViewRef.current = {
        center: [center.lat, center.lng],
        zoom: map.getZoom(),
      };
      return;
    }
    if (!saveViewRef.current) return;
    const { center, zoom } = saveViewRef.current;
    map.flyTo(center, zoom, { animate: true, duration: 0.5 });
    saveViewRef.current = null;
  }, [categoryDrawerOpen, navigationDrawerOpen, map, saveViewRef, route]);
  return null;
}
function MapViewportListener({ onViewportChange }) {
  const lastViewportRef = useRef(null);
  useMapEvents({
    moveend(event) {
      const map = event.target;
      const center = map.getCenter();
      const bounds = map.getBounds();
      const bbox = [
        bounds.getWest(),
        bounds.getSouth(),
        bounds.getEast(),
        bounds.getNorth(),
      ].join(",");
      const zoom = map.getZoom();
      const previous = lastViewportRef.current;
      if (
        previous &&
        map.distance([previous.lat, previous.lng], [center.lat, center.lng]) <
          500 &&
        previous.zoom === zoom
      )
        return;
      lastViewportRef.current = { lat: center.lat, lng: center.lng, zoom };
      onViewportChange?.({ zoom, bbox });
    },
  });
  return null;
}
