"use client";

import { useCallback, useEffect, useState } from "react";
import type { SubscriptionPlan } from "@ridon/shared";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { ApiError } from "@/lib/api";
import { subscriptionsApi, type MySubscription } from "@/lib/subscriptions";

export default function SubscriptionsPage() {
  const { ready } = useSession("driver");
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [mine, setMine] = useState<MySubscription | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ plans }, mine] = await Promise.all([subscriptionsApi.plans(), subscriptionsApi.me()]);
    setPlans(plans);
    setMine(mine);
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  async function subscribe(plan: string) {
    setError(null);
    setBusy(true);
    try {
      await subscriptionsApi.subscribe({ plan });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not subscribe");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!mine?.active) return;
    setBusy(true);
    setError(null);
    try {
      await subscriptionsApi.cancel(mine.active.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;

  const activePlanId = mine?.active?.plan ?? "free";

  return (
    <div className="min-h-dvh bg-surface-2">
      <AppBar title="Subscription" backHref="/dashboard" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        {/* Current standing */}
        <section className="rounded-card bg-gradient-to-br from-brand to-brand-strong p-5 text-white shadow-lift">
          <p className="text-sm opacity-80">Current commission</p>
          <p className="mt-1 font-display text-4xl font-semibold">
            {mine ? `${Math.round(mine.commissionRate * 100)}%` : "…"}
          </p>
          <p className="mt-1 text-sm opacity-90">
            {mine?.active
              ? `${mine.active.planDetails?.name ?? mine.active.plan} · renews ${
                  mine.active.endDate ? new Date(mine.active.endDate).toLocaleDateString() : "—"
                }`
              : "Pay As You Go — no active plan"}
          </p>
          {mine?.active && (
            <Button variant="secondary" size="sm" className="mt-3" disabled={busy} onClick={cancel}>
              Cancel plan
            </Button>
          )}
        </section>

        {error && (
          <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {/* Plans */}
        <section className="space-y-3">
          {plans.map((plan) => {
            const isCurrent = plan.id === activePlanId;
            const isPaid = plan.priceGhs > 0;
            return (
              <article
                key={plan.id}
                className={`rounded-card border bg-surface p-4 shadow-soft ${
                  isCurrent ? "border-brand ring-1 ring-brand" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-semibold text-ink">
                      {plan.name}
                      {isCurrent && (
                        <span className="ml-2 rounded-pill bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                          Current
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {Math.round(plan.commissionRate * 100)}% commission
                      {isPaid ? ` · GHS ${plan.priceGhs} / ${plan.durationDays} days` : " · free"}
                    </p>
                  </div>
                  {isPaid && !isCurrent && (
                    <Button size="sm" disabled={busy || !!mine?.active} onClick={() => subscribe(plan.id)}>
                      Subscribe
                    </Button>
                  )}
                </div>
                <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm text-ink">
                  {plan.perks.map((perk) => (
                    <li key={perk} className="flex items-center gap-2">
                      <span className="text-go" aria-hidden>
                        ✓
                      </span>
                      {perk}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
          {mine?.active && (
            <p className="px-1 text-xs text-muted">
              Cancel your current plan before switching to a different one.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
