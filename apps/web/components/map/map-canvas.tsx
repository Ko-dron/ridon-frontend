"use client";

import { motion } from "framer-motion";
import { useMemo } from "react";

export interface MapPoint {
  lat: number;
  lng: number;
}

interface MapCanvasProps {
  pickup?: MapPoint | null;
  dropoff?: MapPoint | null;
  driver?: MapPoint | null;
  className?: string;
}

/**
 * Lightweight stylised map. Projects coordinates into the viewport without an
 * external tile provider, so the booking + tracking flow runs with no Mapbox
 * token. Swap this for Mapbox GL JS in production (spec §11) — the props
 * (pickup/dropoff/driver) map 1:1 onto map markers + a route line.
 */
export function MapCanvas({ pickup, dropoff, driver, className }: MapCanvasProps) {
  const pts = useMemo(
    () => [pickup, dropoff, driver].filter((p): p is MapPoint => !!p),
    [pickup, dropoff, driver],
  );

  // Project lat/lng into 8..92% of the box, with a sensible default extent.
  const project = useMemo(() => {
    if (pts.length === 0) {
      return () => ({ x: 50, y: 50 });
    }
    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);
    const pad = 0.01;
    const minLat = Math.min(...lats) - pad;
    const maxLat = Math.max(...lats) + pad;
    const minLng = Math.min(...lngs) - pad;
    const maxLng = Math.max(...lngs) + pad;
    const spanLat = maxLat - minLat || 1;
    const spanLng = maxLng - minLng || 1;
    return (p: MapPoint) => ({
      x: 8 + ((p.lng - minLng) / spanLng) * 84,
      y: 8 + ((maxLat - p.lat) / spanLat) * 84, // invert: north is up
    });
  }, [pts]);

  const p = pickup ? project(pickup) : null;
  const d = dropoff ? project(dropoff) : null;
  const dr = driver ? project(driver) : null;

  return (
    <div
      className={`relative overflow-hidden bg-surface-2 ${className ?? ""}`}
      aria-label="Trip map"
      role="img"
    >
      {/* Faint street grid */}
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="rgb(var(--border))" strokeWidth="1" />
          </pattern>
          <linearGradient id="route" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgb(var(--brand))" />
            <stop offset="100%" stopColor="rgb(var(--go))" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" opacity="0.6" />

        {p && d && (
          <line
            x1={`${p.x}%`}
            y1={`${p.y}%`}
            x2={`${d.x}%`}
            y2={`${d.y}%`}
            stroke="url(#route)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="2 10"
          >
            <animate attributeName="stroke-dashoffset" from="12" to="0" dur="0.6s" repeatCount="indefinite" />
          </line>
        )}
      </svg>

      {p && <Pin x={p.x} y={p.y} tone="brand" label="Pickup" />}
      {d && <Pin x={d.x} y={d.y} tone="go" label="Drop-off" />}

      {dr && (
        <motion.div
          className="absolute -ml-3 -mt-3 grid h-6 w-6 place-items-center"
          animate={{ left: `${dr.x}%`, top: `${dr.y}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 16 }}
          style={{ left: `${dr.x}%`, top: `${dr.y}%` }}
        >
          <span className="absolute inline-flex h-6 w-6 animate-ping rounded-pill bg-brand/40" />
          <span className="relative inline-flex h-3.5 w-3.5 rounded-pill border-2 border-white bg-brand shadow-soft" />
        </motion.div>
      )}
    </div>
  );
}

function Pin({ x, y, tone, label }: { x: number; y: number; tone: "brand" | "go"; label: string }) {
  return (
    <div className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${x}%`, top: `${y}%` }}>
      <div className="flex flex-col items-center">
        <span
          className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold text-white shadow-soft ${
            tone === "brand" ? "bg-brand" : "bg-go"
          }`}
        >
          {label}
        </span>
        <span
          className={`mt-0.5 h-3 w-3 rotate-45 rounded-[2px] border-2 border-white ${
            tone === "brand" ? "bg-brand" : "bg-go"
          }`}
        />
      </div>
    </div>
  );
}
