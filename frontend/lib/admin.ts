import type { VerifyStatus } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface Metrics {
  users: { total: number; drivers: number; passengers: number };
  rides: { total: number; completed: number; active: number };
  revenue: { currency: string; gross: number };
}

export interface LiveRide {
  id: string;
  status: string;
  transportType: string;
  pickupAddress: string;
  dropoffAddress: string;
  passenger?: { id: string; fullName: string } | null;
  driver?: { id: string; fullName: string } | null;
}

export interface AdminDriver {
  userId: string;
  fullName: string;
  phone: string;
  rating: string;
  totalTrips: number;
  isOnline: boolean;
  isFemaleSafetyDriver: boolean;
  licenseVerified: VerifyStatus;
  backgroundCheck: VerifyStatus;
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

export const adminApi = {
  metrics: () => authed<Metrics>("/admin/metrics"),
  liveRides: () => authed<{ rides: LiveRide[] }>("/admin/rides/live"),
  drivers: () => authed<{ drivers: AdminDriver[] }>("/admin/drivers"),
  verifyDriver: (id: string, decision: VerifyStatus) =>
    authed<{ profile: unknown }>(`/admin/drivers/${id}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ decision }),
    }),
};
