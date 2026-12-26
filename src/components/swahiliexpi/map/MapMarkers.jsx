/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import MapPopup from "./MapPopup";
import { toSmartTitleCase } from "@/libs/utils/char";

const CATEGORY_CONFIG = {
  23: { name: "sports - spectator", icon: "bi-trophy-fill", color: "#0077B6" },
  24: { name: "foods & drinks", icon: "bi-cup-hot-fill", color: "#EA580C" },
  25: { name: "trade & markets", icon: "bi-bag-fill", color: "#7C3AED" },
  26: {
    name: "social, community & meetups",
    icon: "bi-people-fill",
    color: "#E11D48",
  },
  27: { name: "culture", icon: "bi-bank", color: "#0891B2" },
  28: {
    name: "music, concerts & fun",
    icon: "bi-music-note-beamed",
    color: "#16A34A",
  },
  29: { name: "family & kids", icon: "bi-heart-fill", color: "#DB2777" },
  30: { name: "educations", icon: "bi-mortarboard-fill", color: "#CA8A04" },
  112: {
    name: "nightlife & parties",
    icon: "bi-moon-stars-fill",
    color: "#9333EA",
  },
  113: {
    name: "festivals & carnivals",
    icon: "bi-balloon-fill",
    color: "#F97316",
  },
  114: {
    name: "arts, culture & heritage",
    icon: "bi-palette-fill",
    color: "#0D9488",
  },
  115: { name: "film, screen & gaming", icon: "bi-film", color: "#4F46E5" },
  116: {
    name: "comedy, shows & pageants",
    icon: "bi-emoji-laughing-fill",
    color: "#C026D3",
  },
  117: {
    name: "sports – participation & outdoor",
    icon: "bi-bicycle",
    color: "#15803D",
  },
  118: {
    name: "tours & visitor experiences",
    icon: "bi-compass-fill",
    color: "#0284C7",
  },
  119: {
    name: "markets, fairs & public expos",
    icon: "bi-shop",
    color: "#B45309",
  },
  120: { name: "wellness & self-care", icon: "bi-flower1", color: "#059669" },
  122: { name: "workshops & classes", icon: "bi-book-fill", color: "#2563EB" },
  123: {
    name: "faith & religious celebrations",
    icon: "bi-book-half",
    color: "#64748B",
  },
  124: {
    name: "public holidays & national days",
    icon: "bi-flag-fill",
    color: "#DC2626",
  },
  125: {
    name: "business / out of scope",
    icon: "bi-briefcase-fill",
    color: "#475569",
  },
};

