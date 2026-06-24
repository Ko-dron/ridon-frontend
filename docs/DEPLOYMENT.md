# Deployment

Ridon deploys as three independent pieces: **Neon** (database), **Render** (API), **Vercel** (web).

## Environment variables

### API (`backend`)
| Var | Required | Notes |
|---|---|---|
| `NODE_ENV` | ✓ | `production` on Render |
| `PORT` | | Render sets this automatically |
| `DATABASE_URL` | ✓ | Neon **pooled** connection string |
| `JWT_ACCESS_SECRET` | ✓ | ≥16 chars (`openssl rand -base64 32`) |
| `JWT_REFRESH_SECRET` | ✓ | ≥16 chars |
| `ACCESS_TOKEN_TTL` | | default `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | | default `30` |
| `CORS_ORIGIN` | ✓ | Vercel domain(s), comma-separated |
| `PAYSTACK_SECRET_KEY` / `PAYSTACK_WEBHOOK_SECRET` | | Phase 1 payments |
| `SMS_PROVIDER` + `TWILIO_*` | | `console` for dev |
| `MAPBOX_SERVER_TOKEN` | | geocoding/directions |

### Web (`frontend`)
| Var | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✓ | `https://<render-app>/api/v1` |
| `NEXT_PUBLIC_WS_URL` | ✓ | `https://<render-app>` |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | | Phase 1 |

> Map uses Leaflet + OpenStreetMap tiles — no map key required.

## 1. Neon (database)

1. Create a Neon project; region nearest Ghana (EU, e.g. `eu-central`).
2. Copy the **pooled** connection string → `DATABASE_URL` (local + Render).
3. `pnpm --filter @ridon/db db:migrate && pnpm --filter @ridon/db db:seed`.

## 2. Render (API — `backend`)

- New **Web Service** from the repo.
- **Build:** `pnpm install && pnpm --filter @ridon/api build`
- **Start:** `node backend/dist/index.js`  _(or set root dir `backend` and `node dist/index.js`)_
- Set env vars from the API table. Render supports WebSockets natively (good for Socket.IO).
- **Webhook:** set Paystack webhook to `https://<render-app>/api/v1/payments/webhook`.
- ⚠️ Free tier sleeps on inactivity — use a paid instance for production real-time.

## 3. Vercel (web — `frontend`)

- Import the repo, set **Root Directory** = `frontend` (Next.js auto-detected).
- Set `NEXT_PUBLIC_*` vars (point at the Render URL).
- After first deploy, add the Vercel domain to the API `CORS_ORIGIN` and redeploy the API.

## CI

GitHub Actions should run `pnpm typecheck`, `pnpm lint`, `pnpm test` on PRs (see `docs/` and Phase 1 setup).
