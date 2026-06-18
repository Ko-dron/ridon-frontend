import { z } from "zod";

/**
 * Driver subscription plans (spec §13 Phase 3 — revenue model). Subscribed
 * drivers pay a flat periodic fee in exchange for a reduced per-ride commission
 * and visibility perks. Plans are app-level config, not DB rows.
 */
export interface SubscriptionPlan {
  id: string;
  name: string;
  /** Flat fee in GHS for the billing period. */
  priceGhs: number;
  /** Length of the billing period in days. */
  durationDays: number;
  /** Platform commission rate while the plan is active (0–1). */
  commissionRate: number;
  perks: string[];
}

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlan[] = [
  {
    id: "free",
    name: "Pay As You Go",
    priceGhs: 0,
    durationDays: 0,
    commissionRate: 0.15,
    perks: ["Standard 15% commission", "No upfront cost"],
  },
  {
    id: "weekly",
    name: "Weekly Boost",
    priceGhs: 40,
    durationDays: 7,
    commissionRate: 0.12,
    perks: ["12% commission", "Priority in matching", "Weekly earnings report"],
  },
  {
    id: "monthly",
    name: "Monthly Pro",
    priceGhs: 120,
    durationDays: 30,
    commissionRate: 0.08,
    perks: ["8% commission", "Top priority in matching", "Pro badge", "Demand heatmap insights"],
  },
] as const;

export const PAID_PLAN_IDS = SUBSCRIPTION_PLANS.filter((p) => p.priceGhs > 0).map((p) => p.id) as [
  string,
  ...string[],
];

export function getPlan(id: string): SubscriptionPlan | undefined {
  return SUBSCRIPTION_PLANS.find((p) => p.id === id);
}

/** POST /subscriptions — a driver subscribes to (or renews) a paid plan. */
export const subscribeSchema = z.object({
  plan: z.enum(PAID_PLAN_IDS),
});
export type SubscribeInput = z.infer<typeof subscribeSchema>;
