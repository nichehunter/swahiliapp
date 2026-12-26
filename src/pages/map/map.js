/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

import MapHeader from "@/components/swahiliexpi/navigation/MapHeader";
import CategoryDrawer from "@/components/swahiliexpi/map/CategoryDrawer";
import PlaceDetailsCard from "@/components/swahiliexpi/map/PlaceDetailsCard";

import "@/styles/navigation/navigate.css";
import "@/styles/map/map.css";
import "@/styles/map/card.css";
import "@/styles/map/galary.css";
import "@/styles/map/directions.css";
import {
  requestRoute,
  getRoutingLocation,
} from "@/services/gateway/routingService";

import { loadDictionaryParent } from "@/services/config/dictinaryService";
import {
  loadEventMap,
  loadEventMapList,
  loadNearbyEvents,
  loadEventFeed,
  loadEventShared,
  loadNavigationEventMap,
} from "@/services/gateway/eventService";

import { postView } from "@/services/engagement/engagementService";

import { useNotification } from "@/components/common/notification/NotificationProvider";
import NavigationDrawer from "@/components/swahiliexpi/map/NavigationDrawer";
import recentEventStore from "@/stores/recentEventStore";

const SwahiliExpiMap = dynamic(
  () => import("@/components/swahiliexpi/map/SwahiliExpiMap"),
  {
    ssr: false,
  },
);

const DAR_ES_SALAAM = [-6.7924, 39.2083];

