# Contributing to Ridon

## Setup
See the [README](README.md#-local-setup). Requires Node ≥ 20 and pnpm ≥ 9.

## Workflow
- Branch off `main`: `feat/…`, `fix/…`, `chore/…`, `docs/…`.
- **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`). Commit per milestone.
- Keep the app green: `pnpm typecheck && pnpm lint && pnpm test` must pass before a PR.
- The repo must compile and run at the end of every change.

## Code standards
- **TypeScript strict everywhere.** No `any` without a justifying comment.
- Validate all external input with **Zod** (shared schemas in `@ridon/shared`).
- API layering: `routes → controllers → services → repositories`. No business logic in route handlers.
- Frontend imports `@ridon/shared` only — never `@ridon/db`.
- Never hardcode secrets. Add new env vars to every relevant `.env.example` with a comment.
- Run `pnpm format` (Prettier) before committing.

## Tests
- Vitest for unit logic (fare calc, matching, auth, webhook verification, wallet math).
- Playwright for e2e smoke (Phase 1+).

## Asking for provisioning
If a feature needs an external account/key (Neon, Paystack, Mapbox, Twilio), implement against the documented interface, add the env var to `.env.example`, and note exactly what to provision in the PR description.