function normalizeCategory(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

const CATEGORY_BY_NAME = new Map(
  Object.values(CATEGORY_CONFIG).map((category) => [
    normalizeCategory(category.name),
    category,
  ]),
);

const LEGACY_CATEGORY_IDS = new Map([
  ["sports", 23],
  ["foods", 24],
  ["social & community", 26],
  ["music & fun", 28],
]);

const DEFAULT_CATEGORY = { icon: "bi-geo-alt-fill", color: "#0077B6" };

function getCategoryConfig(place) {
  const id = Number(place.category_id);
  const name = normalizeCategory(place.category_name);
  return (
    (Object.hasOwn(CATEGORY_CONFIG, id) ? CATEGORY_CONFIG[id] : null) ||
    CATEGORY_BY_NAME.get(name) ||
    CATEGORY_CONFIG[LEGACY_CATEGORY_IDS.get(name)] ||
    DEFAULT_CATEGORY
  );
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function getPosition(place) {
  if (place?.latitude == null || place?.longitude == null) return null;
  const latitude = Number(place.latitude);
  const longitude = Number(place.longitude);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    return null;
  return [latitude, longitude];
}

function getPlaceIcon(place, showLabel) {
  const { icon, color } = getCategoryConfig(place);
  const title = escapeHtml(toSmartTitleCase(place.title || "Event"));
  return L.divIcon({
    className: "sw-discovery-marker-wrapper",
    html: `
      <div class="sw-discovery-marker-container" style="--marker-color: ${color}">
        <div class="sw-discovery-marker-pin">
          <svg class="sw-discovery-marker-shape" width="26" height="34"
            viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M13 33 C11 29 1 22 1 13 A12 12 0 0 1 25 13 C25 22 15 29 13 33 Z"
              fill="${color}" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" />
          </svg>
          <span class="sw-discovery-marker-symbol"><i class="bi ${icon}" aria-hidden="true"></i></span>
        </div>
        ${showLabel ? `<span class="sw-discovery-marker-title">${title}</span>` : ""}
      </div>`,
    iconSize: [26, 34],
    iconAnchor: [13, 33],
    popupAnchor: [0, -35],
  });
}

function intersects(first, second) {
  return (
    first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top
  );
}

function EventMarker({ place, showLabel, onPlaceSelect, hoveredPlace }) {
  const markerRef = useRef(null);
  const timerRef = useRef(null);
  const isHovered = hoveredPlace?.entity_id === place.entity_id;
  const icon = useMemo(
    () => getPlaceIcon(place, showLabel || isHovered),
    [place.category_id, place.category_name, place.title, showLabel, isHovered],
  );
  const clearTimer = () => clearTimeout(timerRef.current);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  useEffect(() => {
    if (isHovered) markerRef.current?.openPopup();
    else markerRef.current?.closePopup();
  }, [isHovered]);
  return (
    <Marker
      ref={markerRef}
      position={getPosition(place)}
      icon={icon}
      title={place.title || "Event"}
      zIndexOffset={isHovered ? 1000 : place.is_featured ? 100 : 0}
      eventHandlers={{
        mouseover: (event) => {
          clearTimer();
          timerRef.current = setTimeout(() => event.target.openPopup(), 180);
        },
        mouseout: (event) => {
          clearTimer();
          timerRef.current = setTimeout(() => {
            const popupElement = event.target.getPopup()?.getElement();
            if (!popupElement?.matches(":hover")) event.target.closePopup();
          }, 150);
        },
        click: (event) => {
          clearTimer();
          event.target.closePopup();
          onPlaceSelect?.(place);
        },
      }}
    >
      <Popup closeButton={false} autoPan={false}>
        <MapPopup place={place} />
      </Popup>
    </Marker>
  );
}

export default function MapMarkers({
  locations = [],
  onPlaceSelect,
  hoveredPlace,
}) {
  const map = useMap();
  const [viewportVersion, setViewportVersion] = useState(0);
  useMapEvents({
    moveend: () => setViewportVersion((previous) => previous + 1),
    zoomend: () => setViewportVersion((previous) => previous + 1),
    resize: () => setViewportVersion((previous) => previous + 1),
  });
  const visiblePlaces = useMemo(() => {
    const zoom = map.getZoom();
    const bounds = map.getBounds();
    const items = (locations || [])
      .filter((item) => item.type !== "cluster")
      .map((item) => item.event || item)
      .filter((place) => {
        const position = getPosition(place);
        return position && bounds.contains(position);
      });
    const sorted = [...items].sort((first, second) => {
      const firstHovered = first.entity_id === hoveredPlace?.entity_id;
      const secondHovered = second.entity_id === hoveredPlace?.entity_id;
      if (firstHovered !== secondHovered)
        return Number(secondHovered) - Number(firstHovered);
      if (Boolean(first.is_featured) !== Boolean(second.is_featured)) {
        return (
          Number(Boolean(second.is_featured)) -
          Number(Boolean(first.is_featured))
        );
      }
      return Number(first.entity_id || 0) - Number(second.entity_id || 0);
    });
    const occupiedAreas = [];
    const results = [];
    const minimumSpacing = zoom <= 12 ? 44 : zoom <= 15 ? 32 : 26;
    for (const place of sorted) {
      const position = getPosition(place);
      const point = map.latLngToContainerPoint(position);
      const iconArea = {
        left: point.x - minimumSpacing / 2,
        right: point.x + minimumSpacing / 2,
        top: point.y - 35,
        bottom: point.y + 3,
      };
      const isHovered = place.entity_id === hoveredPlace?.entity_id;
      const iconCollision = occupiedAreas.some((area) =>
        intersects(iconArea, area),
      );
      if (iconCollision && !isHovered) continue;
      const titleLength = String(place.title || "Event").length;
      const labelWidth = Math.min(170, Math.max(50, titleLength * 7));
      const labelArea = {
        left: point.x + 18,
        right: point.x + 18 + labelWidth,
        top: point.y - 29,
        bottom: point.y - 7,
      };
      const labelCollision = occupiedAreas.some((area) =>
        intersects(labelArea, area),
      );
      const showLabel =
        isHovered || (!labelCollision && (zoom >= 12 || place.is_featured));
      occupiedAreas.push(iconArea);
      if (showLabel) occupiedAreas.push(labelArea);
      results.push({ place, showLabel });
    }
    return results;
  }, [locations, hoveredPlace?.entity_id, map, viewportVersion]);
  return (
    <>
      {visiblePlaces.map(({ place, showLabel }) => (
        <EventMarker
          key={`event-${place.entity_id ?? place.id}`}
          place={place}
          showLabel={showLabel}
          onPlaceSelect={onPlaceSelect}
          hoveredPlace={hoveredPlace}
        />
      ))}
    </>
  );
}
