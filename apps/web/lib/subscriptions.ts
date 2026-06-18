import type { SubscribeInput, SubscriptionPlan } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface Subscription {
  id: string;
  plan: string;
  status: "active" | "expired" | "cancelled";
  startDate: string;
  endDate: string | null;
  planDetails: SubscriptionPlan | null;
}

export interface MySubscription {
  active: Subscription | null;
  commissionRate: number;
  history: Subscription[];
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

const body = (v: unknown) => JSON.stringify(v);

export const subscriptionsApi = {
  plans: () => authed<{ plans: SubscriptionPlan[] }>("/subscriptions/plans"),

  me: () => authed<MySubscription>("/subscriptions/me"),

  subscribe: (input: SubscribeInput) =>
    authed<{ subscription: Subscription }>("/subscriptions", { method: "POST", body: body(input) }),

  cancel: (id: string) =>
    authed<{ subscription: Subscription }>(`/subscriptions/${id}/cancel`, { method: "POST" }),
};
