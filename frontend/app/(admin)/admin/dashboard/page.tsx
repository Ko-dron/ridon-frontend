"use client";

import { useCallback, useEffect, useState } from "react";
import type { VerifyStatus } from "@ridon/shared";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { adminApi, type AdminDriver, type LiveRide, type Metrics } from "@/lib/admin";
import { cn } from "@/lib/utils";

export default function AdminDashboard() {
  const { ready } = useSession("admin");
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [rides, setRides] = useState<LiveRide[]>([]);
  const [drivers, setDrivers] = useState<AdminDriver[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [m, r, d] = await Promise.all([adminApi.metrics(), adminApi.liveRides(), adminApi.drivers()]);
    setMetrics(m);
    setRides(r.rides);
    setDrivers(d.drivers);
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  async function verify(id: string, decision: VerifyStatus) {
    setBusy(id);
    try {
      await adminApi.verifyDriver(id, decision);
      await load();
    } finally {
      setBusy(null);
    }
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;

  return (
    <div className="min-h-dvh bg-surface-2">
      <AppBar title="Admin" backHref="/" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        {/* Metrics */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile label="Users" value={metrics?.users.total} sub={metrics ? `${metrics.users.drivers} drivers` : ""} />
          <Tile label="Active rides" value={metrics?.rides.active} sub={metrics ? `${metrics.rides.total} total` : ""} />
          <Tile label="Completed" value={metrics?.rides.completed} sub="trips" />
          <Tile
            label="Revenue"
            value={metrics ? `${metrics.revenue.currency} ${metrics.revenue.gross.toFixed(0)}` : undefined}
            sub="gross"
          />
        </section>

        {/* Live rides */}
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">Live rides</h2>
          {rides.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No active rides right now.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {rides.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 rounded-control bg-surface-2 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-ink">
                      {r.pickupAddress} → {r.dropoffAddress}
                    </p>
                    <p className="text-xs text-muted">
                      {r.passenger?.fullName ?? "—"} · {r.driver?.fullName ?? "unassigned"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-pill bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                    {r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Driver verification */}
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">Drivers</h2>
          <ul className="mt-3 divide-y divide-border">
            {drivers.map((d) => (
              <li key={d.userId} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    {d.fullName}
                    {d.isFemaleSafetyDriver && <span className="text-xs text-go">🛡️</span>}
                    {d.isOnline && <span className="h-2 w-2 rounded-pill bg-go" title="online" />}
                  </p>
                  <p className="text-xs text-muted">
                    ★ {Number(d.rating).toFixed(2)} · {d.totalTrips} trips · {d.phone}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={cn(
                      "rounded-pill px-2 py-0.5 text-xs font-medium",
                      d.licenseVerified === "approved"
                        ? "bg-go/10 text-go"
                        : d.licenseVerified === "rejected"
                          ? "bg-danger/10 text-danger"
                          : "bg-accent/15 text-accent",
                    )}
                  >
                    {d.licenseVerified}
                  </span>
                  {d.licenseVerified !== "approved" && (
                    <Button size="sm" disabled={busy === d.userId} onClick={() => verify(d.userId, "approved")}>
                      Approve
                    </Button>
                  )}
                  {d.licenseVerified !== "rejected" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger"
                      disabled={busy === d.userId}
                      onClick={() => verify(d.userId, "rejected")}
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value?: number | string; sub?: string }) {
  return (
    <div className="rounded-card border border-border bg-surface p-3 shadow-soft">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-ink">{value ?? "…"}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}
