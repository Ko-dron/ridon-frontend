# Database

**Stack:** Neon (Serverless Postgres) + Drizzle ORM + drizzle-kit. Schema lives in [`packages/db/src/schema.ts`](../packages/db/src/schema.ts).

## Conventions

- UUID primary keys (`defaultRandom()`).
- Timezone-aware timestamps (`timestamp({ withTimezone: true })`).
- Money as `numeric(10,2)` (12,2 for wallets), currency default `GHS`.
- Indexes on hot lookups (phone, status, foreign keys).

## ERD (core)

```mermaid
erDiagram
  users ||--o| driver_profiles : "is a driver"
  users ||--o| wallets : has
  users ||--o{ vehicles : owns
  users ||--o{ rides : "books (passenger)"
  users ||--o{ ride_bids : "bids (driver)"
  rides ||--o{ ride_bids : receives
  rides ||--o{ ratings : has
  rides ||--o{ payments : settles
  users ||--o{ trusted_contacts : has
  users ||--o{ safety_events : raises
  users ||--o{ deliveries : sends
  users ||--o{ rentals : rides
  rental_vehicles ||--o{ rentals : "rented as"
  users ||--o{ refresh_tokens : holds
```

## Tables (summary)

| Table | Purpose |
|---|---|
| `users` | All accounts (passenger/driver/admin), hashed password, phone-verified flag |
| `driver_profiles` | License/background/face verification, rating, online state, live lat/lng |
| `vehicles` | Driver vehicles, type, plate, doc verification |
| `rides` | Ride lifecycle, pickup/dropoff geo, fares, status timestamps |
| `ride_bids` | inDrive-style driver bids on a ride |
| `ratings` | Post-trip 1–5 ratings between users |
| `payments` | Payment attempts (momo/card/cash/wallet), provider reference |
| `wallets` / `wallet_txns` | In-app balance + ledger |
| `deliveries` | Parcel/grocery delivery lifecycle + confirmation code |
| `trusted_contacts` | Safety contacts for trip-share |
| `safety_events` | SOS / route-deviation / unexpected-stop events |
| `subscriptions` | Driver subscription plans (revenue model) |
| `rental_vehicles` | Micromobility fleet (bike/scooter/ebike), QR code, location, battery, per-minute price |
| `rentals` | Self-service rental sessions, pay-per-minute, wallet-settled |
| `bus_routes` / `bus_stops` | Public bus routes + ordered stops, used by the multi-modal journey planner |
| `organizations` / `org_members` | Corporate/business accounts + membership roles; rides can be billed to an org (`rides.org_id`) |
| `notifications` | In-app notifications |
| `refresh_tokens` | Hashed, rotating refresh tokens (auth) |
| `otp_codes` | Hashed phone OTP codes with expiry |

Enums (mirrored in `@ridon/shared`): `user_role`, `gender`, `vehicle_type`, `ride_status`, `bid_status`, `pay_method`, `pay_status`, `txn_type`, `delivery_status`, `verify_status`, `sub_status`, `rental_vehicle_type`, `rental_vehicle_status`, `rental_status`, `org_role`.

## Neon setup

1. Create a Neon project; pick the lowest-latency region to Ghana (EU, e.g. `eu-central`).
2. Copy the **pooled** connection string (host contains `-pooler`) → `DATABASE_URL`.
3. Run migrations + seed (below).

**Pooled vs direct:** use the **pooled** URL for the app and migrations. If `db:migrate` errors on the pooled host, run it against the **direct** (non-pooled) URL.

## Commands

```bash
pnpm db:generate   # generate SQL migration from schema changes
pnpm db:migrate    # apply migrations
pnpm db:push       # push schema directly (dev shortcut)
pnpm db:seed       # insert demo data (passengers, drivers, vehicles, ride, admin)
pnpm db:studio     # Drizzle Studio
```

## Geo (PostGIS)

Migration `0004_postgis` enables **PostGIS** and adds a `geog geography(Point,4326)`
column to `driver_profiles` and `rental_vehicles`. The column is `GENERATED ALWAYS …
STORED` from the existing `lat/lng`, so it stays in sync with **no application
writes**, and is backed by a GIST index:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
ALTER TABLE rental_vehicles ADD COLUMN geog geography(Point,4326)
  GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography) STORED;
CREATE INDEX rental_vehicles_geog_idx ON rental_vehicles USING gist (geog);
```

Radius queries use `ST_DWithin` / `ST_Distance` (see `rentalsRepository.findAvailableNear`).
The `lat/lng` columns remain the source of truth; the haversine helper (`lib/geo.ts`)
stays as a dependency-free fallback for in-memory ranking.
