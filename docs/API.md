# API reference

Base URL: `/api/v1` · JSON only.

**Envelopes (spec §7)**
- Success: `{ "data": ... }`
- Error: `{ "error": { "code": string, "message": string, "details"?: unknown } }`

**Auth:** `Authorization: Bearer <accessToken>`. Access tokens ~15 min; refresh tokens rotate (~30 days, stored hashed).

**Hardening:** helmet, CORS allowlist (`CORS_ORIGIN`), rate limiting (tight on auth/OTP), request-id logging, centralized error handler (no stack traces in prod).

---

## Implemented (Phase 0)

### `GET /health`
Liveness probe. → `{ data: { status: "ok", ts } }`

### `POST /auth/register`
Body (`registerSchema`): `fullName`, `phone`, `password`, `role` (`passenger`|`driver`), optional `email`, `gender`.
→ `201 { data: { user, accessToken, refreshToken } }`

```bash
curl -X POST localhost:4000/api/v1/auth/register \
  -H 'content-type: application/json' \
  -d '{"fullName":"Kojo T","phone":"+233200000099","password":"Password123!","role":"passenger"}'
```

### `POST /auth/login`
Body: `identifier` (phone or email), `password`. → `{ data: { user, accessToken, refreshToken } }`

### `POST /auth/refresh`
Body: `refreshToken`. Revokes the presented token, returns a fresh pair. → `{ data: { user, accessToken, refreshToken } }`

### `POST /auth/logout`
Body: `refreshToken`. Revokes it. → `{ data: { ok: true } }`

### `POST /auth/otp/request`
Body: `phone`. Sends a 6-digit code (logged to console in dev). → `{ data: { ok: true } }`

### `POST /auth/otp/verify`
Body: `phone`, `code`. Marks the phone verified. → `{ data: { ok: true } }`

### `GET /auth/me`  _(auth required)_
→ `{ data: { user } }`

---

## Planned (Phase 1–3)

> Documented as built. Shapes are defined in `@ridon/shared`.

**Users/profiles:** `GET/PATCH /users/me`, `POST/GET/DELETE /users/me/trusted-contacts`.
**Drivers:** `POST /drivers/onboard`, `PATCH /drivers/status`, `PATCH /drivers/location`, `GET /drivers/earnings|heatmap|forecast`.
**Rides:** `POST /rides/quote`, `POST /rides`, `GET /rides[/:id]`, `POST /rides/:id/bids`, `GET /rides/:id/bids`, `POST /rides/:id/accept-bid|cancel|start|complete|rate`.
**Payments/wallet:** `POST /payments/initialize`, `POST /payments/webhook`, `GET /wallet`, `POST /wallet/topup`, `GET /wallet/transactions`.
**Delivery:** `POST /deliveries`, `GET /deliveries[/:id]`, `POST /deliveries/:id/accept|status|confirm|cancel`.
**Safety:** `POST /safety/sos`, `POST/GET /safety/events`, `POST /safety/events/:id/resolve`, `GET /rides/:id/share`, `GET /rides/share/:token` _(public)_.
**Subscriptions (driver):** `GET /subscriptions/plans`, `GET /subscriptions/me`, `POST /subscriptions`, `POST /subscriptions/:id/cancel`. Paid plans lower the commission cut and are charged from the driver's wallet.
**Rentals (micromobility):** `GET /rentals/vehicles?lat&lng&radiusKm`, `POST /rentals/unlock` (QR code), `GET /rentals[/:id]`, `POST /rentals/:id/end`. Pay-per-minute, settled from the wallet on end.
**Transit / journey planner:** `GET /transit/routes[/:id]`, `GET /transit/journey?fromLat&fromLng&toLat&toLng` → multi-modal options (ride / rental / bus), fastest-first.
**Intelligence (AI, heuristic):** `GET /intelligence/demand?lat&lng` (demand + suggested surge), `POST /intelligence/route/optimize` (multi-stop ordering), `POST /intelligence/fraud/score` _(admin)_. Demand surge is wired into ride quotes.
**Corporate accounts:** `POST/GET /organizations`, `GET /organizations/:id`, `POST/DELETE /organizations/:id/members[/:userId]`, `POST /organizations/:id/rides/:rideId` (bill a completed ride), `GET /organizations/:id/statement?from&to`. Member roles: owner/admin/member.
**Admin:** `GET /admin/rides/live|drivers|users|metrics|complaints`, `PATCH /admin/drivers/:id/verify`.

---

## WebSocket (Socket.IO)

Connect with JWT: `io(WS_URL, { auth: { token } })`.

**Rooms:** `ride:{rideId}`, `driver:{driverId}`, `passenger:{passengerId}`, `admin`.

| Direction | Event | Payload |
|---|---|---|
| C→S | `ride:join` / `ride:leave` | `rideId` |
| C→S | `driver:location_update` | `{ rideId?, lat, lng }` |
| S→C | `ride:driver_location` | `{ driverId, lat, lng }` |
| S→C | `ride:bid_received` | bid object _(Phase 2)_ |
| S→C | `ride:status_changed` | `{ rideId, status }` _(Phase 1)_ |
| S→C | `driver:new_request` | ride request _(Phase 1)_ |
| S→C | `safety:alert` | `{ rideId, type, lat?, lng?, at }` _(Phase 2)_ |
| S→C | `driver:new_delivery` | delivery request _(Phase 2)_ |
| S→C | `delivery:status_changed` | `{ deliveryId, status }` _(Phase 2)_ |
