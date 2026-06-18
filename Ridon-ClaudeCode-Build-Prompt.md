# Ridon — Build Prompt for Claude Code

> Paste this entire document into Claude Code as your project brief. It is written to be executed phase-by-phase. Build incrementally, keep the app runnable at the end of every phase, commit after each milestone, and ask me before any destructive action (dropping data, force-pushing, deleting files you didn't create).

---

## 0. Agent operating instructions (read first)

You are the lead engineer building **Ridon**, a multi-modal mobility & delivery super-app. Work like a senior full-stack engineer:

1. **Read your skills first.** Before writing any frontend UI, read your `frontend-design` skill. Before producing any documents, read the relevant skill. Don't skip this.
2. **Plan, then build.** At the start of each phase, write a short checklist of what you'll implement, then implement it. Tick items off as you go.
3. **Keep it green.** The app must compile and run at the end of every phase. Never leave the repo in a broken state across a commit.
4. **TypeScript everywhere, strict mode.** No `any` unless justified with a comment. Validate all external input with Zod.
5. **Small, conventional commits.** Use Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`). Commit per milestone, not per phase.
6. **Don't invent secrets.** Use `.env` files and `.env.example`. Never hardcode keys. Never commit `.env`.
7. **Ask when blocked.** If an external account/key is required (Neon, Paystack, Mapbox), implement against the documented interface, add the env var to `.env.example`, and tell me exactly what to provision.
8. **Quality bar:** This product must feel *better* than Uber, Bolt, and inDrive — faster, cleaner, more trustworthy, more delightful. Treat polish as a requirement, not a nice-to-have.

---

## 1. Product context

**Ridon** (working title formerly "SmartRide") is an AI-assisted, multi-modal transportation and delivery platform for African cities, launching in **Kumasi and Accra, Ghana**, then expanding across Africa. It unifies into one web app:

- **Ride-hailing** with **flexible fare bidding** (inDrive-style negotiation)
- **Multi-modal transport**: cars, motorcycles, e-bikes, scooters, city buses
- **Women's Safety Mode** (verified female drivers + advanced safety tooling)
- **Parcel & grocery delivery**
- **Local payments**: Mobile Money, cards, cash, in-app wallet
- **AI features**: smart matching, demand prediction, route optimization, fraud detection

It serves three user types: **Passengers**, **Drivers**, and **Admins**.

The full product spec is summarized across sections 5–13 below. Treat it as the source of truth.

---

## 2. Goals & non-negotiables

**Must-haves**
- Mobile-first, fully responsive web app, installable as a **PWA**.
- Real-time everything: live driver location, ride status, bids, SOS alerts.
- Reliable local payments (Mobile Money first-class, not an afterthought).
- Accessibility: WCAG 2.1 AA, keyboard navigable, proper contrast, screen-reader labels.
- Performance: Lighthouse ≥ 90 on Performance, Accessibility, Best Practices, SEO for public pages.
- Security by default: hashed passwords, JWT with refresh rotation, rate limiting, input validation, CORS locked to known origins.

**Explicitly out of scope for now** (note them in docs as "future"): native mobile apps, full ML model training pipelines (use heuristics + pluggable interfaces instead), live blockchain/crypto payments.

---

## 3. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Language | **TypeScript** (strict) | Frontend + backend + shared packages |
| Frontend | **Next.js 15 (App Router)** + React 19 | Hosted on **Vercel** |
| Styling | **Tailwind CSS** + **shadcn/ui** (Radix) | Design tokens in section 5 |
| Animation | **Framer Motion** | Smooth, purposeful micro-interactions |
| Maps | **Mapbox GL JS** | Geocoding + Directions; Google Maps as fallback adapter |
| Backend | **Node.js + Express** + **Socket.IO** | Hosted on **Render** (persistent service for WebSockets) |
| Database | **Neon (Serverless Postgres)** | Pooled connection |
| ORM | **Drizzle ORM** + **drizzle-kit** | Type-safe schema + migrations |
| Validation | **Zod** | Shared between FE and BE |
| Auth | **JWT** (access + refresh) + **bcrypt** | OTP via SMS provider |
| Payments | **Paystack** (Ghana: MoMo + cards) | Flutterwave as alternative adapter |
| SMS/OTP | **Twilio** (adapter pattern; allow Arkesel/Hubtel for Ghana) | |
| Logging | **pino** | Structured logs |
| Tests | **Vitest** + **Playwright** (e2e smoke) | |
| Tooling | **pnpm** workspaces + **Turborepo**, ESLint, Prettier | npm workspaces acceptable if pnpm unavailable |

---

## 4. Repository & architecture

Create a **monorepo**. The frontend and backend deploy **independently** (Vercel + Render) but share types and the DB layer.

```
ridon/
├─ apps/
│  ├─ web/                 # Next.js frontend  → Vercel
│  └─ api/                 # Express + Socket.IO backend → Render
├─ packages/
│  ├─ db/                  # Drizzle schema, client, migrations (used by api)
│  ├─ shared/              # Zod schemas + shared TS types/enums (used by web & api)
│  └─ config/              # eslint, tsconfig, tailwind presets
├─ .env.example
├─ package.json
├─ pnpm-workspace.yaml
├─ turbo.json
└─ README.md
```

**Architecture rules**
- The **Express API on Render is the single source of truth for data.** All mutations and all real-time traffic go through it.
- The **Next.js app talks to the API over HTTPS (REST) and WSS (Socket.IO).** It imports only `packages/shared` (types/Zod), **not** `packages/db`. The frontend never connects to the database directly.
- `packages/db` is consumed only by `apps/api`.
- Keep a clean layering in the API: `routes → controllers → services → repositories (Drizzle)`. Business logic lives in services, never in route handlers.

```
   Passenger / Driver / Admin (browser, PWA)
                │  REST + WSS
                ▼
        Next.js (Vercel)  ──────────────►  Express + Socket.IO (Render)
                                                   │
                                                   ▼
                                          Neon Postgres (Drizzle)
                                                   │
                        Paystack · Mapbox · Twilio · Push
```

---

## 5. Design system (UI/UX) — make it feel premium

Read your `frontend-design` skill before building UI. The goal is a distinctive, trustworthy, *non-templated* look. Treat the tokens below as a strong starting point; refine into a real design system (`apps/web/styles/tokens.css` + Tailwind theme) and document it in `docs/design-system.md`.

**Brand personality:** confident, modern, safe, energetic. Distinct from competitors' green/black palettes.

**Color tokens (light)**
```
--brand            #5538EE   /* deep violet — primary actions, brand */
--brand-strong     #3F27C4
--go               #19C37D   /* "moving"/success/active driver */
--accent           #FFB020   /* highlights, ratings, energy */
--danger           #F23A4E   /* SOS, errors */
--info             #3B82F6
--ink              #0E1117   /* near-black text */
--muted            #5B6472
--surface          #FFFFFF
--surface-2        #F6F7FB
--border           #E6E8EF
```
**Dark mode**: invert surfaces (`--surface #0E1117`, `--surface-2 #161A23`), keep brand/go/accent vivid, raise text to `#F4F6FB`. Support system + manual toggle.

**Typography**
- Display/headings: **Sora** (or Satoshi) — geometric, characterful.
- Body/UI: **Inter** — neutral, highly legible.
- Use variable fonts, fluid type scale, generous line-height for body.

**Shape & depth**
- Radii: cards `16px`, inputs/buttons `12px`, pills `999px`.
- Soft, layered shadows (no harsh drop shadows). Subtle glassmorphism allowed on the live-map overlays only.
- 8px spacing grid.

**Motion (Framer Motion)**
- Page/route transitions: fade + 8px rise, 180–240ms, ease-out.
- Bottom sheets for ride flow (request → match → trip) with spring physics.
- Driver marker movement interpolated smoothly along the route, never teleporting.
- Respect `prefers-reduced-motion`.

**Signature UI moments to nail**
- A **map-first booking screen** with a draggable bottom sheet (pickup/destination, transport selector, live fare).
- A **bidding screen** showing incoming driver offers as live, sortable cards (Cheapest / Top-rated / Fastest).
- A calm, reassuring **Safety Mode** experience (clear "verified female driver" badges, a persistent SOS affordance, live trip-share link).
- Driver **earnings dashboard** with a heat map and tomorrow's demand forecast.
- Empty states, skeleton loaders, and toasts that feel handcrafted — not default.

---

## 6. Database — Neon + Drizzle (schema & connection)

### 6.1 Connection (in `packages/db`)

Install: `@neondatabase/serverless drizzle-orm ws` and dev dep `drizzle-kit`.

```ts
// packages/db/src/client.ts
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import * as schema from "./schema";

// Render runs Node, so the serverless driver needs a WebSocket constructor.
neonConfig.webSocketConstructor = ws;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const pool = new Pool({ connectionString });
export const db = drizzle(pool, { schema });
export { schema };
export type DB = typeof db;
```

```ts
// packages/db/drizzle.config.ts
import type { Config } from "drizzle-kit";
export default {
  schema: "./src/schema.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
} satisfies Config;
```

Scripts in `packages/db/package.json`:
```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:seed": "tsx src/seed.ts"
  }
}
```

> Use Neon's **pooled** connection string (host contains `-pooler`) for the app. Migrations work on the pooled URL; if you hit issues, run `db:migrate` against the **direct** (non-pooled) URL. Enable the **PostGIS** extension on Neon for production geo queries (see 6.3).

### 6.2 Schema (`packages/db/src/schema.ts`)

Implement at least the following. Use UUID PKs, timezone-aware timestamps, and `numeric(10,2)` for money. Add `index()`/`uniqueIndex()` where noted.

```ts
import {
  pgTable, pgEnum, uuid, varchar, text, boolean, timestamp,
  integer, numeric, doublePrecision, jsonb, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ---------- enums ---------- */
export const userRole       = pgEnum("user_role", ["passenger", "driver", "admin"]);
export const genderEnum     = pgEnum("gender", ["male", "female", "other", "unspecified"]);
export const vehicleType    = pgEnum("vehicle_type", [
  "car_economy", "car_comfort", "car_premium", "car_xl",
  "motorcycle", "ebike", "scooter",
]);
export const rideStatus     = pgEnum("ride_status", [
  "requested", "bidding", "accepted", "arriving",
  "in_progress", "completed", "cancelled", "no_drivers",
]);
export const bidStatus      = pgEnum("bid_status", ["pending", "accepted", "rejected", "withdrawn"]);
export const payMethod      = pgEnum("pay_method", ["momo", "card", "cash", "wallet"]);
export const payStatus      = pgEnum("pay_status", ["pending", "succeeded", "failed", "refunded"]);
export const txnType        = pgEnum("txn_type", ["credit", "debit"]);
export const deliveryStatus = pgEnum("delivery_status", [
  "requested", "accepted", "picked_up", "in_transit", "delivered", "cancelled",
]);
export const verifyStatus   = pgEnum("verify_status", ["pending", "approved", "rejected"]);
export const subStatus      = pgEnum("sub_status", ["active", "expired", "cancelled"]);

/* ---------- users ---------- */
export const users = pgTable("users", {
  id:              uuid("id").primaryKey().defaultRandom(),
  email:           varchar("email", { length: 255 }),
  phone:           varchar("phone", { length: 20 }).notNull(),
  passwordHash:    text("password_hash").notNull(),
  fullName:        varchar("full_name", { length: 120 }).notNull(),
  role:            userRole("role").notNull().default("passenger"),
  gender:          genderEnum("gender").notNull().default("unspecified"),
  profilePhotoUrl: text("profile_photo_url"),
  isPhoneVerified: boolean("is_phone_verified").notNull().default(false),
  isActive:        boolean("is_active").notNull().default(true),
  createdAt:       timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:       timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  phoneIdx: uniqueIndex("users_phone_idx").on(t.phone),
  emailIdx: uniqueIndex("users_email_idx").on(t.email),
}));

/* ---------- driver profiles ---------- */
export const driverProfiles = pgTable("driver_profiles", {
  userId:               uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  licenseNumber:        varchar("license_number", { length: 60 }),
  licenseVerified:      verifyStatus("license_verified").notNull().default("pending"),
  backgroundCheck:      verifyStatus("background_check").notNull().default("pending"),
  faceVerified:         boolean("face_verified").notNull().default(false),
  isFemaleSafetyDriver: boolean("is_female_safety_driver").notNull().default(false),
  rating:               numeric("rating", { precision: 3, scale: 2 }).notNull().default("5.00"),
  totalTrips:           integer("total_trips").notNull().default(0),
  isOnline:             boolean("is_online").notNull().default(false),
  currentLat:           doublePrecision("current_lat"),
  currentLng:           doublePrecision("current_lng"),
  headingTo:            varchar("heading_to", { length: 120 }), // for smart matching
  lastSeenAt:           timestamp("last_seen_at", { withTimezone: true }),
}, (t) => ({
  onlineIdx: index("driver_online_idx").on(t.isOnline),
}));

/* ---------- vehicles ---------- */
export const vehicles = pgTable("vehicles", {
  id:                uuid("id").primaryKey().defaultRandom(),
  driverId:          uuid("driver_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type:              vehicleType("type").notNull(),
  make:              varchar("make", { length: 60 }),
  model:             varchar("model", { length: 60 }),
  color:             varchar("color", { length: 30 }),
  plateNumber:       varchar("plate_number", { length: 20 }).notNull(),
  capacity:          integer("capacity").notNull().default(4),
  documentsVerified: verifyStatus("documents_verified").notNull().default("pending"),
  isActive:          boolean("is_active").notNull().default(true),
  createdAt:         timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- rides ---------- */
export const rides = pgTable("rides", {
  id:            uuid("id").primaryKey().defaultRandom(),
  passengerId:   uuid("passenger_id").notNull().references(() => users.id),
  driverId:      uuid("driver_id").references(() => users.id),
  vehicleId:     uuid("vehicle_id").references(() => vehicles.id),
  transportType: vehicleType("transport_type").notNull(),
  status:        rideStatus("status").notNull().default("requested"),
  safetyMode:    boolean("safety_mode").notNull().default(false),

  pickupLat:     doublePrecision("pickup_lat").notNull(),
  pickupLng:     doublePrecision("pickup_lng").notNull(),
  pickupAddress: text("pickup_address").notNull(),
  dropoffLat:    doublePrecision("dropoff_lat").notNull(),
  dropoffLng:    doublePrecision("dropoff_lng").notNull(),
  dropoffAddress:text("dropoff_address").notNull(),

  distanceKm:    numeric("distance_km", { precision: 8, scale: 2 }),
  suggestedFare: numeric("suggested_fare", { precision: 10, scale: 2 }),
  passengerOffer:numeric("passenger_offer", { precision: 10, scale: 2 }),
  finalFare:     numeric("final_fare", { precision: 10, scale: 2 }),
  currency:      varchar("currency", { length: 3 }).notNull().default("GHS"),

  requestedAt:   timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt:    timestamp("accepted_at", { withTimezone: true }),
  startedAt:     timestamp("started_at", { withTimezone: true }),
  completedAt:   timestamp("completed_at", { withTimezone: true }),
  cancelledAt:   timestamp("cancelled_at", { withTimezone: true }),
  cancelReason:  text("cancel_reason"),
}, (t) => ({
  passengerIdx: index("rides_passenger_idx").on(t.passengerId),
  driverIdx:    index("rides_driver_idx").on(t.driverId),
  statusIdx:    index("rides_status_idx").on(t.status),
}));

/* ---------- ride bids (inDrive-style) ---------- */
export const rideBids = pgTable("ride_bids", {
  id:         uuid("id").primaryKey().defaultRandom(),
  rideId:     uuid("ride_id").notNull().references(() => rides.id, { onDelete: "cascade" }),
  driverId:   uuid("driver_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amount:     numeric("amount", { precision: 10, scale: 2 }).notNull(),
  etaMinutes: integer("eta_minutes"),
  status:     bidStatus("status").notNull().default("pending"),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  rideIdx: index("bids_ride_idx").on(t.rideId),
}));

/* ---------- ratings ---------- */
export const ratings = pgTable("ratings", {
  id:        uuid("id").primaryKey().defaultRandom(),
  rideId:    uuid("ride_id").notNull().references(() => rides.id, { onDelete: "cascade" }),
  raterId:   uuid("rater_id").notNull().references(() => users.id),
  rateeId:   uuid("ratee_id").notNull().references(() => users.id),
  score:     integer("score").notNull(), // 1..5
  comment:   text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- payments ---------- */
export const payments = pgTable("payments", {
  id:                uuid("id").primaryKey().defaultRandom(),
  rideId:            uuid("ride_id").references(() => rides.id),
  userId:            uuid("user_id").notNull().references(() => users.id),
  amount:            numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency:          varchar("currency", { length: 3 }).notNull().default("GHS"),
  method:            payMethod("method").notNull(),
  status:            payStatus("status").notNull().default("pending"),
  providerReference: varchar("provider_reference", { length: 120 }),
  createdAt:         timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- wallets ---------- */
export const wallets = pgTable("wallets", {
  userId:   uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  balance:  numeric("balance", { precision: 12, scale: 2 }).notNull().default("0.00"),
  currency: varchar("currency", { length: 3 }).notNull().default("GHS"),
});

export const walletTxns = pgTable("wallet_txns", {
  id:           uuid("id").primaryKey().defaultRandom(),
  userId:       uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amount:       numeric("amount", { precision: 12, scale: 2 }).notNull(),
  type:         txnType("type").notNull(),
  reference:    varchar("reference", { length: 120 }),
  balanceAfter: numeric("balance_after", { precision: 12, scale: 2 }).notNull(),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- deliveries (parcel + grocery) ---------- */
export const deliveries = pgTable("deliveries", {
  id:               uuid("id").primaryKey().defaultRandom(),
  senderId:         uuid("sender_id").notNull().references(() => users.id),
  driverId:         uuid("driver_id").references(() => users.id),
  category:         varchar("category", { length: 40 }).notNull(), // parcel | grocery | medicine | electronics ...
  status:           deliveryStatus("status").notNull().default("requested"),
  pickupLat:        doublePrecision("pickup_lat").notNull(),
  pickupLng:        doublePrecision("pickup_lng").notNull(),
  pickupAddress:    text("pickup_address").notNull(),
  dropoffLat:       doublePrecision("dropoff_lat").notNull(),
  dropoffLng:       doublePrecision("dropoff_lng").notNull(),
  dropoffAddress:   text("dropoff_address").notNull(),
  receiverName:     varchar("receiver_name", { length: 120 }),
  receiverPhone:    varchar("receiver_phone", { length: 20 }),
  confirmationCode: varchar("confirmation_code", { length: 8 }),
  fare:             numeric("fare", { precision: 10, scale: 2 }),
  createdAt:        timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- safety ---------- */
export const trustedContacts = pgTable("trusted_contacts", {
  id:           uuid("id").primaryKey().defaultRandom(),
  userId:       uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name:         varchar("name", { length: 120 }).notNull(),
  phone:        varchar("phone", { length: 20 }).notNull(),
  relationship: varchar("relationship", { length: 40 }),
});

export const safetyEvents = pgTable("safety_events", {
  id:        uuid("id").primaryKey().defaultRandom(),
  rideId:    uuid("ride_id").references(() => rides.id),
  userId:    uuid("user_id").notNull().references(() => users.id),
  type:      varchar("type", { length: 40 }).notNull(), // sos | route_deviation | unexpected_stop
  lat:       doublePrecision("lat"),
  lng:       doublePrecision("lng"),
  metadata:  jsonb("metadata"),
  resolved:  boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- driver subscriptions (revenue model) ---------- */
export const subscriptions = pgTable("subscriptions", {
  id:        uuid("id").primaryKey().defaultRandom(),
  driverId:  uuid("driver_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  plan:      varchar("plan", { length: 40 }).notNull(),
  status:    subStatus("status").notNull().default("active"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
  endDate:   timestamp("end_date", { withTimezone: true }),
});

/* ---------- notifications ---------- */
export const notifications = pgTable("notifications", {
  id:        uuid("id").primaryKey().defaultRandom(),
  userId:    uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title:     varchar("title", { length: 140 }).notNull(),
  body:      text("body"),
  type:      varchar("type", { length: 40 }),
  isRead:    boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- relations (add as needed) ---------- */
export const usersRelations = relations(users, ({ one, many }) => ({
  driverProfile: one(driverProfiles, { fields: [users.id], references: [driverProfiles.userId] }),
  wallet:        one(wallets, { fields: [users.id], references: [wallets.userId] }),
  ridesAsPassenger: many(rides),
}));
```

Also create `packages/db/src/seed.ts` to insert demo data: a few passengers, verified drivers (incl. female-safety drivers) with vehicles, sample rides, and an admin.

### 6.3 Production geo (note in DATABASE.md)
For MVP, compute nearby drivers with the haversine formula in SQL/JS. For production, enable PostGIS on Neon (`CREATE EXTENSION IF NOT EXISTS postgis;`), add `geography(Point,4326)` columns + GIST indexes, and use `ST_DWithin` for radius queries. Keep the `currentLat/currentLng` columns as the simple path and add PostGIS in Phase 3.

---

## 7. Backend API design (REST + WebSocket)

Base URL: `/api/v1`. JSON only. All responses: `{ data }` on success, `{ error: { code, message, details? } }` on failure. Use proper HTTP status codes. Apply rate limiting, helmet, and CORS (allow the Vercel origin only).

### REST endpoints (implement progressively per phase)

**Auth**
- `POST /auth/register` — passenger or driver (role in body)
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/otp/request` · `POST /auth/otp/verify`
- `GET  /auth/me`

**Users / profiles**
- `GET/PATCH /users/me`
- `POST /users/me/trusted-contacts` · `GET/DELETE /users/me/trusted-contacts/:id`

**Drivers**
- `POST /drivers/onboard` (license, docs, vehicle)
- `PATCH /drivers/status` (online/offline)
- `PATCH /drivers/location` (also pushed via WS)
- `GET  /drivers/earnings` · `GET /drivers/heatmap` · `GET /drivers/forecast`

**Rides**
- `POST /rides/quote` (distance + suggested fare)
- `POST /rides` (create request; optional `passengerOffer` to start bidding)
- `GET  /rides/:id` · `GET /rides` (history, paginated)
- `POST /rides/:id/bids` (driver places/updates bid)
- `GET  /rides/:id/bids` (passenger lists bids)
- `POST /rides/:id/accept-bid` (passenger accepts a driver/bid)
- `POST /rides/:id/cancel`
- `POST /rides/:id/start` · `POST /rides/:id/complete` (driver)
- `POST /rides/:id/rate`

**Payments / wallet**
- `POST /payments/initialize` (Paystack: MoMo/card) · `POST /payments/webhook` (verify signature)
- `GET  /wallet` · `POST /wallet/topup` · `GET /wallet/transactions`

**Delivery**
- `POST /deliveries` · `GET /deliveries/:id` · `POST /deliveries/:id/confirm`

**Safety**
- `POST /safety/sos` · `POST /safety/events` · `GET /rides/:id/share` (public live-share token)

**Admin**
- `GET /admin/rides/live` · `GET /admin/drivers` · `PATCH /admin/drivers/:id/verify`
- `GET /admin/users` · `GET /admin/metrics` · `GET /admin/complaints`

### WebSocket (Socket.IO) events
- Auth via JWT on connect.
- Rooms: `ride:{rideId}`, `driver:{driverId}`, `passenger:{passengerId}`, `admin`.
- Server → client: `ride:bid_received`, `ride:status_changed`, `ride:driver_location`, `driver:new_request`, `safety:alert`.
- Client → server: `driver:location_update`, `ride:join`, `ride:leave`.

---

## 8. Frontend app structure & key screens

Next.js App Router with route groups for the three personas. PWA via a manifest + service worker (Workbox or next-pwa). Use server components for static/SEO pages; client components for interactive map/real-time views.

```
apps/web/app/
├─ (marketing)/                # landing, how-it-works, safety, drivers, pricing, about
├─ (auth)/login, /register, /onboard-driver
├─ (passenger)/
│  ├─ home/                    # map-first booking + bottom sheet
│  ├─ ride/[id]/               # bidding → trip tracking → receipt
│  ├─ deliveries/, /wallet/, /trips/, /safety/
├─ (driver)/
│  ├─ dashboard/               # earnings, heatmap, forecast
│  ├─ requests/                # incoming requests + bidding
│  └─ trip/[id]/
└─ (admin)/dashboard/, /drivers/, /rides/, /users/
```

**Key screens to deliver (with the polish from section 5):**
1. **Landing page** — crisp value prop, safety + bidding highlighted, app-install CTA.
2. **Passenger booking** — Mapbox map, pickup/destination autocomplete, transport-type selector (car/moto/ebike/scooter/bus), live quote, "Set your fare" toggle.
3. **Bidding** — live driver offer cards with sort filters; one-tap accept.
4. **Trip tracking** — animated driver marker, ETA, driver/vehicle card, SOS button, share-trip, Safety Mode badge when on.
5. **Wallet** — balance, top-up via MoMo, transaction list.
6. **Driver dashboard** — today's earnings, heat map, demand forecast, online/offline toggle, incoming-request modal with bid input.
7. **Admin** — live rides map, driver verification queue, metrics tiles.

---

## 9. Authentication & security
- Passwords hashed with bcrypt (cost ≥ 12). JWT access (~15 min) + refresh (~30 days, rotating, stored hashed). Phone OTP for verification via the SMS adapter.
- Authorization middleware enforcing roles (`passenger`/`driver`/`admin`).
- Validate every request body/params/query with Zod (shared schemas from `packages/shared`).
- helmet, CORS allowlist, rate limiting (esp. on auth + OTP), request-id logging, centralized error handler that never leaks stack traces in production.
- Store the live-trip-share token as a short-lived signed token; the public share page is read-only.

---

## 10. Payments (Paystack / Mobile Money)
- Use **Paystack** for Ghana: support **Mobile Money** (MTN, Vodafone/Telecel, AirtelTigo) and **cards**. Build a `PaymentProvider` interface so Flutterwave can be swapped in.
- Flow: `initialize` → redirect/charge → **webhook** verifies signature and updates `payments` + credits wallet/marks ride paid. Never trust the client to confirm payment — only the verified webhook.
- Cash rides: mark `method: cash`, settle commission against driver wallet.

---

## 11. Maps & geo
- **Mapbox GL JS** for the map, **Mapbox Geocoding** for address autocomplete, **Directions API** for route + distance/ETA. Wrap in a `MapsProvider` interface (Google Maps adapter optional).
- Compute `suggestedFare = base + perKm·distance + perMin·duration + surge`. Make surge a pluggable function (heuristic now, AI later).

---

## 12. Real-time engine (Socket.IO on Render)
- Drivers emit location every few seconds while online/on-trip → server relays to the relevant `ride:` room.
- New ride requests fan out to eligible nearby drivers (`driver:new_request`) within a radius; collect bids; passenger sees `ride:bid_received` live.
- **Smart matching (heuristic, pluggable):** rank drivers by distance, rating, vehicle match, and `headingTo` direction. Encapsulate in `MatchingService.rankDrivers()` so an AI model can replace the heuristic later.
- **Safety monitoring:** server-side check for route deviation / unexpected long stops → emit `safety:alert` and prompt the passenger ("Your vehicle stopped outside the planned route. Are you safe?").

---

## 13. Phased delivery plan

Build in this order. Keep the app deployable at the end of each phase.

**Phase 0 — Foundations**
- Monorepo scaffold (pnpm + Turborepo), ESLint/Prettier/tsconfig, Tailwind + shadcn/ui + design tokens, dark mode.
- `packages/db` with schema, client, migrations, seed. `packages/shared` with Zod + enums.
- Express skeleton (helmet, CORS, pino, error handler, health check) + Socket.IO bootstrap.
- Auth (register/login/refresh/OTP/me). Landing page + auth pages.

**Phase 1 — MVP (mirrors spec Phase 1)**
- Passenger + driver registration/onboarding, profiles, vehicle.
- Map-first booking, ride quote, ride request, **basic matching**, accept, live tracking, complete, ratings.
- Wallet + Paystack (MoMo/card) + cash.
- Minimal admin (live rides, driver verification, metrics).

**Phase 2 — Differentiation (spec Phase 2)**
- **Fare bidding** end-to-end. **Women's Safety Mode** (verified female drivers, SOS, trusted contacts, trip-share, deviation alerts).
- Mobile Money polish, **parcel + grocery delivery**, driver analytics (earnings, heat map, forecast — heuristic).

**Phase 3 — Smart mobility ecosystem (spec Phase 3)**
- Bus routes + bike/scooter rentals (QR unlock, pay-per-minute), multi-modal journey planner.
- AI demand prediction, AI route optimization, AI fraud detection (start heuristic; expose interfaces). PostGIS geo. Corporate/business accounts. Driver subscriptions.

---

## 14. Documentation deliverables (required)

Create real, helpful docs — not placeholders.

- **`README.md`** (root): what Ridon is, feature highlights, architecture diagram, monorepo layout, prerequisites, **step-by-step local setup**, env var table, how to run web + api + db, how to run tests, deployment summary, screenshots/GIFs once UI exists.
- **`docs/ARCHITECTURE.md`**: system diagram, request/real-time flows, layering, design decisions, trade-offs.
- **`docs/DATABASE.md`**: ERD (Mermaid), table-by-table reference, migration + seed instructions, Neon setup, pooled vs direct connection, PostGIS note.
- **`docs/API.md`**: every REST endpoint (method, path, auth, request/response examples) + all WebSocket events.
- **`docs/DEPLOYMENT.md`**: Vercel (frontend) + Render (backend) + Neon (db) — exact steps, env vars per platform, CORS, webhook URLs.
- **`docs/design-system.md`**: tokens, typography, components, motion principles, accessibility.
- **`CONTRIBUTING.md`** + **`.env.example`** (every variable, with comments).

Add Mermaid diagrams where they aid understanding.

---

## 15. Environment variables

Provide `.env.example` files. At minimum:

**`apps/api/.env`**
```
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://...-pooler.<region>.aws.neon.tech/ridon?sslmode=require
JWT_ACCESS_SECRET=change-me
JWT_REFRESH_SECRET=change-me
CORS_ORIGIN=http://localhost:3000
PAYSTACK_SECRET_KEY=
PAYSTACK_WEBHOOK_SECRET=
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM=
MAPBOX_SERVER_TOKEN=
```

**`apps/web/.env.local`**
```
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_WS_URL=http://localhost:4000
NEXT_PUBLIC_MAPBOX_TOKEN=
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=
```

Validate env at boot with Zod; fail fast if required vars are missing.

---

## 16. Deployment (Vercel + Render + Neon)

Document and configure all three. The frontend and backend deploy independently from the monorepo.

**Neon (database)**
1. Create a Neon project; pick the region with the lowest latency to Ghana (currently EU regions, e.g. `eu-central`/`eu-west`).
2. Copy the **pooled** connection string → set as `DATABASE_URL` locally and on Render.
3. Run `pnpm --filter @ridon/db db:migrate` then `db:seed`.

**Render (backend — `apps/api`)**
- New **Web Service**, root directory `apps/api` (or build the workspace and start `apps/api`).
- Build: `pnpm install && pnpm --filter @ridon/api build`. Start: `node dist/index.js`.
- Set env vars from `apps/api/.env`. Render supports WebSockets natively (good for Socket.IO).
- Note: free tier sleeps on inactivity — recommend a paid instance for production. Set Paystack webhook URL to `https://<render-app>/api/v1/payments/webhook`.

**Vercel (frontend — `apps/web`)**
- Import repo, set **Root Directory** to `apps/web`, framework auto-detected (Next.js).
- Set `NEXT_PUBLIC_*` env vars (point `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_WS_URL` at the Render URL).
- After deploy, add the Vercel domain to the backend `CORS_ORIGIN`.

---

## 17. Testing & quality
- **Vitest** unit tests for fare calculation, matching ranking, auth, payment webhook verification, wallet math.
- **Playwright** smoke e2e: register → book → (mock) match → complete; driver bid flow.
- ESLint + Prettier clean. CI (GitHub Actions): typecheck, lint, test on PR.
- Seed script must produce a fully clickable demo.

## 18. Definition of Done (overall)
- All three apps run locally with one documented setup path and deploy to Vercel/Render/Neon.
- MVP user journeys work end-to-end with real-time updates and at least one working payment path (MoMo via Paystack test mode).
- Lighthouse ≥ 90 on public pages; WCAG AA on core flows.
- README + `/docs` complete and accurate. `.env.example` covers every variable.
- The UI feels genuinely premium: smooth transitions, thoughtful empty/loading/error states, mobile-first, installable as a PWA.

---

**Start now with Phase 0.** Post your plan checklist, scaffold the monorepo, set up `packages/db` and `packages/shared`, then implement auth and the landing page. Keep me updated at each milestone and tell me which env vars/accounts to provision.
