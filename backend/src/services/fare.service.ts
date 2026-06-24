import type { RideQuote, VehicleType } from "@ridon/shared";

/**
 * Per-vehicle pricing in GHS (spec §11).
 * suggestedFare = base + perKm·distance + perMin·duration, then × surge,
 * clamped to a minimum fare. Tuned for Kumasi/Accra short trips.
 */
interface Tariff {
  base: number;
  perKm: number;
  perMin: number;
  minimum: number;
  /** Rough average speed (km/h) used to estimate duration from distance. */
  avgSpeedKmh: number;
}

const TARIFFS: Record<VehicleType, Tariff> = {
  car_economy: { base: 5, perKm: 2.2, perMin: 0.3, minimum: 8, avgSpeedKmh: 24 },
  car_comfort: { base: 7, perKm: 2.8, perMin: 0.4, minimum: 11, avgSpeedKmh: 24 },
  car_premium: { base: 12, perKm: 4.0, perMin: 0.6, minimum: 18, avgSpeedKmh: 26 },
  car_xl: { base: 10, perKm: 3.6, perMin: 0.5, minimum: 16, avgSpeedKmh: 24 },
  motorcycle: { base: 3, perKm: 1.4, perMin: 0.2, minimum: 5, avgSpeedKmh: 28 },
  ebike: { base: 2.5, perKm: 1.2, perMin: 0.15, minimum: 4, avgSpeedKmh: 18 },
  scooter: { base: 2.5, perKm: 1.1, perMin: 0.15, minimum: 4, avgSpeedKmh: 18 },
};

export const CURRENCY = "GHS";

/** Round to 2 decimals (money). */
const money = (n: number) => Math.round(n * 100) / 100;

/**
 * Pluggable surge function. Heuristic for now (always 1.0); an AI/demand model
 * can replace this later without touching callers (spec §11, §13 Phase 3).
 */
export type SurgeFn = (input: { transportType: VehicleType; at?: Date }) => number;
export const noSurge: SurgeFn = () => 1.0;

export interface FareInput {
  transportType: VehicleType;
  distanceKm: number;
  /** Optional measured duration; estimated from distance + tariff if omitted. */
  durationMin?: number;
  surge?: SurgeFn;
  at?: Date;
}

export function estimateDurationMin(transportType: VehicleType, distanceKm: number): number {
  const tariff = TARIFFS[transportType];
  return money((distanceKm / tariff.avgSpeedKmh) * 60);
}

export function calculateFare(input: FareInput): RideQuote {
  const { transportType, distanceKm } = input;
  const tariff = TARIFFS[transportType];
  const durationMin = input.durationMin ?? estimateDurationMin(transportType, distanceKm);
  const surgeMultiplier = (input.surge ?? noSurge)({ transportType, at: input.at });

  const raw = tariff.base + tariff.perKm * distanceKm + tariff.perMin * durationMin;
  const suggestedFare = money(Math.max(raw, tariff.minimum) * surgeMultiplier);

  return {
    transportType,
    distanceKm: money(distanceKm),
    durationMin: money(durationMin),
    suggestedFare,
    surgeMultiplier,
    currency: CURRENCY,
  };
}
