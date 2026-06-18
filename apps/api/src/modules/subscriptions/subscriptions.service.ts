import type { SubscribeInput } from "@ridon/shared";
import { SUBSCRIPTION_PLANS, getPlan } from "@ridon/shared";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { walletRepository } from "../wallet/wallet.repository.js";
import { subscriptionsRepository, type SubscriptionRow } from "./subscriptions.repository.js";

/** Commission charged to drivers without an active paid plan (spec §11, §13). */
const DEFAULT_COMMISSION = getPlan("free")!.commissionRate;

function withPlan(row: SubscriptionRow) {
  return { ...row, planDetails: getPlan(row.plan) ?? null };
}

export const subscriptionsService = {
  listPlans() {
    return SUBSCRIPTION_PLANS;
  },

  async getMine(driverId: string) {
    const active = await subscriptionsRepository.findActive(driverId);
    return {
      active: active ? withPlan(active) : null,
      commissionRate: active ? (getPlan(active.plan)?.commissionRate ?? DEFAULT_COMMISSION) : DEFAULT_COMMISSION,
      history: await subscriptionsRepository.listForDriver(driverId),
    };
  },

  async subscribe(driverId: string, input: SubscribeInput) {
    const plan = getPlan(input.plan);
    if (!plan || plan.priceGhs <= 0) throw badRequest("Unknown subscription plan");

    const existing = await subscriptionsRepository.findActive(driverId);
    if (existing) {
      throw conflict("You already have an active subscription; cancel it before switching plans");
    }

    // Charge the wallet first so a failed payment never leaves an unpaid plan active.
    try {
      await walletRepository.adjust({
        userId: driverId,
        amount: plan.priceGhs,
        type: "debit",
        reference: `subscription:${plan.id}`,
      });
    } catch (err) {
      if (err instanceof Error && err.message === "insufficient_funds") {
        throw badRequest("Insufficient wallet balance; top up to subscribe");
      }
      throw err;
    }

    const endDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
    const sub = await subscriptionsRepository.create({ driverId, plan: plan.id, endDate });
    return withPlan(sub);
  },

  async cancel(id: string, driverId: string) {
    const cancelled = await subscriptionsRepository.cancel(id, driverId);
    if (!cancelled) throw notFound("Active subscription not found");
    return withPlan(cancelled);
  },
};
