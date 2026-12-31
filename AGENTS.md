# AGENTS.md

Noah's Snowcones: a super stripped-down, kid-friendly pretend ecommerce storefront. Snowcones are
$2 for one flavor or $2.50 for half & half (two flavors in one cone). The five flavor options are
Grape, Tiger's Blood, Lemon Lime, Cotton Candy, and Bring Your Own (e.g. Coke, Diet Coke). Checkout
has a required Customer Name field, a zero-validation card form with a "Use Saved Card" autofill button (never display "fake", "play", or "pretend" in
the UI), and optional coupon codes. The storefront supports light/dark mode and shows a scannable
QR code for `snowcones.nickweseman.com`. A same-URL Admin Portal (gated by admin code `22`) shows
prep counts, all orders from every phone, a printable QR stand sign, and a coupon manager,
backed by Cloudflare Pages Functions + D1 (`noahs-snowcones-db`, bound as `DB`) at
`snowcones.nickweseman.com` (public, no Cloudflare Access, no secrets). Read `SPEC.md` for scope.

## Status (as of 2026-12-30)

- **Phase 1 & Phase 2:** Built, pushed to public GitHub repo `nickweseman/noahs_snowcones`
  (`master`), connected to Cloudflare Pages (`noahs-snowcones`, `npm run build` → `dist`) with
  Pages Functions + D1 (`noahs-snowcones-db`, binding `DB`) for shared multi-device orders and
  coupons, custom domain `https://snowcones.nickweseman.com` attached (public, no Cloudflare
  Access), and added to the maker-checker watch list (`C:\Users\nickw\makerchecker\config.json`)
  with all 5 labels (`needs-maker`, `needs-checker`, `needs-nick`, `approved`, `fast-lane`).
- **Tests:** `npm test` **32/32** (`tests/cart.test.ts` 5, `tests/orders.test.ts` 3,
  `tests/coupons.test.ts` 3, `tests/halfAndHalf.test.ts` 5, `tests/api.test.ts` 4,
  `tests/features.test.ts` 4, `tests/bugfixes.test.ts` 8). `npm run typecheck` (covering `src`, `functions`, `tests`) and
  `npm run build` pass.
- **Browser-verified** in the agent's built-in Chromium (`npx vite preview --host 127.0.0.1 --port
  4173`, zero JS console errors): redesigned Shop screen + Share QR code card, light/dark mode
  toggle (QR frame stays white with black modules in dark mode), Half & Half + Checkout (`Quick &
  Easy Checkout`, `Use Saved Card`, zero "Play"/"Pretend"/"Fake" text), Admin Portal instant PIN
  gate (`99` rejected, `22` auto-unlocks immediately with no Unlock button click), and Admin Portal
  dashboard (`To Make` / `Total Ordered` / `Total Sales`, order filter tabs, `Coupon Codes`, and
  `Shop QR Code` + `Print QR Sign` at the bottom of the page). Note: the webview pane rendered at
  ~847px CSS width despite `390×844` viewport sizing, so narrow mobile breakpoints still need
  real-device verification on iPhone.
- **Latest app code is live (`ef324f1`):** the bug-fix pass (`f1475e1`) and required Customer Name
  (`ef324f1`). Checked locally with `npx wrangler@4 pages dev dist` (real Functions + local D1) in
  the built-in Chromium: lost order response + retry leaves one order, Mark Made survives an
  overlapping slow poll, a coupon created mid-checkout applies, card numbers come back masked, a
  blank name sends no order. Checked live, read-only: `/` 200, `/api/health` ok, new bundle served,
  all 4 existing orders returned masked cards (at `f1475e1`). No live test order was placed.
- **Test-only coverage:** starting up with browser storage blocked was not tried in a browser.
- **Known gap:** `/api/orders` and `/api/coupons` have no server-side auth. Code `22` only gates the
  screen, so anyone who calls the API can read customer names or change/delete orders and coupons.
  Reported to Nick 2026-12-30; no decision yet, so do not build it without his OK.
- **Known gap:** Customer Name is required by the checkout screen only. The API still accepts a blank
  name (stored as `Guest`), e.g. from a phone with an old page open.
- **Known gap:** orders placed before `f1475e1` may still hold the full typed card number in the D1
  `card_display` column. The API masks it on read; deleting those orders removes it.
- **Live write round-trip** last run at `07374bc` on `https://snowcones.nickweseman.com`: `/` returns HTTP 200
  (`Cache-Control: no-cache`, no Cloudflare Access, no Web Analytics beacon), `/api/health` returns
  `{"ok":true,"db":"ok"}`, and full `POST → GET → PATCH → DELETE` round-trips for `/api/orders`
  (including half & half) and `/api/coupons` succeed against D1 (`noahs-snowcones-db`, UUID
  `edde56b2-d223-487c-82b1-cc96b7a2ebb6`) and were cleaned up.
