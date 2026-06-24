import type { CreateDeliveryInput, DeliveryCategory, DeliveryStatus, RideQuote } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

/** Delivery as returned by the API. numeric() columns serialise as strings. */
export interface Delivery {
  id: string;
  senderId: string;
  driverId: string | null;
  category: DeliveryCategory;
  status: DeliveryStatus;
  pickupAddress: string;
  dropoffAddress: string;
  receiverName: string | null;
  receiverPhone: string | null;
  /** Only present on the sender's own view. */
  confirmationCode?: string | null;
  fare: string | null;
  createdAt: string;
}

export interface CreateDeliveryResult {
  delivery: Delivery;
  fare: RideQuote;
  matchedCouriers: number;
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

const body = (v: unknown) => JSON.stringify(v);

export const deliveriesApi = {
  create: (input: CreateDeliveryInput) =>
    authed<CreateDeliveryResult>("/deliveries", { method: "POST", body: body(input) }),

  list: () => authed<{ deliveries: Delivery[] }>("/deliveries"),

  get: (id: string) => authed<{ delivery: Delivery }>(`/deliveries/${id}`),

  cancel: (id: string) =>
    authed<{ delivery: Delivery }>(`/deliveries/${id}/cancel`, { method: "POST" }),
};
