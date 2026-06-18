# Ridon Design System

Brand personality: **confident, modern, safe, energetic** — deliberately distinct from competitors' green/black palettes. Source of truth: [`apps/web/styles/tokens.css`](../apps/web/styles/tokens.css) + the Tailwind preset in [`packages/config/tailwind/preset.cjs`](../packages/config/tailwind/preset.cjs).

## Color tokens

Stored as RGB channels so Tailwind can apply opacity (`bg-brand/20`). Light → dark is a single `.dark` class swap (system + manual toggle).

| Token | Light | Role |
|---|---|---|
| `--brand` | `#5538EE` | Primary actions, brand (deep violet) |
| `--brand-strong` | `#3F27C4` | Hover/pressed brand |
| `--go` | `#19C37D` | Moving / success / active driver |
| `--accent` | `#FFB020` | Highlights, ratings, energy |
| `--danger` | `#F23A4E` | SOS, errors |
| `--info` | `#3B82F6` | Informational |
| `--ink` | `#0E1117` | Text |
| `--muted` | `#5B6472` | Secondary text |
| `--surface` / `--surface-2` | `#FFFFFF` / `#F6F7FB` | Backgrounds |
| `--border` | `#E6E8EF` | Borders |

Dark mode inverts surfaces (`--surface #0E1117`, `--surface-2 #161A23`), lifts text to `#F4F6FB`, and keeps brand/go/accent vivid.

## Typography

- **Display/headings:** Sora (geometric, characterful) — `font-display`.
- **Body/UI:** Inter (neutral, legible) — `font-sans`.
- Variable fonts via `next/font`. Fluid display scale: `.text-display` (`clamp(2.25rem, 5vw, 4rem)`).

## Shape & depth

- Radii: cards `16px` (`rounded-card`), inputs/buttons `12px` (`rounded-control`), pills `999px` (`rounded-pill`).
- Shadows: soft, layered (`shadow-soft`, `shadow-lift`) — no harsh drops.
- Glassmorphism (`.glass`) reserved for live-map overlays + headers only.
- 8px spacing grid (Tailwind default scale).

## Motion (Framer Motion)

- Entrances: fade + 8px rise, 180–240ms, ease-out (`cubic-bezier(0.16,1,0.3,1)`) — see `<Reveal>`.
- Bottom sheets (ride flow) use spring physics — Phase 1.
- Driver marker interpolates along the route, never teleports — Phase 1.
- **Respects `prefers-reduced-motion`** (global CSS kill-switch in `globals.css`).

## Components (Phase 0)

`Button` (primary/secondary/ghost/danger × sm/md/lg), `Input` + `Label`, `ThemeToggle`, `SiteHeader`, `Reveal`, `ComingSoon`. Built on Tailwind + CVA; Radix/shadcn primitives layer in as flows grow.

## Accessibility (WCAG 2.1 AA target)

- Visible focus rings (`focus-visible:ring-brand`) on all interactive elements.
- Semantic landmarks, labelled controls, `role="alert"` on form errors.
- Color contrast meets AA in both themes; never color-only signaling.
- Keyboard navigable; reduced-motion honored.
