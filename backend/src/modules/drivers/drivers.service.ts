import type { DriverLocationInput, DriverOnboardInput, DriverStatusInput } from "@ridon/shared";
import { getPlan } from "@ridon/shared";
import { badRequest, notFound } from "../../lib/errors.js";
import { subscriptionsRepository } from "../subscriptions/subscriptions.repository.js";
import { driversRepository } from "./drivers.repository.js";

/** Baseline commission for drivers without a paid subscription (spec §10, §13). */
const DEFAULT_COMMISSION_RATE = getPlan("free")!.commissionRate;

export const driversService = {
  async onboard(userId: string, input: DriverOnboardInput) {
    return driversRepository.onboard(userId, input);
  },

  async setStatus(userId: string, input: DriverStatusInput) {
    const row = await driversRepository.setStatus(userId, input.isOnline, input.headingTo);
    if (!row) throw badRequest("Complete driver onboarding before going online");
    return row;
  },

  async setLocation(userId: string, loc: DriverLocationInput) {
    const row = await driversRepository.setLocation(userId, loc);
    if (!row) throw badRequest("Complete driver onboarding first");
    return row;
  },

  /** Nearby online drivers for the passenger map (id + position + vehicle, no PII). */
  async nearby(lat: number, lng: number, radiusKm: number) {
    const rows = await driversRepository.findNearbyOnline(lat, lng, radiusKm);
    return rows.map((d) => ({
      driverId: d.driverId,
      lat: d.lat,
      lng: d.lng,
      vehicleType: d.vehicleType,
      rating: Number(d.rating),
      distanceKm: Math.round(d.distanceKm * 100) / 100,
    }));
  },

  async getProfile(userId: string) {
    const profile = await driversRepository.getProfile(userId);
    if (!profile) throw notFound("Driver profile not found");
    return profile;
  },

  /** Profile or null — used by the app to detect whether onboarding is needed. */
  async getMyProfile(userId: string) {
    return (await driversRepository.getProfile(userId)) ?? null;
  },

  async earnings(driverId: string) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 86_400_000);

    const [today, week, activeSub] = await Promise.all([
      driversRepository.earningsSince(driverId, startOfDay),
      driversRepository.earningsSince(driverId, weekAgo),
      subscriptionsRepository.findActive(driverId),
    ]);

    // A paid subscription lowers the commission cut on the driver's gross fares.
    const commissionRate = activeSub
      ? (getPlan(activeSub.plan)?.commissionRate ?? DEFAULT_COMMISSION_RATE)
      : DEFAULT_COMMISSION_RATE;
    const net = (gross: string) => Math.round(Number(gross) * (1 - commissionRate) * 100) / 100;
    return {
      currency: "GHS",
      commissionRate,
      today: { trips: today.trips, gross: Number(today.gross), net: net(today.gross) },
      week: { trips: week.trips, gross: Number(week.gross), net: net(week.gross) },
    };
  },

  /**
   * Demand heat map (heuristic, pluggable — spec §8, §13). Returns weighted
   * hotspots around Kumasi/Accra; an AI demand model can replace this later.
   */
  heatmap() {
    const hour = new Date().getHours();
    const rushBoost = hour >= 7 && hour <= 9 ? 1.4 : hour >= 16 && hour <= 19 ? 1.5 : 1;
    const base = [
      { name: "Kumasi — Adum (CBD)", lat: 6.6906, lng: -1.6166, weight: 0.9 },
      { name: "Kumasi — KNUST", lat: 6.6745, lng: -1.5716, weight: 0.75 },
      { name: "Kumasi — Kejetia", lat: 6.6989, lng: -1.6228, weight: 0.85 },
      { name: "Accra — Osu", lat: 5.5573, lng: -0.182, weight: 0.8 },
      { name: "Accra — Airport City", lat: 5.6037, lng: -0.1719, weight: 0.7 },
      { name: "Accra — Circle", lat: 5.5709, lng: -0.2074, weight: 0.88 },
    ];
    return {
      generatedAt: new Date().toISOString(),
      points: base.map((p) => ({ ...p, weight: Math.min(1, Math.round(p.weight * rushBoost * 100) / 100) })),
    };
  },

  /** Tomorrow's hourly demand forecast (heuristic, pluggable — spec §13). */
  forecast() {
    const hours = Array.from({ length: 24 }, (_, h) => {
      let demand = 0.2;
      if (h >= 7 && h <= 9) demand = 0.85; // morning rush
      else if (h >= 12 && h <= 14) demand = 0.6; // lunch
      else if (h >= 16 && h <= 20) demand = 0.95; // evening rush
      else if (h >= 21 || h <= 1) demand = 0.5; // nightlife
      return { hour: h, demand };
    });
    return { date: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), hours };
  },
};