- **Real-device verification pending:** Edge on iOS fix (moving `.snowcone-sky` to `z-index: 0`
  behind `.main`, removing `will-change: transform` / `translate3d` / `backdrop-filter`), light/dark
  mode, QR scanning from screen and printed paper, and Admin Portal code `22` need real-device
  checks on iOS Edge + iPhone Safari + physical printer.
- **Deploy path:** Push to `master` = auto-deploy on Cloudflare Pages (`noahs-snowcones`,
  `npm run build` → `dist`) to `https://snowcones.nickweseman.com`. Rollback via Cloudflare Pages
  deployments or `git revert` on `master`.

## Where work picks up next

No code work is in progress. Open items:

1. **Real-device verification (Nick), none reported yet.** Record results here.
   - In **Edge on iOS** (and iPhone Safari), open `https://snowcones.nickweseman.com`: the whole shop
     renders, not just the falling snowcones, and the `Build <sha>` footer is `ef324f1` or newer.
   - Toggle light/dark mode, and scan the homepage QR code with another phone.
   - At checkout, tap **Pay** with a blank name: a message appears and no order is sent. Add a name
     and pay: the order appears in the **Admin Portal** on another device.
   - In the Admin Portal (code `22` unlocks with no button), tap **Mark Made** and confirm it stays
     that way for 10 seconds.
   - Tap **Print QR Sign** at the bottom of the Admin Portal and scan the printed poster.
2. **Nick's decision:** whether the API should check the admin code (see Known gap in Status).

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
- `src/adminAuth.ts`: Admin Portal access code (`ADMIN_ACCESS_CODE = '22'`, `ADMIN_CODE_LENGTH`,
  `isValidAdminCode`, `sanitizeAdminCodeInput`).
- `src/theme.ts`: Light/dark theme persistence (`noahs_snowcones_theme_v1`) with system preference
  fallback.
- `src/components/Icons.tsx`: Crisp inline SVG UI icons (sun/moon, bag, lock, check, refresh,
  printer, trash, arrows, credit card, backspace, close).
- `src/components/ShopQrCode.tsx`: Offline vector SVG QR code generator (via `qrcode` matrix) for
  `https://snowcones.nickweseman.com`, always rendered black-on-white with a 4-module quiet zone.
- `src/components/SnowconeArt.tsx`: SVG snowcone; optional `secondFlavor` draws a left/right split
  dome (clip paths with `useId` for unique ids).
- `src/components/FallingSnowcones.tsx`: Holiday falling baby snowcones overlay (15 small SVG cones
  cycling through single and half & half flavors, `pointer-events: none`, `z-index: 0` behind page
  content, 2D CSS fall + sway without `will-change` for iOS WKWebView stability, hidden for
  `prefers-reduced-motion` and print).
- `tests/bugfixes.test.ts` covers masking, required name, quantity cap, order dates, sync guard, and
  blocked storage.
- `wrangler.jsonc`: Cloudflare Pages config declaring D1 binding `DB` (`noahs-snowcones-db`).
- `migrations/0001_init.sql`: D1 schema for `orders` and `coupons`.
- `functions/api/_db.ts`, `health.ts`, `orders.ts`, `orders/[id].ts`, `coupons.ts`,
  `coupons/[code].ts`: Cloudflare Pages Functions REST API (`Cache-Control: no-store`, idempotent
  schema check) sharing orders and coupons across all devices.
- `src/syncGuard.ts`: Decides whether a fetched snapshot may replace on-screen data (rejects ones that
  overlap a local change or arrive out of order). Every admin/order write goes through
  `runMutation` in `App.tsx`, which uses it and re-syncs afterward.
- `src/storage.ts`: `getBrowserStorage()`, safe when the browser blocks `localStorage`.
- `src/api.ts`: Frontend fetch client for `/api/orders` and `/api/coupons`.
- `src/App.tsx`: The whole UI in one component, with screens `shop | checkout | done | admin`:
  - Header: brand button, cart pill, light/dark mode toggle (`🌙`/`☀️`), Admin Portal button.
  - Shop: mode toggle, flavor pickers (5 flavors incl. Bring Your Own), quantity, cart, Share QR
    code card.
  - Checkout: coupon box, Customer Name, zero-validation card form (`Use Saved Card`).
  - Done: celebration receipt.
  - Admin: instant 2-digit PIN lock gate (auto-unlocks on `22` via keyboard or tactile keypad),
    stats (`To Make`, `Total Ordered`, `Total Sales`), per-flavor prep, orders list with filter
    tabs (`All`, `To Make`, `Made`), coupon manager, and printable `Shop QR Code` card (`Print QR
    Sign` + `@media print` poster) at the bottom of the page.
  - Footer: non-printing `Build <sha>`.
