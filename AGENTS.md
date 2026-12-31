# AGENTS.md

Noah's Snowcones: a super stripped-down, kid-friendly pretend ecommerce storefront selling $2
snowcones in four flavors (Grape, Tiger's Blood, Lemon Lime, and `????`) with a no-validation fake
credit card checkout. Static React + Vite + TypeScript app hosted publicly on Cloudflare Pages at
`snowcones.nickweseman.com` (no backend, no Cloudflare Access, no secrets).

## Status (as of 2026-12-30)

- **Phase 1 (Initial storefront + Admin Portal):** Built and verified locally (`c9d24b8` + Admin
  Portal/Customer Name commit); pending GitHub remote + Cloudflare Pages +
  `snowcones.nickweseman.com` custom domain setup.
- **Tests:** `npm test` **8/8** (`tests/cart.test.ts` + `tests/orders.test.ts`), `npm run typecheck`,
  and `npm run build` pass. End-to-end shop, Customer Name + fake checkout, and Admin Portal
  (prep counts + Mark Made toggle) verified in built-in Chromium (`http://127.0.0.1:4173`, zero
  console errors); not yet tested in Nick's Edge or iPad Safari.
- **Deploy path:** Push to `master` = auto-deploy on Cloudflare Pages (`npm run build` -> `dist`).
  Rollback via Cloudflare Pages deployments or `git revert` on `master`.

## Where work picks up next

1. Connect the GitHub repo to Cloudflare Pages and attach custom domain `snowcones.nickweseman.com`.
2. Replace the placeholder `????` flavor in `src/flavors.ts` once Nick provides the 4th flavor name.

## Layout

- `index.html`: App shell and favicon (`/icon.svg`).
- `public/_headers`: `no-cache` for HTML, `immutable` for `/assets/*`.
- `public/icon.svg`: Snowcone SVG icon.
- `src/flavors.ts`: Single source of truth for `SNOWCONE_PRICE` ($2) and `FLAVORS` (update the 4th
  flavor here).
- `src/cart.ts`: Pure cart math and no-validation `createFakeOrder`.
- `src/orders.ts`: Order builder, `localStorage` persistence (`noahs_snowcones_orders_v1`), status
  toggles, and per-flavor Admin Portal prep summary math.
- `src/components/SnowconeArt.tsx`: Dynamic SVG snowcone illustration per flavor.
- `src/App.tsx`: Shop, fake checkout (with Customer Name), order celebration, and Admin Portal
  screens + non-printing `Build <sha>` footer.
- `src/index.css`: Kid-friendly responsive styles.
- `tests/cart.test.ts`, `tests/orders.test.ts`: Vitest unit tests for flavors, cart math, fake
  checkout, order storage, and Admin Portal prep counts.

## Rules (do not regress)

- Keep the UI super stripped down, big, colorful, and kid-friendly.
- Single product ($2 snowcone). Never add credit card validation to the pretend checkout.
- Keep `CLAUDE.md` as the single line `@AGENTS.md`.
- Keep the non-printing `Build <7-char sha>` footer.

## Working rules

- Follow global conventions in `C:\dev\dev-backup-scripts\AGENTS-global.md`.
- Default branch is `master` (never `main`).
- Update this file in the same commit as any code changes.

## Environment

- Windows 11 PC, PowerShell 5.1, Node.js + npm.
- Static Cloudflare Pages build: `npm run build`, output directory `dist`.

## Decided: do not raise again

- None yet.

## History

- 2026-12-30: Initial Phase 1 scaffold, storefront UI, fake checkout, and unit tests created (`c9d24b8`).
- 2026-12-30: Added dedicated Customer Name field at checkout, `localStorage` order persistence, and same-URL Admin Portal with per-flavor prep counts and Mark Made toggles.
