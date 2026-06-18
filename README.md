# Ridon

> **Move freely. Ride safely.**
> Ridon is an AI-assisted, multi-modal **mobility & delivery super-app** for African cities — launching in **Kumasi and Accra, Ghana**. It unifies ride-hailing with **flexible fare bidding**, multi-modal transport (cars, motorcycles, e-bikes, scooters, buses), a **Women's Safety Mode**, parcel & grocery delivery, and **local payments** (Mobile Money first).

---

## ✨ Feature highlights

| | |
|---|---|
| 🛺 **Multi-modal** | Cars (economy → premium → XL), motorcycles, e-bikes, scooters, city buses |
| 💸 **Fair fares** | inDrive-style bidding — passengers set a price, drivers bid, sort by cheapest / top-rated / fastest |
| 🛡️ **Women's Safety Mode** | Verified female drivers, persistent SOS, live trip-share, route-deviation alerts |
| 📦 **Delivery** | Parcels & groceries with confirmation codes |
| 📱 **Local payments** | Mobile Money (MTN, Telecel, AirtelTigo), cards, cash, in-app wallet |
| 🧠 **AI (pluggable)** | Smart matching, demand forecast, route optimization, fraud detection — heuristics now, model-swappable later |

## 🏗️ Architecture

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

- The **Express API (Render)** is the single source of truth for data and real-time traffic.
- The **Next.js app (Vercel)** talks to the API over HTTPS (REST) + WSS (Socket.IO). It imports only `@ridon/shared` — never the DB.
- Clean API layering: `routes → controllers → services → repositories (Drizzle)`.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## 📦 Monorepo layout

```
ridon/
├─ apps/
│  ├─ web/        # Next.js 15 frontend  → Vercel
│  └─ api/        # Express + Socket.IO   → Render
├─ packages/
│  ├─ db/         # Drizzle schema, client, migrations, seed
│  ├─ shared/     # Zod schemas + shared enums/types (FE + BE)
│  └─ config/     # tsconfig / eslint / prettier / tailwind presets
└─ docs/
```

## ✅ Prerequisites

- **Node ≥ 20**, **pnpm ≥ 9** (`npm i -g pnpm`)
- A **Neon** Postgres database (free tier works)

## 🚀 Local setup

```bash
# 1. install
pnpm install

# 2. configure env
cp apps/api/.env.example apps/api/.env       # set DATABASE_URL + JWT secrets
cp apps/web/.env.example apps/web/.env.local

# 3. database: generate + apply migrations, then seed demo data
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 4. run everything (turbo runs web + api together)
pnpm dev
```

- Web → http://localhost:3000
- API → http://localhost:4000  (health: `/api/v1/health`)

**Demo logins** (after `db:seed`) — password `Password123!`:
`+233200000010` (passenger) · `+233200000020` (driver) · `+233200000001` (admin)

## 🔑 Environment variables

Full table in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Reference file: [`.env.example`](.env.example).

| Var | App | Purpose |
|---|---|---|
| `DATABASE_URL` | api | Neon **pooled** connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | api | Token signing (≥16 chars) |
| `CORS_ORIGIN` | api | Allowlisted frontend origin(s) |
| `SMS_PROVIDER` | api | `console` (dev) · `twilio` · `arkesel` · `hubtel` |
| `PAYSTACK_SECRET_KEY` | api | Payments (Phase 1) |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WS_URL` | web | Points the app at the API |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | web | Map + geocoding (Phase 1) |

## 🧪 Tests & quality

```bash
pnpm typecheck   # strict TS across the monorepo
pnpm lint
pnpm test        # Vitest (unit)
```

## ☁️ Deployment

Vercel (web) + Render (api) + Neon (db), deployed independently from the monorepo. Step-by-step in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## 📚 Docs

- [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API](docs/API.md) · [Deployment](docs/DEPLOYMENT.md) · [Design system](docs/design-system.md)
- [Contributing](CONTRIBUTING.md)

## 🗺️ Status

Built phase-by-phase (see the build spec). **Phase 0 (Foundations)** is complete: monorepo, design system + dark mode, DB schema + seed, Express/Socket.IO skeleton, full auth (register/login/refresh/OTP/me), landing + auth pages. Booking, payments, bidding, safety, delivery, and admin land in Phases 1–3.