- `src/index.css`: Kid-friendly responsive styles with light/dark CSS variables and `@media print`
  QR stand poster stylesheet (hides chrome/build footer and forces black-on-white).
- `tests/*.test.ts`: Vitest unit tests (see Status for counts).

## Rules (do not regress)

- Keep the UI super stripped down, big, colorful, and kid-friendly.
- Customer Name is required at checkout (blank shows an inline message and focuses the field).
- Never add credit card validation to checkout, and never display the words "fake", "play", or
  "pretend" anywhere in the customer-facing UI (use "Use Saved Card" for autofill and "Total Sales"
  in Admin Portal).
- Admin Portal requires code `22` to unlock and re-locks when returning to the Shop.
- Prices: $2 single, $2.50 half & half; a coupon overrides every cone's price (including $0).
- Never store or return a full typed card number; `maskCardDisplay` keeps the last 4 digits (client,
  API write, and API read for older rows).
- A retried order must re-send the same order id; `POST /api/orders` updates on a repeated id.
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
- To run the whole app locally (UI + API + a local D1, never the live one): `npm run build`, then
  `npx wrangler@4 pages dev dist --port 8799 --ip 127.0.0.1`. `vite preview` has no API. State goes
  in the git-ignored `.wrangler/` unless `--persist-to` is set.
- Static Cloudflare Pages build: `npm run build`, output directory `dist`.

## Decided: do not raise again

- **No MCP server** — declined 2026-12-30 — simple public storefront, not needed.
- **No Cloudflare Access** — declined 2026-12-30 — intentionally public like `boxes.nickweseman.com`.
- **iPhone target (not iPad)** — decided 2026-12-30 — overrides the global iPad default.
- **Never display "fake", "play", or "pretend" in the UI** — decided 2026-12-30 — keep the shop
  feeling like a real snowcone store ("Use Saved Card", "Total Sales").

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
- 2026-12-30 `7c02052`: Finalized session handoff in `AGENTS.md` with live smoke-test results
  and decided-items list.
- 2026-12-30 `f2713d0`: Fixed Edge iOS rendering (moved `.snowcone-sky` to `z-index: 0` behind
  `.main`, removed `will-change: transform` / `translate3d` / `backdrop-filter`), added light/dark
  mode toggle (`src/theme.ts`), removed all visible "Play"/"Pretend" copy (changed autofill to
  `Use Saved Card` and stat to `Total Sales`), added scannable vector QR code
  (`src/components/ShopQrCode.tsx`) on homepage + Admin Portal with printable QR stand sign
  (`@media print`), and gated Admin Portal behind code `22` (`src/adminAuth.ts`).
- 2026-12-30 `81735c6`: Updated Tiger's Blood tagline (watermelon & strawberry with a hint of
  coconut), changed Cotton Candy to all-pink (no blue), and added Bring Your Own flavor option
  (Coke, Diet Coke, etc.).
- 2026-12-30 `afbb530`: Finalized session handoff documentation in `AGENTS.md`.
- 2026-12-30 `0f9793f`: Instant 2-digit Admin PIN auto-unlock (keyboard + tactile keypad, no
  Unlock button), moved `Shop QR Code` card to the bottom of the Admin Portal, added order filter
  tabs, and completed a full visual polish pass (refined light/dark surfaces, studio hero stage,
  segmented controls, inline SVG icons, horizontal wide card for Bring Your Own).
- 2026-12-30 `f1475e1`: Bug-fix pass. Card numbers masked to last 4 (the full number was readable from the
  public API); Pay retry no longer duplicates an order; polls no longer undo Mark
  Made/delete/coupon changes; cart lines capped at 99 to match the API (it recorded 99 cones at the
  full price); coupons created mid-checkout can be applied, Enter applies a coupon, and a withdrawn
  coupon says so; older orders show their date and "total today" now reads "total ordered" (it was
  never limited to today); Clear All disarms after 5s; theme follows the system until toggled; app
  starts when browser storage is blocked.
- 2026-12-30 `ef324f1`: Customer Name required at checkout (inline message, field focused).
