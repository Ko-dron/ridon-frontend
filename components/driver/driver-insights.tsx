"use client";

import { useEffect, useState } from "react";
import { driversApi, type Earnings, type Forecast, type HeatmapPoint } from "@/lib/drivers";

const HOUR_LABEL = (h: number) => (h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`);

export function DriverInsights({ earnings }: { earnings: Earnings | null }) {
  const [points, setPoints] = useState<HeatmapPoint[]>([]);
  const [forecast, setForecast] = useState<Forecast | null>(null);

  useEffect(() => {
    driversApi.heatmap().then((r) => setPoints(r.points)).catch(() => {});
    driversApi.forecast().then(setForecast).catch(() => {});
  }, []);

  const topHours = forecast
    ? [...forecast.hours].sort((a, b) => b.demand - a.demand).slice(0, 3).map((h) => h.hour)
    : [];

  return (
    <div className="space-y-3">
      {earnings && (
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Today (net)" value={`GHS ${earnings.today.net.toFixed(2)}`} sub={`${earnings.today.trips} trips`} />
          <Stat label="This week" value={`GHS ${earnings.week.net.toFixed(2)}`} sub={`${earnings.week.trips} trips`} />
        </div>
      )}

      {/* Demand heatmap (hotspots) */}
      <div className="rounded-card border border-border bg-surface p-3 shadow-soft">
        <h3 className="text-sm font-semibold text-ink">Demand hotspots</h3>
        <ul className="mt-2 space-y-1.5">
          {points.slice(0, 5).map((p) => (
            <li key={p.name} className="flex items-center gap-2">
              <span className="w-36 shrink-0 truncate text-xs text-muted">{p.name}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-pill bg-surface-2">
                <span
                  className="block h-full rounded-pill bg-gradient-to-r from-accent to-danger"
                  style={{ width: `${Math.round(p.weight * 100)}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Tomorrow's forecast */}
      {forecast && (
        <div className="rounded-card border border-border bg-surface p-3 shadow-soft">
          <h3 className="text-sm font-semibold text-ink">Tomorrow&apos;s demand</h3>
          <div className="mt-2 flex h-20 items-end gap-0.5">
            {forecast.hours.map((h) => (
              <div
                key={h.hour}
                title={`${HOUR_LABEL(h.hour)} · ${Math.round(h.demand * 100)}%`}
                className={`flex-1 rounded-t-[2px] ${topHours.includes(h.hour) ? "bg-brand" : "bg-border"}`}
                style={{ height: `${Math.max(6, h.demand * 100)}%` }}
              />
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">
            Peak around {topHours.map(HOUR_LABEL).join(", ")} — position near a hotspot.
          </p>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-card border border-border bg-surface p-3 shadow-soft">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 font-display text-xl font-semibold text-ink">{value}</p>
      <p className="text-xs text-muted">{sub}</p>
    </div>
  );
}
