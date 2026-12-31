# AGENTS.md

Noah's Snowcones: a super stripped-down, kid-friendly pretend ecommerce storefront. Snowcones are
$2 for one flavor or $2.50 for half & half (two flavors in one cone). The four flavors are Grape,
Tiger's Blood, Lemon Lime, and Cotton Candy. Checkout has a Customer Name field, a fake credit card
form with no validation, and optional coupon codes. A same-URL Admin Portal shows daily prep counts,
all orders, and a coupon manager. Static React + Vite + TypeScript app meant for Cloudflare Pages at
`snowcones.nickweseman.com` (no backend, no Cloudflare Access, no secrets). Read `SPEC.md` for scope.

## Status (as of 2026-12-30)

- **Phase 1:** All requested features are built and committed on local `master`.
- **Tests:** `npm test` **16/16** (`tests/cart.test.ts` 5, `tests/orders.test.ts` 3,
  `tests/coupons.test.ts` 3, `tests/halfAndHalf.test.ts` 5). `npm run typecheck` and
  `npm run build` pass.
- **Browser-verified** in the agent's built-in Chromium (`npx vite preview --host 127.0.0.1 --port
  4173`, zero console errors): shop, half & half (mode toggle, split-color art, `$2.50` pricing,
  `1/2 Grape + 1/2 Cotton Candy` labels, 0.5/0.5 prep counts), Customer Name + fake checkout,
  Admin Portal (prep counts, Mark Made), Cotton Candy, coupon `FREE` → `$0`, and iPhone-sized
  viewport (`390×844`) layout across all screens.
- **Never tested** in Nick's Edge or on an iPhone (Safari).
- **Deploy path (once connected):** Push to `master` = auto-deploy on Cloudflare Pages
  (`npm run build` → `dist`). Rollback via Cloudflare Pages deployments or `git revert` on `master`.

## Where work picks up next

1. **Browser-check half & half** (built, not seen in a browser). Run `npm run build`, then
   `npx vite preview --host 127.0.0.1 --port 4173`. Tap **1/2 & 1/2**, pick two flavors, add to
   cart, check out, then open the Admin Portal. Expect `$2.50` each, split-color art, labels like
   `1/2 Grape + 1/2 Cotton Candy`, and each flavor counted +0.5 per cone in "to make".
2. **Deploy (when Nick asks).** Steps:
   - Create a public GitHub repo with default branch `master`, and push.
   - Cloudflare dashboard: Workers & Pages → Create → "Continue to Pages" (legacy Pages flow; the
     default flow makes a Worker). Connect the repo, build `npm run build`, output `dist`.
   - Add custom domain `snowcones.nickweseman.com`. Leave it public, with no Access app.
   - Add the repo to the maker-checker watch list with labels `needs-maker`, `needs-checker`,
     `needs-nick`, `approved`, and `fast-lane`.
   - Report the `Build <sha>` to Nick, and check the live page for an injected Cloudflare Web
     Analytics beacon.
   - The session had no GitHub/Cloudflare sign-in (`gh` and the Cloudflare plugin were not
     authenticated), so this step needs Nick to sign in first.
3. **Optional, only if Nick asks:** shared orders across devices (a Pages Function + KV/D1)
   instead of `localStorage`.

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
- Never add credit card validation to the pretend checkout.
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

- None yet.

## History

- 2026-12-30 `c9d24b8`: Scaffold, storefront, fake checkout, unit tests.
- 2026-12-30 `ce9aa2a`: Customer Name field, `localStorage` orders, same-URL Admin Portal with
  per-flavor prep counts and Mark Made.
- 2026-12-30 `e9ced09`: `????` placeholder replaced with Cotton Candy; Admin Portal coupon codes +
  checkout price override (including $0 FREE).
- 2026-12-30 `3ad9885`: Half & half snowcones ($2.50, pick two flavors), split-color art, prep
  counts split 0.5/0.5, coupon override applies to half & half; full handoff docs.
- 2026-12-30 (this commit): iPhone-sized (`390×844`) layout polish (fix Checkout coupon row
  overflow, clean header wrapping, `touch-action: manipulation` on buttons); Chromium-verified
  half & half and iPhone layout; updated spec/docs mobile target to iPhone.
