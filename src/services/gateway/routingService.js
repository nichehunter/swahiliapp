const ENDPOINT =
  process.env.NEXT_PUBLIC_VALHALLA_URL ||
  "https://valhalla1.openstreetmap.de/route";

/* =========================================================
   GET CURRENT USER LOCATION
========================================================= */

export function getRoutingLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      return reject(new Error("Location is unavailable"));
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        resolve([coords.latitude, coords.longitude]);
      },
      () => {
        reject(new Error("Allow location access and try again"));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  });
}

/* =========================================================
   DECODE VALHALLA ROUTE GEOMETRY
========================================================= */

function decodeShape(shape) {
  let index = 0;
  let lat = 0;
  let lon = 0;

  const points = [];

  function read() {
    let result = 0;
    let shift = 0;
    let b;

    do {
      if (index >= shape.length || shift > 30) {
        throw new Error("Invalid route geometry");
      }

      b = shape.charCodeAt(index++) - 63;

      result |= (b & 31) << shift;

      shift += 5;
    } while (b >= 32);

    return result & 1 ? ~(result >> 1) : result >> 1;
  }

  while (index < shape.length) {
    lat += read();
    lon += read();

    points.push([lat / 1e6, lon / 1e6]);
  }

  return points;
}

/* =========================================================
   REQUEST ROUTE
========================================================= */

export async function requestRoute({ origin, destination, mode, signal }) {
  const payload = {
    locations: [origin, destination].map(([lat, lon]) => ({
      lat,
      lon,
    })),
    costing: mode,
    units: "kilometers",
  };

  const params = new URLSearchParams({
    json: JSON.stringify(payload),
  });

  const response = await fetch(`${ENDPOINT}?${params}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error("Routing service unavailable or no route found");
  }

  const { trip } = await response.json();

  if (!trip?.legs?.length) {
    throw new Error("No route found for this travel mode");
  }

  const positions = trip.legs.flatMap((leg) => decodeShape(leg.shape));

  if (positions.length < 2) {
    throw new Error("No route geometry returned");
  }

  return {
    positions,
    distance: trip.summary.length,
    duration: trip.summary.time,
  };
}
