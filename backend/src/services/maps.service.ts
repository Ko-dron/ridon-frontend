import type { LatLng } from "@ridon/shared";
import { env } from "../env.js";
import { logger } from "../config/logger.js";
import { haversineKm } from "../lib/geo.js";

export interface RouteResult {
  distanceKm: number;
  durationMin: number;
}

/**
 * Maps abstraction (spec §11). A Google Maps adapter can implement the same
 * interface. The default provider uses Mapbox Directions when a server token is
 * configured, and falls back to a haversine estimate otherwise (e.g. local dev,
 * tests) so the app stays runnable without external keys.
 */
export interface MapsProvider {
  route(pickup: LatLng, dropoff: LatLng): Promise<RouteResult>;
}

/** Straight-line distance × a road-winding factor; speed-based duration. */
function estimateRoute(pickup: LatLng, dropoff: LatLng): RouteResult {
  const straight = haversineKm(pickup, dropoff);
  const distanceKm = Math.round(straight * 1.3 * 100) / 100; // urban detour factor
  const durationMin = Math.round((distanceKm / 24) * 60 * 100) / 100;
  return { distanceKm, durationMin };
}

class MapboxMapsProvider implements MapsProvider {
  constructor(private readonly token: string) {}

  async route(pickup: LatLng, dropoff: LatLng): Promise<RouteResult> {
    const coords = `${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}`;
    const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${coords}?overview=false&access_token=${this.token}`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Mapbox ${res.status}`);
      const json = (await res.json()) as {
        routes?: Array<{ distance: number; duration: number }>;
      };
      const r = json.routes?.[0];
      if (!r) throw new Error("no route");
      return {
        distanceKm: Math.round((r.distance / 1000) * 100) / 100,
        durationMin: Math.round((r.duration / 60) * 100) / 100,
      };
    } catch (err) {
      logger.warn({ err }, "Mapbox Directions failed; using haversine estimate");
      return estimateRoute(pickup, dropoff);
    }
  }
}

class EstimateMapsProvider implements MapsProvider {
  async route(pickup: LatLng, dropoff: LatLng): Promise<RouteResult> {
    return estimateRoute(pickup, dropoff);
  }
}

export const mapsProvider: MapsProvider = env.MAPBOX_SERVER_TOKEN
  ? new MapboxMapsProvider(env.MAPBOX_SERVER_TOKEN)
  : new EstimateMapsProvider();
