import gatewayApi from "@/libs/axios/gateway";

// =========================================================
// event map
// =========================================================
export const loadEventMap = async ({
  limit,
  offset,
  zoom,
  bbox,
  categoryId,
  subcategoryId,
  search,
  signal,
} = {}) => {
  const params = new URLSearchParams();

  if (limit) params.append("limit", limit);

  if (offset !== null && offset !== undefined) {
    params.append("offset", offset);
  }

  if (bbox !== null && bbox !== undefined) {
    params.append("in_bbox", bbox);
  }

  if (zoom !== null && zoom !== undefined) {
    params.append("zoom", zoom);
  }

  if (categoryId) params.append("category_id", categoryId);
  if (subcategoryId) params.append("sub_category_id", subcategoryId);
  if (search) params.append("search", search);

  const response = await gatewayApi.get(`/event/map?${params.toString()}`, {
    signal,
  });

  return response.data;
};

// =========================================================
// event map clusters
// =========================================================
export const loadEventMapClusters = async ({
  zoom,
  bbox,
  categoryId,
  subcategoryId,
  search,
  signal,
} = {}) => {
  const params = new URLSearchParams();

  if (bbox !== null && bbox !== undefined) {
    params.append("in_bbox", bbox);
  }

  if (zoom !== null && zoom !== undefined) {
    params.append("zoom", zoom);
  }

  if (categoryId) params.append("category_id", categoryId);
  if (subcategoryId) params.append("sub_category_id", subcategoryId);
  if (search) params.append("search", search);

  const response = await gatewayApi.get(
    `/event/map/clusters?${params.toString()}`,
    { signal },
  );

  return response.data;
};

// =========================================================
// navigation event map
// =========================================================
export const loadNavigationEventMap = async ({
  limit,
  offset,
  bookmarked_only,
  user_id,
  is_featured,
  is_trending,
  entity_ids,
  search,
  signal,
} = {}) => {
  const params = new URLSearchParams();

  if (limit) params.append("limit", limit);

  if (offset !== null && offset !== undefined) {
    params.append("offset", offset);
  }

  if (bookmarked_only !== null && bookmarked_only !== undefined) {
    params.append("bookmarked_only", bookmarked_only);
  }

  if (user_id) params.append("user_id", user_id);

  if (is_featured !== null && is_featured !== undefined) {
    params.append("is_featured", is_featured);
  }

  if (is_trending !== null && is_trending !== undefined) {
    params.append("is_trending", is_trending);
  }

  if (entity_ids) {
    params.append(
      "entity_ids",
      Array.isArray(entity_ids) ? entity_ids.join(",") : entity_ids,
    );
  }

  if (search) params.append("search", search);

  const response = await gatewayApi.get(
    `/event/map/navigation?${params.toString()}`,
    { signal },
  );

  return response.data;
};

// =========================================================
// event map list
// =========================================================
export const loadEventMapList = async ({
  limit,
  offset,
  categoryId,
  subcategoryId,
  statusId,
  search,
  signal,
} = {}) => {
  const params = new URLSearchParams();

  if (limit) params.append("limit", limit);

  if (offset !== null && offset !== undefined) {
    params.append("offset", offset);
  }

  if (categoryId) params.append("category_id", categoryId);
  if (subcategoryId) params.append("sub_category_id", subcategoryId);
  if (statusId) params.append("status_id", statusId);
  if (search) params.append("search", search);

  const response = await gatewayApi.get(
    `/event/map/list?${params.toString()}`,
    { signal },
  );

  return response.data;
};

// =========================================================
// nearby events
// =========================================================
export const loadNearbyEvents = async ({
  latitude,
  longitude,
  radius = 10,
  limit = 30,
  offset = 0,
  categoryId,
  subcategoryId,
  search,
  signal,
} = {}) => {
  const params = new URLSearchParams();

  if (latitude !== null && latitude !== undefined) {
    params.append("latitude", latitude);
  }

  if (longitude !== null && longitude !== undefined) {
    params.append("longitude", longitude);
  }

  if (radius !== null && radius !== undefined) {
    params.append("radius", radius);
  }

  if (limit) params.append("limit", limit);

  if (offset !== null && offset !== undefined) {
    params.append("offset", offset);
  }

  if (categoryId) params.append("category_id", categoryId);
  if (subcategoryId) params.append("sub_category_id", subcategoryId);
  if (search) params.append("search", search);

  const response = await gatewayApi.get(`/event/nearby?${params.toString()}`, {
    signal,
  });

  return response.data;
};

// =========================================================
// event feed - cursor pagination
// =========================================================
export const loadEventFeed = async ({
  limit = 30,
  cursor,
  categoryId,
  subcategoryId,
  search,
  signal,
} = {}) => {
  const params = new URLSearchParams();

  if (limit) params.append("limit", limit);
  if (cursor) params.append("cursor", cursor);
  if (categoryId) params.append("category_id", categoryId);
  if (subcategoryId) params.append("sub_category_id", subcategoryId);
  if (search) params.append("search", search);

  const response = await gatewayApi.get(`/event/feed?${params.toString()}`, {
    signal,
  });

  return response.data;
};

// =========================================================
// event full data
// =========================================================
export const loadEventFullData = async ({ dataId, userId, signal } = {}) => {
  const params = new URLSearchParams();

  if (userId) params.append("user_id", userId);

  const response = await gatewayApi.get(
    `/event/data/${dataId}?${params.toString()}`,
    { signal },
  );

  return response.data;
};

// =========================================================
// shared event data
// =========================================================
export const loadEventShared = async ({ dataId, userId, signal } = {}) => {
  const params = new URLSearchParams();

  if (userId) params.append("user_id", userId);

  const response = await gatewayApi.get(
    `/event/data/${dataId}?${params.toString()}`,
    { signal },
  );

  return response.data;
};

// =========================================================
// event category count
// =========================================================
export const loadEventCategoryCount = async ({ signal } = {}) => {
  const response = await gatewayApi.get("/event/category/count", { signal });

  return response.data;
};
