"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapPoint } from "./map-canvas";

const ORANGE = "#fe7f2d";
const TEAL = "#233d4d";
const DEFAULT_CENTER: [number, number] = [6.6745, -1.5716]; // KNUST, Kumasi

/** Coloured HTML marker — avoids Leaflet's broken default image assets in bundlers. */
function pinIcon(color: string, glyph = "", size = 22) {
  return L.divIcon({
    className: "ridon-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);display:grid;place-items:center;font-size:12px;line-height:1">${glyph}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const ICONS = {
  user: pinIcon("#2563eb"),
  pickup: pinIcon(ORANGE),
  dropoff: pinIcon(TEAL),
  driver: pinIcon(ORANGE, "🚗", 30),
  nearby: pinIcon(TEAL, "🚗", 26),
};

interface Props {
  user?: MapPoint | null;
  pickup?: MapPoint | null;
  dropoff?: MapPoint | null;
  driver?: MapPoint | null;
  nearbyDrivers?: MapPoint[];
  className?: string;
}

/** Keeps the viewport framed around whatever points are present. */
function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0]!.lat, points[0]!.lng], 15);
      return;
    }
    map.fitBounds(
      points.map((p) => [p.lat, p.lng] as [number, number]),
      { padding: [60, 60], maxZoom: 16 },
    );
  }, [map, points]);
  return null;
}

export function LeafletMap({ user, pickup, dropoff, driver, nearbyDrivers, className }: Props) {
  const points = useMemo(
    () =>
      [user, pickup, dropoff, driver, ...(nearbyDrivers ?? [])].filter(
        (p): p is MapPoint => !!p,
      ),
    [user, pickup, dropoff, driver, nearbyDrivers],
  );
  const center = points[0] ?? { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] };

  return (
    <div className={className}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={14}
        zoomControl={false}
        attributionControl
        style={{ width: "100%", height: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <FitBounds points={points} />

        {(nearbyDrivers ?? []).map((d, i) => (
          <Marker key={`nd-${i}`} position={[d.lat, d.lng]} icon={ICONS.nearby} />
        ))}
        {driver && (
          <Marker position={[driver.lat, driver.lng]} icon={ICONS.driver}>
            <Popup>Your driver</Popup>
          </Marker>
        )}
        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={ICONS.pickup}>
            <Popup>Pickup</Popup>
          </Marker>
        )}
        {dropoff && (
          <Marker position={[dropoff.lat, dropoff.lng]} icon={ICONS.dropoff}>
            <Popup>Drop-off</Popup>
          </Marker>
        )}
        {user && (
          <Marker position={[user.lat, user.lng]} icon={ICONS.user}>
            <Popup>You</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
