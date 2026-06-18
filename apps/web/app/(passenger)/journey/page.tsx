"use client";

import { useState } from "react";
import type { JourneyMode, JourneyOption } from "@ridon/shared";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { PlaceSelect } from "@/components/ride/place-select";
import { useSession } from "@/lib/session";
import { ApiError } from "@/lib/api";
import { placeById } from "@/lib/places";
import { transitApi } from "@/lib/transit";

const MODE_ICON: Record<JourneyMode | "walk", string> = {
  ride: "🚗",
  rental: "🛵",
  bus: "🚌",
  walk: "🚶",
};

const MODE_LABEL: Record<JourneyMode, string> = {
  ride: "Ride",
  rental: "Rental",
  bus: "Bus",
};

export default function JourneyPage() {
  const { ready } = useSession("passenger");
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [options, setOptions] = useState<JourneyOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function plan(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const from = placeById(fromId);
    const to = placeById(toId);
    if (!from || !to) {
      setError("Pick where you're starting and going");
      return;
    }
    setLoading(true);
    try {
      const { options } = await transitApi.journey({
        fromLat: from.lat,
        fromLng: from.lng,
        toLat: to.lat,
        toLng: to.lng,
      });
      setOptions(options);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not plan the trip");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;

  return (
    <div className="min-h-dvh bg-surface-2">
      <AppBar title="Plan a journey" backHref="/home" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">Where to?</h2>
          <form onSubmit={plan} className="mt-3 space-y-2">
            <PlaceSelect id="from" value={fromId} onChange={setFromId} dotClass="bg-brand" />
            <PlaceSelect id="to" value={toId} onChange={setToId} dotClass="bg-go" />
            {error && (
              <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Planning…" : "Compare options"}
            </Button>
          </form>
        </section>

        {options && (
          <section className="space-y-3">
            {options.length === 0 ? (
              <p className="rounded-card border border-border bg-surface p-4 text-sm text-muted shadow-soft">
                No options for this route.
              </p>
            ) : (
              options.map((opt, i) => (
                <article
                  key={`${opt.mode}-${i}`}
                  className="rounded-card border border-border bg-surface p-4 shadow-soft"
                >
                  <header className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl" aria-hidden>
                        {MODE_ICON[opt.mode]}
                      </span>
                      <div>
                        <p className="font-display font-semibold text-ink">
                          {MODE_LABEL[opt.mode]}
                          {i === 0 && (
                            <span className="ml-2 rounded-pill bg-go/10 px-2 py-0.5 text-xs font-medium text-go">
                              Fastest
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted">{opt.summary}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xl font-semibold text-ink">
                        GHS {opt.costGhs.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted">~{Math.round(opt.durationMin)} min</p>
                    </div>
                  </header>

                  <ol className="mt-3 space-y-1.5 border-t border-border pt-3">
                    {opt.legs.map((leg, j) => (
                      <li key={j} className="flex items-center gap-2 text-sm text-ink">
                        <span aria-hidden>{MODE_ICON[leg.mode]}</span>
                        <span className="flex-1">{leg.description}</span>
                        <span className="text-xs text-muted">
                          {leg.distanceKm.toFixed(1)} km · {Math.round(leg.durationMin)} min
                        </span>
                      </li>
                    ))}
                  </ol>
                </article>
              ))
            )}
          </section>
        )}
      </main>
    </div>
  );
}
