import type { LatLng, VehicleType } from "@ridon/shared";
import { haversineKm } from "../lib/geo.js";

export interface CandidateDriver {
  driverId: string;
  lat: number;
  lng: number;
  rating: number;
  vehicleType: VehicleType;
  isFemaleSafetyDriver: boolean;
}

export interface RankedDriver extends CandidateDriver {
  distanceKm: number;
  score: number;
}

export interface MatchOptions {
  transportType: VehicleType;
  /** Only female-verified drivers when the passenger enabled Safety Mode. */
  safetyMode?: boolean;
  /** Search radius in km. */
  radiusKm?: number;
  limit?: number;
}

const DEFAULT_RADIUS_KM = 7;
const DEFAULT_LIMIT = 10;

/**
 * Heuristic driver ranking (spec §12). Encapsulated so an AI model can replace
 * `rankDrivers` later without changing callers. Score blends proximity (60%),
 * rating (25%) and exact vehicle match (15%); higher is better.
 */
export function rankDrivers(
  pickup: LatLng,
  candidates: CandidateDriver[],
  opts: MatchOptions,
): RankedDriver[] {
  const radiusKm = opts.radiusKm ?? DEFAULT_RADIUS_KM;
  const limit = opts.limit ?? DEFAULT_LIMIT;

  return candidates
    .filter((c) => (opts.safetyMode ? c.isFemaleSafetyDriver : true))
    .map((c) => {
      const distanceKm = haversineKm(pickup, { lat: c.lat, lng: c.lng });
      const proximity = Math.max(0, 1 - distanceKm / radiusKm); // 1 at pickup → 0 at edge
      const ratingScore = Math.min(1, c.rating / 5);
      const vehicleMatch = c.vehicleType === opts.transportType ? 1 : 0;
      const score = 0.6 * proximity + 0.25 * ratingScore + 0.15 * vehicleMatch;
      return { ...c, distanceKm: Math.round(distanceKm * 100) / 100, score };
    })
    .filter((c) => c.distanceKm <= radiusKm)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
