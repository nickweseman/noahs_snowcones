# AGENTS.md

Noah's Snowcones: a super stripped-down, kid-friendly pretend ecommerce storefront. Snowcones are
$2 for one flavor or $2.50 for half & half (two flavors in one cone). The four flavors are Grape,
Tiger's Blood, Lemon Lime, and Cotton Candy. Checkout has a Customer Name field, a zero-validation
play credit card form (never display the word "fake" in the UI), and optional coupon codes. A
same-URL Admin Portal shows daily prep counts, all orders from every phone, and a coupon manager,
backed by Cloudflare Pages Functions + D1 (`noahs-snowcones-db`, bound as `DB`) at
`snowcones.nickweseman.com` (public, no Cloudflare Access, no secrets). Read `SPEC.md` for scope.

## Status (as of 2026-12-30)

- **Phase 1 & Phase 2:** Built, pushed to public GitHub repo `nickweseman/noahs_snowcones`
  (`master`), connected to Cloudflare Pages (`noahs-snowcones`, `npm run build` → `dist`) with
  Pages Functions + D1 (`noahs-snowcones-db`, binding `DB`) for shared multi-device orders and
  coupons, custom domain `https://snowcones.nickweseman.com` attached (public, no Cloudflare
  Access), and added to the maker-checker watch list (`C:\Users\nickw\makerchecker\config.json`)
  with all 5 labels (`needs-maker`, `needs-checker`, `needs-nick`, `approved`, `fast-lane`).
- **Tests:** `npm test` **20/20** (`tests/cart.test.ts` 5, `tests/orders.test.ts` 3,
  `tests/coupons.test.ts` 3, `tests/halfAndHalf.test.ts` 5, `tests/api.test.ts` 4).
  `npm run typecheck` (covering `src`, `functions`, `tests`) and `npm run build` pass.
- **Browser-verified** in the agent's built-in Chromium (`npx vite preview --host 127.0.0.1 --port
  4173`, zero console errors, through commit `ff64c43`): shop, half & half (mode toggle,
  split-color art, `$2.50` pricing, `1/2 Grape + 1/2 Cotton Candy` labels, 0.5/0.5 prep counts),
  Customer Name + checkout, Admin Portal (prep counts, Mark Made), Cotton Candy, coupon `FREE` →
  `$0`, and iPhone-sized viewport (`390×844`) layout across all screens.
- **Live-verified** on `https://snowcones.nickweseman.com` (`07374bc`): `/` returns HTTP 200
  (`Cache-Control: no-cache`, no Cloudflare Access, no Web Analytics beacon), `/api/health` returns
  `{"ok":true,"db":"ok"}`, and full `POST → GET → PATCH → DELETE` round-trips for `/api/orders`
  (including half & half) and `/api/coupons` succeed against D1 (`noahs-snowcones-db`, UUID
  `edde56b2-d223-487c-82b1-cc96b7a2ebb6`) and were cleaned up.
- **Not visually re-checked in browser since `ff64c43`:** holiday falling snowcones overlay
  (`0e00b39`) and Admin Portal sync banner / Refresh button (`07374bc`) are verified by unit tests,
  typecheck, build, and live API smoke tests only.
- **Never tested** in Nick's Edge or on an iPhone (Safari).
- **Deploy path:** Push to `master` = auto-deploy on Cloudflare Pages (`noahs-snowcones`,
  `npm run build` → `dist`) to `https://snowcones.nickweseman.com`. Rollback via Cloudflare Pages
  deployments or `git revert` on `master`.

## Where work picks up next

1. **Real-device verification (Nick):** Open `https://snowcones.nickweseman.com` on two phones (or
   iPhone Safari + Windows Edge), place an order on one phone, and verify it appears automatically
   in the Admin Portal on the other device; check the `Build <sha>` footer and holiday falling
   snowcones.

## Layout

- `index.html`: App shell and favicon (`/icon.svg`).
- `public/_headers`: `no-cache` for HTML, `immutable` for `/assets/*`.
- `public/icon.svg`: Snowcone SVG icon.
- `vite.config.ts`: React plugin; injects `__BUILD_SHA__` from `CF_PAGES_COMMIT_SHA`, else
  `git rev-parse --short HEAD`, else `local`. Vitest config (`tests/**/*.test.ts`, node env).
- `src/flavors.ts`: Single source of truth for `SNOWCONE_PRICE` (2), `HALF_AND_HALF_PRICE` (2.5),
  and `FLAVORS` (id, name, tagline, colors). Change flavors/prices here.
- `src/cart.ts`: Pure cart math. `CartItem` = `{ key, flavorId, secondFlavorId?, quantity }`; `key`
  is the flavor id, or the two ids sorted and joined with `+`, so the same pair merges either order.
  `getItemUnitPrice(item, override?)` returns $2 or $2.50, or the coupon override.
  `getCartTotal(cart, override?)`, `formatPrice` (`$2`, `$2.50`), `formatItemLabel`, and legacy
  `createFakeOrder` (not used by the UI) also live here.
- `src/coupons.ts`: `Coupon` = `{ code, pricePerSnowcone }`; codes are trimmed and uppercased.
  `localStorage` key `noahs_snowcones_coupons_v1`; `upsertCoupon`, `deleteCoupon`, `findCoupon`,
  `roundMoney`.
