# Architecture

## System overview

```mermaid
flowchart TD
  subgraph Client["Browser / PWA"]
    P[Passenger]
    D[Driver]
    A[Admin]
  end
  Client -->|REST /api/v1| WEB
  Client -->|WSS Socket.IO| API
  WEB[Next.js 15 · Vercel] -->|REST + WSS| API[Express + Socket.IO · Render]
  API --> DB[(Neon Postgres · Drizzle)]
  API --> PAY[Paystack]
  API --> MAP[Mapbox]
  API --> SMS[Twilio / Arkesel / Hubtel]
```

## Principles

1. **API is the single source of truth.** All mutations and all real-time traffic go through the Express service. The frontend never touches the database.
2. **Shared contracts, not shared internals.** `@ridon/shared` (Zod + enums) is imported by both `web` and `api`. `@ridon/db` is imported **only** by `api`.
3. **Layered API:** `routes → controllers → services → repositories`. Business logic lives in services; route handlers stay thin; DB access is isolated in repositories.
4. **Pluggable externals.** SMS, payments, and maps sit behind interfaces/adapters so providers can be swapped (Twilio→Arkesel, Paystack→Flutterwave, Mapbox→Google).

## Request flow (auth example)

```mermaid
sequenceDiagram
  participant W as Web
  participant R as Route (/auth/login)
  participant C as Controller
  participant S as authService
  participant Repo as authRepository
  participant DB as Postgres
  W->>R: POST /auth/login (Zod-validated)
  R->>C: login(req)
  C->>S: login(input)
  S->>Repo: findByIdentifier()
  Repo->>DB: SELECT user
  S->>S: verify bcrypt, sign JWT, store hashed refresh
  S-->>C: { user, accessToken, refreshToken }
  C-->>W: 200 { data }
```

## Real-time (Socket.IO)

- JWT verified on connect (`io.use`).
- Rooms: `ride:{rideId}`, `driver:{driverId}`, `passenger:{passengerId}`, `admin`.
- Server→client: `ride:bid_received`, `ride:status_changed`, `ride:driver_location`, `driver:new_request`, `safety:alert`.
- Client→server: `driver:location_update`, `ride:join`, `ride:leave`.

## Key decisions & trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| Separate Vercel + Render deploys | Vercel can't hold persistent WebSocket connections; Render can | Two deploy targets, CORS config |
| Neon serverless + `ws` driver | Postgres that scales to zero, cheap to start | Cold starts on free tier |
| Refresh tokens hashed + rotating | Limits blast radius if DB leaks; revocation possible | Extra table + lookup per refresh |
| PostGIS generated `geog` + GIST | Indexed `ST_DWithin` radius queries; auto-synced from lat/lng, no app writes | Requires the PostGIS extension; haversine kept as fallback |
| Heuristic AI behind interfaces | Deliver value immediately, swap models later | Heuristics need tuning |

## Phasing

- **Phase 0 (done):** foundations — monorepo, design system, DB, auth, landing.
- **Phase 1:** booking, matching, tracking, ratings, wallet + Paystack, minimal admin.
- **Phase 2:** fare bidding, Women's Safety Mode, delivery, driver analytics.
- **Phase 3:** buses + rentals, multi-modal planner, AI (demand/route/fraud), PostGIS, subscriptions.