export default function MapExperience({
  mode = "normal",
  sharedEventSlug = null,
}) {
  const router = useRouter();
  const notify = useNotification();
  const user = useAuthStore((state) => state.user);
  const recentEventIdsString = recentEventStore((state) =>
    state.recentEventIds.join(","),
  );
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [sharedModeActive, setSharedModeActive] = useState(mode === "shared");

  const [sharedEvent, setSharedEvent] = useState(null);
  const [sharedEventLoading, setSharedEventLoading] = useState(
    mode === "shared",
  );

  const [currentLocation, setCurrentLocation] = useState(null);
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const routeRequest = useRef(null);
  useEffect(() => () => routeRequest.current?.abort(), []);

  const handleClearRoute = () => {
    routeRequest.current?.abort();
    routeRequest.current = null;
    setRoute(null);
    setRouteLoading(false);
  };

  const handleRequestDirections = async ({ destination, title, mode }) => {
    routeRequest.current?.abort();
    const controller = new AbortController();
    routeRequest.current = controller;
    setRouteLoading(true);
    try {
      const origin = currentLocation || (await getRoutingLocation());
      if (controller.signal.aborted) return;
      setCurrentLocation(origin);
      const result = await requestRoute({
        origin,
        destination,
        mode,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setRoute({ ...result, origin, destination, title, mode });
      setSelectedPlace(null);
      setHoveredPlace(null);
      setCategoryDrawerOpen(false);
      setNavigationDrawerOpen(false);
      setMarkerMove(false);
    } finally {
      if (routeRequest.current === controller) setRouteLoading(false);
    }
  };

  const [mapCenter, setMapCenter] = useState(DAR_ES_SALAAM);

  const [mapItems, setMapItems] = useState([]);
  const [mapLoading, setMapLoading] = useState(false);
  const [submittedSearch, setSubmittedSearch] = useState("");
  const drawerRequest = useRef(null);
  const [locations, setLocations] = useState([]);

  const [locationsLoading, setLocationsLoading] = useState(false);

  const [locationsPagination, setLocationsPagination] = useState({
    totalCount: 0,
    count: 0,
    limit: 30,
    offset: 0,
    hasMore: false,
  });

  const [loadingMoreLocations, setLoadingMoreLocations] = useState(false);

  const [drawerCategory, setDrawerCategory] = useState(null);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeNavigation, setActiveNavigation] = useState(null);
  const [categories, setCategories] = useState([]);
  const [markerMove, setMarkerMove] = useState(false);

  const [subcategories, setSubcategories] = useState([]);

  const [subcategoryId, setSubcategoryId] = useState(null);

  const [subcategoriesLoading, setSubcategoriesLoading] = useState(true);

  const [filterValues, setFilterValues] = useState({});

  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [navigationDrawerOpen, setNavigationDrawerOpen] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState(null);

  const [hoveredPlace, setHoveredPlace] = useState(null);

  const [loadingDetails, setLoadingDetails] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [mapViewport, setMapViewport] = useState({
    zoom: null,
    bbox: null,
  });

  const [index, setIndex] = useState(0);

  const [hasLoadedLocations, setHasLoadedLocations] = useState(false);

  useEffect(() => {
    if (!navigator.geolocation) {
      if (!sharedModeActive) {
        setTimeout(() => {
          setMapCenter(DAR_ES_SALAAM);
        }, 0);
      }

      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = [position.coords.latitude, position.coords.longitude];

        setCurrentLocation(coords);

        if (!sharedModeActive) {
          setMapCenter(coords);
        }
      },

      () => {
        if (!sharedModeActive) {
          setMapCenter(DAR_ES_SALAAM);
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 300000,
      },
    );
  }, [sharedModeActive]);

  useEffect(() => {
    if (!sharedModeActive || !sharedEventSlug) {
      setTimeout(() => {
        setSharedEventLoading(false);
      }, 0);
      return;
    }

    let cancelled = false;

    const fetchSharedEvent = async () => {
      setSharedEventLoading(true);

      try {
        const response = await loadEventShared({ dataId: sharedEventSlug });

        if (cancelled) {
          return;
        }

        if (!response) {
          throw new Error("Event not found");
        }

        setSharedEvent(response);

        if (
          response.latitude !== undefined &&
          response.longitude !== undefined
        ) {
          setMapCenter([Number(response.latitude), Number(response.longitude)]);
        }

        setSelectedPlace(response);

        if (response.entity_id) {
          postView(response.entity_id).catch(() => {});
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        notify.error(
          "Event not found",
          "This event could not be found or is no longer available.",
        );

        setSharedEvent(null);
      } finally {
        if (!cancelled) {
          setSharedEventLoading(false);
        }
      }
    };

    fetchSharedEvent();

    return () => {
      cancelled = true;
    };
  }, [sharedModeActive, sharedEventSlug]);

  useEffect(() => {
    if (sharedModeActive || !mapViewport.bbox || route) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setMapLoading(true);
      try {
        const response = await loadEventMap({
          ...mapViewport,
          search: submittedSearch,
          categoryId: drawerCategory?.id,
          subcategoryId,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setMapItems(response?.results || []);
      } catch (error) {
        if (!controller.signal.aborted)
          notify.error(
            "Map loading failed",
            error?.response?.data?.detail || "Please try again.",
          );
      } finally {
        if (!controller.signal.aborted) setMapLoading(false);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
      setMapLoading(false);
    };
  }, [
    mapViewport,
    submittedSearch,
    drawerCategory,
    subcategoryId,
    sharedModeActive,
    route,
    index,
  ]);

  useEffect(() => {
    const fetchSubCategories = async () => {
      if (!drawerCategory) {
        setSubcategories([]);
        setSubcategoriesLoading(false);
        return;
      }

      setSubcategoriesLoading(true);
      setMarkerMove(false);

      try {
        const response = await loadDictionaryParent(12, drawerCategory?.id);

        setSubcategories(response?.results || []);
      } catch (error) {
        const responseData = error?.response?.data;

        let errorMessage = "Something went wrong. Please try again.";

        if (typeof responseData === "string") {
          errorMessage = responseData;
        } else if (responseData?.error) {
          errorMessage = responseData.error;
        } else if (responseData?.detail) {
          errorMessage = responseData.detail;
        } else if (responseData?.message) {
          errorMessage = responseData.message;
        } else if (responseData && typeof responseData === "object") {
          const firstKey = Object.keys(responseData)[0];
          const firstError = responseData[firstKey];

          if (Array.isArray(firstError)) {
            errorMessage = `${firstError[0]}`;
          }
        }

        notify.error("Failed to load sub-categories", errorMessage);
      } finally {
        setSubcategoriesLoading(false);
      }
    };

    fetchSubCategories();
  }, [drawerCategory]);

  const fetchDrawerPage = async (offset, cursor, signal) => {
    const common = { limit: 30, offset, search: submittedSearch, signal };
    if (categoryDrawerOpen)
      return loadEventMapList({
        ...common,
        categoryId: drawerCategory?.id,
        subcategoryId,
      });
    const key = activeNavigation?.key;
    if (key === "nearby") {
      if (!currentLocation) return { results: [], has_more: false };
      return loadNearbyEvents({
        ...common,
        latitude: currentLocation[0],
        longitude: currentLocation[1],
        radius: Number(filterValues.distance) || 10,
      });
    }
    if (key === "events") return loadEventFeed({ ...common, cursor });
    if (key === "recent" && !recentEventIdsString)
      return { results: [], has_more: false };
    if (key === "bookmarks" && !isAuthenticated)
      return { results: [], has_more: false };
    return loadNavigationEventMap({
      ...common,
      bookmarked_only: key === "bookmarks" ? true : undefined,
      user_id: isAuthenticated ? user?.id : undefined,
      is_featured: key === "featured" ? true : undefined,
      is_trending: key === "trending" ? true : undefined,
      entity_ids: key === "recent" ? recentEventIdsString : undefined,
    });
  };

  const applyDrawerPage = (response, offset, append) => {
    const rows = response.results || [];
    setLocations((previous) =>
      append
        ? [
            ...new Map(
              [...previous, ...rows].map((row) => [row.entity_id, row]),
            ).values(),
          ]
        : rows,
    );
    setLocationsPagination({
      totalCount: response.total_count ?? null,
      count: rows.length,
      limit: 30,
      offset,
      hasMore: !!response.has_more,
      cursor: response.next_cursor,
    });
  };

  useEffect(() => {
    if (sharedModeActive || (!categoryDrawerOpen && !navigationDrawerOpen))
      return;
    const controller = new AbortController();
    drawerRequest.current?.abort();
    drawerRequest.current = controller;
    setLocations([]);
    setLocationsLoading(true);
    setLoadingMoreLocations(false);
    fetchDrawerPage(0, null, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) applyDrawerPage(response, 0, false);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          notify.error(
            "Failed to load events",
            error?.response?.data?.detail || "Please try again.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLocationsLoading(false);
      });
    return () => {
      drawerRequest.current?.abort();
    };
  }, [
    categoryDrawerOpen,
    navigationDrawerOpen,
    activeNavigation,
    drawerCategory,
    subcategoryId,
    submittedSearch,
    index,
    currentLocation,
    isAuthenticated,
    user?.id,
    recentEventIdsString,
    filterValues.distance,
    sharedModeActive,
  ]);

  const handleCategoryChange = (category) => {
    setActiveCategory(category.id);
    setSubcategoryId(null);
    setDrawerCategory(category);
    setCategoryDrawerOpen(true);
    setNavigationDrawerOpen(false);
    setMarkerMove(false);
  };

  const handleNavigationDrawerChange = (item) => {
    if (typeof item === "string") item = { key: item, label: item };
    if (item.key === "bookmarks" && !isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    if (item.key === "nearby" && !currentLocation) {
      notify.error(
        "Location required",
        "Enable location access to discover nearby events.",
      );
      return;
    }
    setActiveCategory(null);
    setDrawerCategory(null);
    setCategoryDrawerOpen(false);
    setNavigationDrawerOpen(true);
    setActiveNavigation(item);
    setMarkerMove(false);
  };

  const handleCategoryDrawerClose = () => {
    setCategoryDrawerOpen(false);

    setDrawerCategory(null);

    setActiveCategory(null);

    setSubcategoryId(null);

    setSubcategories([]);

    setFilterValues({});
    setMarkerMove(false);
  };

  const handleNavigationDrawerClose = () => {
    setNavigationDrawerOpen(false);
    setMarkerMove(false);
  };

  const handleFilterChange = (key, value) => {
    setMarkerMove(false);
    setFilterValues((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const loadMoreLocations = async () => {
    if (
      loadingMoreLocations ||
      locationsLoading ||
      !locationsPagination.hasMore ||
      sharedModeActive
    )
      return;
    const controller = new AbortController();
    drawerRequest.current?.abort();
    drawerRequest.current = controller;
    setLoadingMoreLocations(true);
    const offset = locationsPagination.offset + locationsPagination.count;
    try {
      const response = await fetchDrawerPage(
        offset,
        locationsPagination.cursor,
        controller.signal,
      );
      if (!controller.signal.aborted) applyDrawerPage(response, offset, true);
    } catch (error) {
      if (!controller.signal.aborted)
        notify.error("Failed to load events", "Please try again.");
    } finally {
      if (!controller.signal.aborted) setLoadingMoreLocations(false);
    }
  };

  const handlePlaceSelect = async (place) => {
    setSelectedPlace(place);
    setMarkerMove(false);

    try {
      if (place?.entity_id) {
        await postView(place.entity_id);
      }
    } catch (error) {
      console.error("Failed to post view:", error);
    }
  };

  const handlePlaceDetailsClose = () => {
    setSelectedPlace(null);
    setMarkerMove(false);

    if (sharedModeActive) {
      setSharedModeActive(false);

      setSharedEvent(null);

      setSearch("");
      setSubmittedSearch("");

      setDrawerCategory(null);

      setSubcategoryId(null);

      setSubcategories([]);

      setFilterValues({});

      setActiveCategory("explore");

      setCategoryDrawerOpen(false);

      setHasLoadedLocations(false);

      setLocations([]);

      setLocationsPagination({
        totalCount: 0,
        count: 0,
        limit: 30,
        offset: 0,
        hasMore: false,
      });

      if (currentLocation) {
        setMapCenter(currentLocation);
      } else {
        setMapCenter(DAR_ES_SALAAM);
      }

      router.replace("/");

      setIndex((previous) => previous + 1);
    }
  };

  const handleSearchClear = () => {
    setSearch("");
    setSubmittedSearch("");
    setMarkerMove(false);

    setHasLoadedLocations(false);

    setIndex((previous) => previous + 1);
  };

  const handleSearch = (value = search) => {
    setSubmittedSearch(value.trim());
    setHasLoadedLocations(false);
    setMarkerMove(false);

    setIndex((previous) => previous + 1);
  };

  const handleBrandClick = () => {
    handleCategoryDrawerClose();
    handleNavigationDrawerClose();
    setActiveCategory(null);
    setSearch("");
    setSubmittedSearch("");
  };

  const handleViewportChange = (nextViewport) => {
    setMapViewport((previous) => {
      if (
        previous.zoom === nextViewport.zoom &&
        previous.bbox === nextViewport.bbox
      ) {
        return previous;
      }

      return nextViewport;
    });
  };

  const mapLocations = sharedModeActive
    ? sharedEvent
      ? [sharedEvent]
      : []
    : mapItems;

  const showMapLoading = !route && (sharedEventLoading || mapLoading);

  return (
    <div className="sw-map-page">
      <SwahiliExpiMap
        route={route}
        onClearRoute={handleClearRoute}
        routeLoading={routeLoading}
        onRequestDirections={handleRequestDirections}
        center={mapCenter}
        currentLocation={currentLocation}
        activeCategory={activeCategory}
        categoryDrawerOpen={categoryDrawerOpen}
        navigationDrawerOpen={navigationDrawerOpen}
        search={search}
        onPlaceSelect={handlePlaceSelect}
        locations={mapLocations}
        hoveredPlace={hoveredPlace}
        onViewportChange={handleViewportChange}
      />

      <div
        className={`sw-map-discovery-loader${showMapLoading ? " is-loading" : ""}`}
        role="status"
        aria-live="polite"
        aria-hidden={!showMapLoading}
      >
        <div className="sw-discovery-loader-animation" aria-hidden="true">
          <span className="sw-discovery-loader-pulse" />
          <span className="sw-discovery-loader-pulse second" />
          <span className="sw-discovery-loader-ring" />
          <div className="sw-discovery-loader-icon">
            <i className="bi bi-geo-alt-fill" />
          </div>
        </div>
        <div className="sw-discovery-loader-content">
          <strong>
            {sharedEventLoading ? "Loading event" : "Discovering events"}
          </strong>
          <span>
            {sharedEventLoading
              ? "Preparing event details"
              : "Finding places around you"}
          </span>
        </div>
      </div>

      <MapHeader
        search={search}
        onSearchChange={setSearch}
        onSearchClear={handleSearchClear}
        onSearch={handleSearch}
        categories={categories}
        setCategories={setCategories}
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        categoryDrawerOpen={categoryDrawerOpen}
        navigationDrawerOpen={navigationDrawerOpen}
        onBrandClick={handleBrandClick}
        menuOpen={menuOpen}
        onMenu={() => setMenuOpen(true)}
        onMenuClose={() => setMenuOpen(false)}
        onMenuNavigate={(item) => {
          handleNavigationDrawerChange(item);
        }}
        onSaved={() => {
          console.log("Saved");
        }}
        onSignIn={() => {
          console.log("Sign in");
        }}
        filterValues={filterValues}
        onFilterChange={handleFilterChange}
        setAuthModalOpen={setAuthModalOpen}
        authModalOpen={authModalOpen}
      />

      <CategoryDrawer
        open={categoryDrawerOpen}
        category={drawerCategory}
        locations={locations}
        pagination={locationsPagination}
        loadingLocation={locationsLoading}
        loadingMore={loadingMoreLocations}
        onLoadMore={loadMoreLocations}
        subcategories={subcategories}
        subcategoryId={subcategoryId}
        setSubcategoryId={setSubcategoryId}
        subcategoriesLoading={subcategoriesLoading}
        onClose={handleCategoryDrawerClose}
        onPlaceSelect={handlePlaceSelect}
        hoveredPlace={hoveredPlace}
        onPlaceHover={(place) => {
          setHoveredPlace(place);
          setMarkerMove(Boolean(place));
        }}
        search={search}
        onSearchChange={setSearch}
        onSearchClear={handleSearchClear}
        onSearch={handleSearch}
      />

      <NavigationDrawer
        open={navigationDrawerOpen}
        navigation={activeNavigation}
        locations={locations}
        pagination={locationsPagination}
        loadingLocation={locationsLoading}
        loadingMore={loadingMoreLocations}
        onLoadMore={loadMoreLocations}
        onClose={handleNavigationDrawerClose}
        onPlaceSelect={handlePlaceSelect}
        hoveredPlace={hoveredPlace}
        onPlaceHover={setHoveredPlace}
        search={search}
        onSearchChange={setSearch}
        onSearchClear={handleSearchClear}
        onSearch={handleSearch}
      />

      <PlaceDetailsCard
        currentLocation={currentLocation}
        onRequestDirections={handleRequestDirections}
        place={selectedPlace}
        open={!!selectedPlace}
        categoryDrawerOpen={categoryDrawerOpen}
        navigationDrawerOpen={navigationDrawerOpen}
        onClose={handlePlaceDetailsClose}
        setLoadingDetails={setLoadingDetails}
        loadingDetails={loadingDetails}
        setAuthModalOpen={setAuthModalOpen}
      />
    </div>
  );
}