- `src/orders.ts`: `buildOrder(cart, customerName, card, { coupon? })` → `StoredOrder` (line items
  carry `secondFlavorId/secondFlavorName` for half & half; `couponCode` if used). `localStorage`
  key `noahs_snowcones_orders_v1`. `getPrepSummary` splits half & half 0.5/0.5 per flavor;
  `toggleOrderStatus`, `deleteOrder`, `formatOrderTime`.
- `src/components/SnowconeArt.tsx`: SVG snowcone; optional `secondFlavor` draws a left/right split
  dome (clip paths with `useId` for unique ids).
- `src/components/FallingSnowcones.tsx`: Holiday falling baby snowcones overlay (15 small SVG cones
  cycling through single and half & half flavors, `pointer-events: none`, pure CSS fall + sway,
  hidden for `prefers-reduced-motion` and print).
- `wrangler.jsonc`: Cloudflare Pages config declaring D1 binding `DB` (`noahs-snowcones-db`).
- `migrations/0001_init.sql`: D1 schema for `orders` and `coupons`.
- `functions/api/_db.ts`, `health.ts`, `orders.ts`, `orders/[id].ts`, `coupons.ts`,
  `coupons/[code].ts`: Cloudflare Pages Functions REST API (`Cache-Control: no-store`, idempotent
  schema check) sharing orders and coupons across all devices.
- `src/api.ts`: Frontend fetch client for `/api/orders` and `/api/coupons`.
- `src/App.tsx`: The whole UI in one component, with screens `shop | checkout | done | admin`:
  - Shop: mode toggle, flavor pickers, quantity, cart.
  - Checkout: coupon box, Customer Name, fake card form.
  - Done: celebration receipt.
  - Admin: stats, per-flavor prep, coupon manager, orders list.
  - Footer: non-printing `Build <sha>`.
- `src/index.css`: Kid-friendly responsive styles (print hides the build footer).
- `tests/*.test.ts`: Vitest unit tests (see Status for counts).

## Rules (do not regress)

- Keep the UI super stripped down, big, colorful, and kid-friendly.
- Never add credit card validation to checkout, and never display the word "fake" anywhere in the UI.
- Prices: $2 single, $2.50 half & half; a coupon overrides every cone's price (including $0).
- Keep `CLAUDE.md` as the single line `@AGENTS.md`.
- Keep the non-printing `Build <7-char sha>` footer.
- Public repo: no family names in code/tests/commits beyond the store name itself; test data generic.

## Working rules

- Follow global conventions in `C:\dev\dev-backup-scripts\AGENTS-global.md`.
- Default branch is `master` (never `main`).
- Update this file in the same commit as any code changes.

## Environment

- Windows 11 PC, PowerShell 5.1, Node.js + npm (`node` at `C:\Program Files\nodejs`). `wrangler`
  and `cf` are not installed globally.
- `npm install` warns about 3 audit vulnerabilities (dev tooling) and an unapproved esbuild
  postinstall script. Build and tests work regardless; not addressed.
- Static Cloudflare Pages build: `npm run build`, output directory `dist`.

## Decided: do not raise again

- **No MCP server** — declined 2026-12-30 — simple public storefront, not needed.
- **No Cloudflare Access** — declined 2026-12-30 — intentionally public like `boxes.nickweseman.com`.
- **iPhone target (not iPad)** — decided 2026-12-30 — overrides the global iPad default.
- **Never display the word "fake" in the UI** — decided 2026-12-30 — it's already obvious it's for fun.

## History

- 2026-12-30 `c9d24b8`: Scaffold, storefront, fake checkout, unit tests.
- 2026-12-30 `ce9aa2a`: Customer Name field, `localStorage` orders, same-URL Admin Portal with
  per-flavor prep counts and Mark Made.
- 2026-12-30 `e9ced09`: `????` placeholder replaced with Cotton Candy; Admin Portal coupon codes +
  checkout price override (including $0 FREE).
- 2026-12-30 `3ad9885`: Half & half snowcones ($2.50, pick two flavors), split-color art, prep
  counts split 0.5/0.5, coupon override applies to half & half; full handoff docs.
- 2026-12-30 `ff64c43`: iPhone-sized (`390×844`) layout polish (fix Checkout coupon row
  overflow, clean header wrapping, `touch-action: manipulation` on buttons); Chromium-verified
  half & half and iPhone layout; updated spec/docs mobile target to iPhone.
- 2026-12-30 `01ba5b6`: Connected public GitHub repo `nickweseman/noahs_snowcones`,
  Cloudflare Pages (`noahs-snowcones`, `https://snowcones.nickweseman.com`), and maker-checker
  watch list + labels.
- 2026-12-30 `0e00b39`: Holiday winter theme (snowy sky gradient, candy-cane header ribbon,
  festive red price pill) and falling baby snowcones (`FallingSnowcones.tsx`).
- 2026-12-30 `07374bc`: Phase 2 — Shared multi-device orders & coupons via Cloudflare Pages
  Functions + D1 (`noahs-snowcones-db`), Admin Portal live auto-refresh (5s) + Refresh button +
  sync status banner, `/api/health` endpoint, 4 API unit tests, and removed all visible "fake"
  wording from the UI.
- 2026-12-30 (this commit): Finalized session handoff in `AGENTS.md` with live smoke-test results
  and decided-items list.
