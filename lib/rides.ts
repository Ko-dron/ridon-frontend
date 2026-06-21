import type {
  AcceptBidInput,
  CreateRideInput,
  PlaceBidInput,
  RateRideInput,
  RideQuote,
  RideQuoteInput,
  RideStatus,
  VehicleType,
} from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

/** Ride as returned by the API. Drizzle serialises numeric() columns as strings. */
export interface RideBid {
  id: string;
  driverId: string;
  amount: string;
  etaMinutes: number | null;
  status: string;
  createdAt: string;
  driver?: { id: string; fullName: string; profilePhotoUrl: string | null };
}

export interface Ride {
  id: string;
  status: RideStatus;
  transportType: VehicleType;
  safetyMode: boolean;
  pickupLat: number;
  pickupLng: number;
  pickupAddress: string;
  dropoffLat: number;
  dropoffLng: number;
  dropoffAddress: string;
  distanceKm: string | null;
  suggestedFare: string | null;
  passengerOffer: string | null;
  finalFare: string | null;
  currency: string;
  driverId: string | null;
  driver?: { id: string; fullName: string; phone: string; profilePhotoUrl: string | null } | null;
  vehicle?: {
    type: VehicleType;
    make: string | null;
    model: string | null;
    color: string | null;
    plateNumber: string;
  } | null;
  bids?: RideBid[];
}

export interface CreateRideResult {
  ride: Ride;
  matchedDrivers: number;
  fare: RideQuote;
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

const body = (v: unknown) => JSON.stringify(v);

export const ridesApi = {
  quote: (input: RideQuoteInput) =>
    authed<RideQuote>("/rides/quote", { method: "POST", body: body(input) }),

  create: (input: CreateRideInput) =>
    authed<CreateRideResult>("/rides", { method: "POST", body: body(input) }),

  get: (id: string) => authed<{ ride: Ride }>(`/rides/${id}`),

  listBids: (id: string) => authed<{ bids: RideBid[] }>(`/rides/${id}/bids`),

  acceptBid: (id: string, input: AcceptBidInput) =>
    authed<{ ride: Ride }>(`/rides/${id}/accept-bid`, { method: "POST", body: body(input) }),

  placeBid: (id: string, input: PlaceBidInput) =>
    authed<{ bid: RideBid }>(`/rides/${id}/bids`, { method: "POST", body: body(input) }),

  cancel: (id: string, reason?: string) =>
    authed<{ ride: Ride }>(`/rides/${id}/cancel`, { method: "POST", body: body({ reason }) }),

  start: (id: string) => authed<{ ride: Ride }>(`/rides/${id}/start`, { method: "POST" }),

  complete: (id: string) => authed<{ ride: Ride }>(`/rides/${id}/complete`, { method: "POST" }),

  rate: (id: string, input: RateRideInput) =>
    authed<{ rating: unknown }>(`/rides/${id}/rate`, { method: "POST", body: body(input) }),

  share: (id: string) => authed<{ url: string; expiresInHours: number }>(`/rides/${id}/share`),
};
