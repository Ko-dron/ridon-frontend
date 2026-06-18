import type { LatLng, Place } from "@ridon/shared";
import { haversineKm } from "../lib/geo.js";

/**
 * AI layer (spec §13 Phase 3). Demand prediction, route optimization and fraud
 * detection start as heuristics behind interfaces, so a trained model can be
 * dropped in later without touching callers. Swap the singletons at the bottom.
 */

export interface DemandPrediction {
  /** Predicted demand intensity, 0 (quiet) → 1 (peak). */
  level: number;
  /** Suggested surge multiplier derived from demand (1.0–1.5). */
  surgeMultiplier: number;
  generatedAt: string;
}

export interface DemandPredictor {
  predict(input: LatLng & { at?: Date }): DemandPrediction;
}

export interface OptimizedRoute {
  /** Indices into the input array, in suggested visiting order. */
  order: number[];
  orderedStops: Place[];
  totalKm: number;
  totalMin: number;
}

export interface RouteOptimizer {
  /** Optimize a multi-stop route. The first stop is treated as the origin. */
  optimize(stops: Place[], avgSpeedKmh?: number): OptimizedRoute;
}

export interface FraudSignals {
  accountAgeDays: number;
  ridesLast24h: number;
  cancelRate: number; // 0–1
  distinctDevices: number;
  paymentFailures: number;
  locationMismatch: boolean;
}

export interface FraudAssessment {
  score: number; // 0–1
  level: "low" | "medium" | "high";
  reasons: string[];
}

export interface FraudDetector {
  score(signals: Partial<FraudSignals>): FraudAssessment;
}

/* ---------- heuristic implementations ---------- */

const HOTSPOTS: LatLng[] = [
  { lat: 6.6906, lng: -1.6166 }, // Kumasi Adum
  { lat: 6.6745, lng: -1.5716 }, // KNUST
  { lat: 6.6989, lng: -1.6228 }, // Kejetia
  { lat: 5.5573, lng: -0.182 }, // Osu
  { lat: 5.6037, lng: -0.1719 }, // Airport City
  { lat: 5.5709, lng: -0.2074 }, // Circle
];

const round2 = (n: number) => Math.round(n * 100) / 100;

class HeuristicDemandPredictor implements DemandPredictor {
  predict(input: LatLng & { at?: Date }): DemandPrediction {
    const at = input.at ?? new Date();
    const hour = at.getHours();
    // Time-of-day demand curve (mirrors driver forecast heuristic).
    let timeDemand = 0.2;
    if (hour >= 7 && hour <= 9) timeDemand = 0.85;
    else if (hour >= 12 && hour <= 14) timeDemand = 0.6;
    else if (hour >= 16 && hour <= 20) timeDemand = 0.95;
    else if (hour >= 21 || hour <= 1) timeDemand = 0.5;

    // Proximity to a known hotspot raises demand (1 at the spot → 0 by ~3 km).
    const nearestKm = Math.min(...HOTSPOTS.map((h) => haversineKm(input, h)));
    const proximity = Math.max(0, 1 - nearestKm / 3);

    const level = round2(Math.min(1, 0.6 * timeDemand + 0.4 * proximity));
    const surgeMultiplier = round2(1 + level * 0.5);
    return { level, surgeMultiplier, generatedAt: at.toISOString() };
  }
}

class HeuristicRouteOptimizer implements RouteOptimizer {
  optimize(stops: Place[], avgSpeedKmh = 24): OptimizedRoute {
    if (stops.length <= 2) {
      return { order: stops.map((_, i) => i), ...legs(stops, avgSpeedKmh) };
    }
    // Nearest-neighbour heuristic from the first stop (origin fixed).
    const remaining = stops.map((_, i) => i).slice(1);
    const order = [0];
    let current = 0;
    while (remaining.length) {
      let bestIdx = 0;
      let bestKm = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const km = haversineKm(stops[current]!, stops[remaining[i]!]!);
        if (km < bestKm) {
          bestKm = km;
          bestIdx = i;
        }
      }
      current = remaining[bestIdx]!;
      order.push(current);
      remaining.splice(bestIdx, 1);
    }
    const orderedStops = order.map((i) => stops[i]!);
    return { order, ...legs(orderedStops, avgSpeedKmh) };
  }
}

function legs(orderedStops: Place[], avgSpeedKmh: number) {
  let totalKm = 0;
  for (let i = 0; i < orderedStops.length - 1; i++) {
    totalKm += haversineKm(orderedStops[i]!, orderedStops[i + 1]!);
  }
  totalKm = round2(totalKm);
  return { orderedStops, totalKm, totalMin: round2((totalKm / avgSpeedKmh) * 60) };
}

const FRAUD_DEFAULTS: FraudSignals = {
  accountAgeDays: 365,
  ridesLast24h: 0,
  cancelRate: 0,
  distinctDevices: 1,
  paymentFailures: 0,
  locationMismatch: false,
};

class HeuristicFraudDetector implements FraudDetector {
  score(input: Partial<FraudSignals>): FraudAssessment {
    const s = { ...FRAUD_DEFAULTS, ...input };
    let score = 0;
    const reasons: string[] = [];

    if (s.accountAgeDays < 2) {
      score += 0.25;
      reasons.push("Account created in the last 48h");
    }
    if (s.ridesLast24h > 15) {
      score += 0.2;
      reasons.push("Unusually high ride volume in 24h");
    }
    if (s.cancelRate > 0.5) {
      score += 0.2;
      reasons.push("High cancellation rate");
    }
    if (s.distinctDevices > 3) {
      score += 0.15;
      reasons.push("Many distinct devices");
    }
    if (s.paymentFailures > 3) {
      score += 0.2;
      reasons.push("Repeated payment failures");
    }
    if (s.locationMismatch) {
      score += 0.2;
      reasons.push("Pickup far from device location");
    }

    score = round2(Math.min(1, score));
    const level = score >= 0.6 ? "high" : score >= 0.3 ? "medium" : "low";
    return { score, level, reasons };
  }
}

/* ---------- pluggable singletons ---------- */
export const demandPredictor: DemandPredictor = new HeuristicDemandPredictor();
export const routeOptimizer: RouteOptimizer = new HeuristicRouteOptimizer();
export const fraudDetector: FraudDetector = new HeuristicFraudDetector();
