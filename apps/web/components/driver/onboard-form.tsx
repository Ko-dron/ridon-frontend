"use client";

import { useState } from "react";
import { driverOnboardSchema, type VehicleType } from "@ridon/shared";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { driversApi } from "@/lib/drivers";

const VEHICLE_OPTIONS: { value: VehicleType; label: string }[] = [
  { value: "car_economy", label: "Car · Economy" },
  { value: "car_comfort", label: "Car · Comfort" },
  { value: "car_premium", label: "Car · Premium" },
  { value: "car_xl", label: "Car · XL" },
  { value: "motorcycle", label: "Motorcycle (Okada)" },
  { value: "ebike", label: "E-bike" },
  { value: "scooter", label: "Scooter" },
];

export function DriverOnboardForm({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState({
    licenseNumber: "",
    isFemaleSafetyDriver: false,
    type: "car_economy" as VehicleType,
    make: "",
    model: "",
    color: "",
    plateNumber: "",
    capacity: "4",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = driverOnboardSchema.safeParse({
      licenseNumber: form.licenseNumber,
      isFemaleSafetyDriver: form.isFemaleSafetyDriver,
      vehicle: {
        type: form.type,
        make: form.make || undefined,
        model: form.model || undefined,
        color: form.color || undefined,
        plateNumber: form.plateNumber,
        capacity: Number(form.capacity) || 4,
      },
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details");
      return;
    }
    setSaving(true);
    try {
      await driversApi.onboard(parsed.data);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save your details");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-card border border-border bg-surface p-4 shadow-soft">
      <h2 className="font-display text-lg font-semibold text-ink">Set up your vehicle</h2>
      <p className="mt-1 text-sm text-muted">Add your licence and vehicle to start accepting rides.</p>

      <div className="mt-4 space-y-3">
        <div>
          <Label htmlFor="license">Licence number</Label>
          <Input
            id="license"
            value={form.licenseNumber}
            onChange={(e) => setForm((f) => ({ ...f, licenseNumber: e.target.value }))}
            required
          />
        </div>

        <div>
          <Label htmlFor="vtype">Vehicle type</Label>
          <select
            id="vtype"
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as VehicleType }))}
            className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {VEHICLE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="make">Make</Label>
            <Input id="make" placeholder="Toyota" value={form.make} onChange={(e) => setForm((f) => ({ ...f, make: e.target.value }))} />
          </div>
          <div>
            <Label htmlFor="model">Model</Label>
            <Input id="model" placeholder="Vitz" value={form.model} onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))} />
          </div>
          <div>
            <Label htmlFor="color">Colour</Label>
            <Input id="color" placeholder="Silver" value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))} />
          </div>
          <div>
            <Label htmlFor="plate">Plate number</Label>
            <Input id="plate" placeholder="AS-1234-22" value={form.plateNumber} onChange={(e) => setForm((f) => ({ ...f, plateNumber: e.target.value }))} required />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.isFemaleSafetyDriver}
            onChange={(e) => setForm((f) => ({ ...f, isFemaleSafetyDriver: e.target.checked }))}
            className="h-4 w-4 accent-brand"
          />
          <span>I&apos;m a verified female driver (Women&apos;s Safety Mode)</span>
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <Button type="submit" className="mt-4 w-full" disabled={saving}>
        {saving ? "Saving…" : "Finish setup"}
      </Button>
    </form>
  );
}
