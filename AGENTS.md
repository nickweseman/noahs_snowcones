# AGENTS.md

Noah's Snowcones: a super stripped-down, kid-friendly pretend ecommerce storefront selling $2
snowcones in four flavors (Grape, Tiger's Blood, Lemon Lime, and Cotton Candy) with a no-validation fake
credit card checkout. Static React + Vite + TypeScript app hosted publicly on Cloudflare Pages at
`snowcones.nickweseman.com` (no backend, no Cloudflare Access, no secrets).

## Status (as of 2026-12-30)

- **Phase 1 (Initial storefront + Admin Portal + Coupon Codes):** Built and verified locally
  (`c9d24b8`, `ce9aa2a`, + Cotton Candy & Coupon Codes commit); pending GitHub remote + Cloudflare
  Pages + `snowcones.nickweseman.com` custom domain setup.
- **Tests:** `npm test` **11/11** (`tests/cart.test.ts`, `tests/orders.test.ts`,
  `tests/coupons.test.ts`), `npm run typecheck`, and `npm run build` pass. End-to-end shop
  (including Cotton Candy), Customer Name + coupon override (`FREE` -> `$0`) + fake checkout, and
  Admin Portal (prep counts, Coupon Codes manager, and Mark Made toggle) verified in built-in
  Chromium (`http://127.0.0.1:4173`, zero console errors); not yet tested in Nick's Edge or iPad
  Safari.
- **Deploy path:** Push to `master` = auto-deploy on Cloudflare Pages (`npm run build` -> `dist`).
  Rollback via Cloudflare Pages deployments or `git revert` on `master`.

## Where work picks up next

1. Connect the GitHub repo to Cloudflare Pages and attach custom domain `snowcones.nickweseman.com`.

## Layout

- `index.html`: App shell and favicon (`/icon.svg`).
- `public/_headers`: `no-cache` for HTML, `immutable` for `/assets/*`.
- `public/icon.svg`: Snowcone SVG icon.
- `src/flavors.ts`: Single source of truth for `SNOWCONE_PRICE` ($2) and `FLAVORS`.
- `src/cart.ts`: Pure cart math (with optional unit-price override) and no-validation `createFakeOrder`.
- `src/coupons.ts`: Coupon code normalization, `localStorage` persistence (`noahs_snowcones_coupons_v1`),
  and lookup/upsert/delete helpers.
- `src/orders.ts`: Order builder (with optional coupon override), `localStorage` persistence
  (`noahs_snowcones_orders_v1`), status toggles, and per-flavor Admin Portal prep summary math.
- `src/components/SnowconeArt.tsx`: Dynamic SVG snowcone illustration per flavor.
- `src/App.tsx`: Shop, fake checkout (with Customer Name + Coupon Code), order celebration, and
  Admin Portal (prep counts, Coupon Codes manager, and orders list) + non-printing `Build <sha>`
  footer.
- `src/index.css`: Kid-friendly responsive styles.
- `tests/cart.test.ts`, `tests/orders.test.ts`, `tests/coupons.test.ts`: Vitest unit tests for
  flavors, cart math, fake checkout, order storage, Admin Portal prep counts, and coupon overrides.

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
- 2026-12-30: Added dedicated Customer Name field at checkout, `localStorage` order persistence, and same-URL Admin Portal with per-flavor prep counts and Mark Made toggles (`ce9aa2a`).
- 2026-12-30: Replaced placeholder `????` 4th flavor with Cotton Candy (pink & sky-blue swirl) and
  added Admin Portal Coupon Codes + checkout price override (including `$0` FREE).
