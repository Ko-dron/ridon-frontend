"use client";

import { useCallback, useEffect, useState } from "react";
import type { RentalVehicleType } from "@ridon/shared";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/session";
import { ApiError } from "@/lib/api";
import { rentalsApi, type NearbyVehicle, type Rental } from "@/lib/rentals";

const VEHICLE_ICON: Record<RentalVehicleType, string> = {
  bike: "🚲",
  scooter: "🛴",
  ebike: "⚡",
};

// Fallback location (KNUST, Kumasi) when geolocation is unavailable.
const FALLBACK = { lat: 6.6745, lng: -1.5716 };

function useGeo() {
  const [pos, setPos] = useState(FALLBACK);
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setPos(FALLBACK),
      { timeout: 5000 },
    );
  }, []);
  return pos;
}

export default function RentalsPage() {
  const { ready } = useSession("passenger");
  const pos = useGeo();
  const [vehicles, setVehicles] = useState<NearbyVehicle[]>([]);
  const [active, setActive] = useState<Rental | null>(null);
  const [code, setCode] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [near, mine] = await Promise.all([
      rentalsApi.nearby(pos.lat, pos.lng),
      rentalsApi.list(),
    ]);
    setVehicles(near.vehicles);
    setActive(mine.rentals.find((r) => r.status === "active") ?? null);
  }, [pos.lat, pos.lng]);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  // Tick the elapsed minutes while a rental is open.
  useEffect(() => {
    if (!active) return;
    const start = new Date(active.startedAt).getTime();
    const tick = () => setElapsed(Math.max(1, Math.ceil((Date.now() - start) / 60_000)));
    tick();
    const t = setInterval(tick, 10_000);
    return () => clearInterval(t);
  }, [active]);

  async function unlock(unlockCode: string) {
    setError(null);
    setBusy(true);
    try {
      const res = await rentalsApi.unlock({ code: unlockCode.trim(), lat: pos.lat, lng: pos.lng });
      setActive(res.rental);
      setCode("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not unlock");
    } finally {
      setBusy(false);
    }
  }

  async function endRide() {
    if (!active) return;
    setBusy(true);
    setError(null);
    try {
      const res = await rentalsApi.end(active.id, pos.lat, pos.lng);
      setActive(null);
      setError(`Trip ended — ${res.minutes} min, GHS ${res.cost.toFixed(2)} charged to your wallet.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not end the trip");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;

  const estCost = active ? (elapsed * Number(active.ratePerMinute)).toFixed(2) : "0.00";

  return (
    <div className="min-h-dvh bg-surface-2">
      <AppBar title="Bikes & scooters" backHref="/home" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        {active ? (
          // ---- Active ride ----
          <section className="rounded-card bg-gradient-to-br from-brand to-brand-strong p-5 text-white shadow-lift">
            <p className="text-sm opacity-80">Ride in progress</p>
            <p className="mt-1 font-display text-4xl font-semibold">{elapsed} min</p>
            <p className="mt-1 text-sm opacity-90">
              Est. GHS {estCost} · {active.vehicle ? VEHICLE_ICON[active.vehicle.type] : "🛵"}{" "}
              {active.vehicle?.code}
            </p>
            <Button variant="secondary" className="mt-4 w-full" size="lg" disabled={busy} onClick={endRide}>
              {busy ? "Ending…" : "Lock & end ride"}
            </Button>
          </section>
        ) : (
          // ---- Unlock by code ----
          <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
            <h2 className="font-display text-lg font-semibold text-ink">Scan to unlock</h2>
            <p className="mt-1 text-sm text-muted">
              Enter the code on the vehicle&apos;s QR sticker to start riding.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (code.trim()) void unlock(code);
              }}
              className="mt-3 flex gap-2"
            >
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="RIDON-S01"
                aria-label="Vehicle code"
              />
              <Button type="submit" disabled={busy || !code.trim()}>
                {busy ? "…" : "Unlock"}
              </Button>
            </form>
          </section>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-control bg-surface px-3 py-2 text-sm text-ink shadow-soft"
          >
            {error}
          </p>
        )}

        {/* Nearby vehicles */}
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">Nearby</h2>
          {vehicles.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No vehicles within range.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {vehicles.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl" aria-hidden>
                      {VEHICLE_ICON[v.type]}
                    </span>
                    <div>
                      <p className="text-sm font-medium capitalize text-ink">
                        {v.type} · {v.code}
                      </p>
                      <p className="text-xs text-muted">
                        {v.distanceKm.toFixed(2)} km away · GHS {v.pricePerMinute.toFixed(2)}/min
                        {v.batteryLevel != null ? ` · 🔋 ${v.batteryLevel}%` : ""}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy || !!active}
                    onClick={() => unlock(v.code)}
                  >
                    Unlock
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
