import type { JourneyOption, JourneyQuery, JourneyLeg } from "@ridon/shared";
import type { LatLng } from "@ridon/shared";
import { calculateFare } from "../../services/fare.service.js";
import { haversineKm } from "../../lib/geo.js";
import { notFound } from "../../lib/errors.js";
import { rentalsRepository } from "../rentals/rentals.repository.js";
import { transitRepository } from "./transit.repository.js";

const WALK_KMH = 5;
const BUS_KMH = 20;
const RENTAL_KMH = 15;
/** Furthest a rider will walk to/from a bus stop or rental vehicle. */
const WALK_MAX_KM = 0.8;

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;
const walkMin = (km: number) => round1((km / WALK_KMH) * 60);

export const transitService = {
  listRoutes() {
    return transitRepository.listRoutes();
  },

  async getRoute(id: string) {
    const route = await transitRepository.findRoute(id);
    if (!route) throw notFound("Bus route not found");
    return route;
  },

  /** Heuristic multi-modal planner (spec §13). Returns options sorted fastest-first. */
  async planJourney(q: JourneyQuery): Promise<JourneyOption[]> {
    const from: LatLng = { lat: q.fromLat, lng: q.fromLng };
    const to: LatLng = { lat: q.toLat, lng: q.toLng };
    const options: JourneyOption[] = [];

    // ---- Option 1: hail a car ----
    const directKm = round2(haversineKm(from, to));
    const quote = calculateFare({ transportType: "car_economy", distanceKm: directKm });
    options.push({
      mode: "ride",
      summary: `Ride · ${directKm} km`,
      costGhs: quote.suggestedFare,
      durationMin: quote.durationMin,
      legs: [
        { mode: "ride", description: "Door-to-door car", distanceKm: directKm, durationMin: quote.durationMin },
      ],
    });

    // ---- Option 2: nearest rental scooter/bike ----
    const vehicles = await rentalsRepository.listAvailable();
    const nearest = vehicles
      .filter((v) => v.lat != null && v.lng != null)
      .map((v) => ({ v, walkKm: haversineKm(from, { lat: v.lat!, lng: v.lng! }) }))
      .filter((x) => x.walkKm <= WALK_MAX_KM)
      .sort((a, b) => a.walkKm - b.walkKm)[0];
    if (nearest) {
      const rideKm = round2(haversineKm({ lat: nearest.v.lat!, lng: nearest.v.lng! }, to));
      const rideMin = round1((rideKm / RENTAL_KMH) * 60);
      const cost = round2(rideMin * Number(nearest.v.pricePerMinute));
      const walkKm = round2(nearest.walkKm);
      options.push({
        mode: "rental",
        summary: `${nearest.v.type} · ${rideKm} km`,
        costGhs: cost,
        durationMin: round1(walkMin(walkKm) + rideMin),
        legs: [
          { mode: "walk", description: `Walk to ${nearest.v.code}`, distanceKm: walkKm, durationMin: walkMin(walkKm) },
          { mode: "rental", description: `Ride the ${nearest.v.type}`, distanceKm: rideKm, durationMin: rideMin },
        ],
      });
    }

    // ---- Option 3: best single bus route ----
    const bus = await bestBusOption(from, to);
    if (bus) options.push(bus);

    return options.sort((a, b) => a.durationMin - b.durationMin);
  },
};

/** Pick the bus route whose boarding/alighting stops minimise total walking. */
async function bestBusOption(from: LatLng, to: LatLng): Promise<JourneyOption | null> {
  const routes = await transitRepository.routesWithStops();
  let best: { option: JourneyOption; walk: number } | null = null;

  for (const route of routes) {
    const stops = route.stops;
    if (stops.length < 2) continue;

    const board = nearestStop(stops, from);
    const alight = nearestStop(stops, to);
    if (!board || !alight) continue;
    if (board.stop.sequence >= alight.stop.sequence) continue; // must travel forward
    if (board.km > WALK_MAX_KM || alight.km > WALK_MAX_KM) continue;

    const busKm = round2(segmentKm(stops, board.stop.sequence, alight.stop.sequence));
    const busMin = round1((busKm / BUS_KMH) * 60);
    const walkToKm = round2(board.km);
    const walkFromKm = round2(alight.km);
    const totalWalk = walkToKm + walkFromKm;

    const legs: JourneyLeg[] = [
      { mode: "walk", description: `Walk to ${board.stop.name}`, distanceKm: walkToKm, durationMin: walkMin(walkToKm) },
      { mode: "bus", description: `${route.code} to ${alight.stop.name}`, distanceKm: busKm, durationMin: busMin },
      { mode: "walk", description: "Walk to destination", distanceKm: walkFromKm, durationMin: walkMin(walkFromKm) },
    ];
    const option: JourneyOption = {
      mode: "bus",
      summary: `${route.code} · ${route.name}`,
      costGhs: Number(route.fare),
      durationMin: round1(walkMin(walkToKm) + busMin + walkMin(walkFromKm)),
      legs,
    };
    if (!best || totalWalk < best.walk) best = { option, walk: totalWalk };
  }

  return best?.option ?? null;
}

function nearestStop<T extends { lat: number; lng: number; sequence: number; name: string }>(
  stops: T[],
  point: LatLng,
): { stop: T; km: number } | null {
  let best: { stop: T; km: number } | null = null;
  for (const stop of stops) {
    const km = haversineKm(point, { lat: stop.lat, lng: stop.lng });
    if (!best || km < best.km) best = { stop, km };
  }
  return best;
}

/** Distance along the route between two stop sequences. */
function segmentKm<T extends { lat: number; lng: number; sequence: number }>(
  stops: T[],
  fromSeq: number,
  toSeq: number,
): number {
  const ordered = [...stops].sort((a, b) => a.sequence - b.sequence);
  let km = 0;
  for (let i = 0; i < ordered.length - 1; i++) {
    const a = ordered[i]!;
    const b = ordered[i + 1]!;
    if (a.sequence >= fromSeq && b.sequence <= toSeq) {
      km += haversineKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng });
    }
  }
  return km;
}
