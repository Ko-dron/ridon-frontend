"use client";

import { useCallback, useEffect, useState } from "react";
import { DELIVERY_CATEGORIES, type DeliveryCategory } from "@ridon/shared";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlaceSelect } from "@/components/ride/place-select";
import { useSession } from "@/lib/session";
import { ApiError } from "@/lib/api";
import { placeById } from "@/lib/places";
import { deliveriesApi, type CreateDeliveryResult, type Delivery } from "@/lib/deliveries";

const ACTIVE: Delivery["status"][] = ["requested", "accepted", "picked_up", "in_transit"];

const STATUS_STYLE: Record<Delivery["status"], string> = {
  requested: "bg-surface-2 text-muted",
  accepted: "bg-brand/10 text-brand",
  picked_up: "bg-accent/10 text-accent",
  in_transit: "bg-accent/10 text-accent",
  delivered: "bg-go/10 text-go",
  cancelled: "bg-danger/10 text-danger",
};

export default function DeliveriesPage() {
  const { ready } = useSession("passenger");
  const [category, setCategory] = useState<DeliveryCategory>("parcel");
  const [pickupId, setPickupId] = useState("");
  const [dropoffId, setDropoffId] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<CreateDeliveryResult | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const { deliveries } = await deliveriesApi.list();
    setDeliveries(deliveries);
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  async function book(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const pickup = placeById(pickupId);
    const dropoff = placeById(dropoffId);
    if (!pickup || !dropoff) {
      setError("Pick a pickup and drop-off location");
      return;
    }
    setLoading(true);
    try {
      const res = await deliveriesApi.create({
        category,
        pickup: { lat: pickup.lat, lng: pickup.lng, address: pickup.address },
        dropoff: { lat: dropoff.lat, lng: dropoff.lng, address: dropoff.address },
        ...(receiverName ? { receiverName } : {}),
        ...(receiverPhone ? { receiverPhone } : {}),
        ...(note ? { note } : {}),
      });
      setResult(res);
      setReceiverName("");
      setReceiverPhone("");
      setNote("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not book the delivery");
    } finally {
      setLoading(false);
    }
  }

  async function cancel(id: string) {
    try {
      await deliveriesApi.cancel(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel");
    }
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;

  return (
    <div className="min-h-dvh bg-surface-2">
      <AppBar title="Send a package" backHref="/home" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        {/* Booking form */}
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">New delivery</h2>
          <form onSubmit={book} className="mt-3 space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs text-muted">What are you sending?</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DeliveryCategory)}
                className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm capitalize text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {DELIVERY_CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-surface capitalize text-ink">
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <PlaceSelect id="pickup" value={pickupId} onChange={setPickupId} dotClass="bg-brand" />
            <PlaceSelect id="dropoff" value={dropoffId} onChange={setDropoffId} dotClass="bg-go" />

            <div className="flex flex-wrap gap-2">
              <label className="min-w-40 flex-1">
                <span className="mb-1 block text-xs text-muted">Receiver name (optional)</span>
                <Input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Ama" />
              </label>
              <label className="min-w-40 flex-1">
                <span className="mb-1 block text-xs text-muted">Receiver phone (optional)</span>
                <Input
                  inputMode="tel"
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  placeholder="0241234567"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs text-muted">Note for the courier (optional)</span>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fragile — handle with care" />
            </label>

            {error && (
              <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Finding a courier…" : "Book delivery"}
            </Button>
          </form>

          {result && (
            <div className="mt-3 rounded-card bg-surface-2 p-3 text-sm">
              <p className="text-muted">
                Courier search started — {result.matchedCouriers} nearby. Fare{" "}
                <span className="font-semibold text-ink">
                  {result.fare.currency} {result.fare.suggestedFare.toFixed(2)}
                </span>
                .
              </p>
              {result.delivery.confirmationCode && (
                <p className="mt-2">
                  Share this code with the receiver — the courier needs it to complete the drop-off:
                  <span className="ml-2 rounded-control bg-ink px-2 py-1 font-mono text-base tracking-widest text-surface">
                    {result.delivery.confirmationCode}
                  </span>
                </p>
              )}
            </div>
          )}
        </section>

        {/* History */}
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">Your deliveries</h2>
          {deliveries.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No deliveries yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {deliveries.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium capitalize text-ink">
                      {d.category} · {d.pickupAddress} → {d.dropoffAddress}
                    </p>
                    <p className="text-xs text-muted">
                      {new Date(d.createdAt).toLocaleString()}
                      {d.fare ? ` · GHS ${Number(d.fare).toFixed(2)}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-pill px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[d.status]}`}
                    >
                      {d.status.replace("_", " ")}
                    </span>
                    {ACTIVE.includes(d.status) && (
                      <Button variant="ghost" size="sm" onClick={() => cancel(d.id)}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
