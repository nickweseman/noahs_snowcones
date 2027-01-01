# AGENTS.md

Noah's Snowcones: a super stripped-down, kid-friendly pretend ecommerce storefront. Snowcones are
$2 for one flavor or $2.50 for half & half (two flavors in one cone), plus a $1 Pup Cup product.
The five snowcone flavor options are Grape, Tiger's Blood, Lemon Lime, Cotton Candy, and Bring Your
Own (displayed by name only — no second-line flavor descriptions in the UI). Checkout has a required
Customer Name field, a zero-validation card form with a "Use Saved Card" autofill button (never
display "fake", "play", or "pretend" in the UI), and optional coupon codes. The storefront supports
light/dark mode and shows a scannable QR code for `snowcones.nickweseman.com`. A same-URL Admin
Portal (gated by admin code `22`) shows top-of-window new-order popup alerts with an optional chime,
prep counts (including Pup Cups), all orders from every phone, a printable QR stand sign, and a
coupon manager, backed by Cloudflare Pages Functions + D1 (`noahs-snowcones-db`, bound as `DB`) at
`snowcones.nickweseman.com` (public, no Cloudflare Access, no secrets). Read `SPEC.md` for scope.

## Status (as of 2027-01-01)

- **Phase 1 & Phase 2:** Built, pushed to public GitHub repo `nickweseman/noahs_snowcones`
  (`master`), connected to Cloudflare Pages (`noahs-snowcones`, `npm run build` → `dist`) with
  Pages Functions + D1 (`noahs-snowcones-db`, binding `DB`) for shared multi-device orders and
  coupons, custom domain `https://snowcones.nickweseman.com` attached (public, no Cloudflare
  Access), and added to the maker-checker watch list (`C:\Users\nickw\makerchecker\config.json`)
  with all 5 labels (`needs-maker`, `needs-checker`, `needs-nick`, `approved`, `fast-lane`).
- **Tests:** `npm test` **45/45** (`tests/cart.test.ts` 5, `tests/orders.test.ts` 3,
  `tests/coupons.test.ts` 3, `tests/halfAndHalf.test.ts` 5, `tests/api.test.ts` 5,
  `tests/features.test.ts` 5, `tests/bugfixes.test.ts` 8, `tests/pupCupAndAlerts.test.ts` 7,
  `tests/shopStatus.test.ts` 4). `npm run typecheck` (covering `src`, `functions`, `tests`) and
  `npm run build` pass.
- **Latest changes (2027-01-01):**
  - Added footer links at the bottom of the page (above `Build <sha>`, hidden on print) to the TV
    Quest browser version (`https://tvquest.nickweseman.com/`) and Chungie Games
    (`https://chungiegames.com/`).
  - Put the shop into **Closed** mode by default with a cute hanging
    `SORRY, WE'RE CLOSED` sign, custom `SleepyStandArt` SVG (candy-striped awning, crescent moon &
    stars, sleepy rainbow snowcone in a polka-dot nightcap, snoozing Pup Cup sidekick, and floating
    `z z Z`), interactive `Wave Goodnight` dream bubbles, a `Closed for Now` header pill, and a
    read-only `Our Menu When We Reopen` preview. Added shared D1-backed `/api/status` (`shop_settings`
    table, `migrations/0002_shop_status.sql`) plus an **Open / Close the Stand** toggle and editable
    closed-sign message in the Admin Portal (code `22`) so the stand can be reopened anytime from a
    phone without a deploy.
- **Verification (2027-01-01):** All 44 unit tests, `npm run typecheck`, `npm run build`, and a
  consolidated headless Chromium verification against local `npx wrangler@4 pages dev dist`
  (desktop + `390×844` mobile, light + dark mode, `Wave Goodnight`, and full Admin `22` Open ↔
  Closed toggle round-trip against local D1 with zero console/network errors) passed. Live Edge /
  iPhone check on `https://snowcones.nickweseman.com` awaits Nick after deploy.
- **Previous browser verification (2026-12-30, at `f1475e1`/`ef324f1`):** Core storefront, dark
  mode, checkout, Admin PIN gate, and bug-fix behaviors were verified in headless Chromium against
  `wrangler@4 pages dev dist`. Real-device and print checks were closed by Nick 2026-12-30.
- **Test-only coverage:** starting up with browser storage blocked was not tried in a browser.
- **Accepted:** `/api/orders` and `/api/coupons` have no server-side auth. Code `22` only gates the
  screen, so anyone who calls the API can read customer names or change/delete orders and coupons.
  See Decided.
- **Known gap:** Customer Name is required by the checkout screen only. The API still accepts a blank
  name (stored as `Guest`), e.g. from a phone with an old page open.
- **Accepted:** orders placed before `f1475e1` may still hold the full typed card number in the D1
  `card_display` column. The API masks it on read; deleting those orders removes it.
- **Deploy path:** Push to `master` = auto-deploy on Cloudflare Pages (`noahs-snowcones`,
  `npm run build` → `dist`) to `https://snowcones.nickweseman.com`. Rollback via Cloudflare Pages
  deployments or `git revert` on `master`.

## Where work picks up next

Waiting for Nick to verify the 2027-01-01 live deploy on `https://snowcones.nickweseman.com` (cute
Closed storefront with hanging sign, sleepy snowcone & Pup Cup scene, `Wave Goodnight` dream
bubbles, light/dark mode, iPhone layout, and Admin Portal `22` Open/Closed toggle + sign editor).
Brainstormed NYE promo ideas remain in `docs/nye-2026-ideas.md` (unapproved).

## Layout

- `index.html`: App shell and favicon (`/icon.svg`).
- `public/_headers`: `no-cache` for HTML, `immutable` for `/assets/*`.
- `public/icon.svg`: Snowcone SVG icon.
- `vite.config.ts`: React plugin; injects `__BUILD_SHA__` from `CF_PAGES_COMMIT_SHA`, else
  `git rev-parse --short HEAD`, else `local`. Vitest config (`tests/**/*.test.ts`, node env).
- `src/flavors.ts`: Single source of truth for `SNOWCONE_PRICE` (2), `HALF_AND_HALF_PRICE` (2.5),
  `PUP_CUP_PRICE` (1), `PUP_CUP` (`id: 'pup-cup'`), `FLAVORS` (5 snowcone flavors), and
  `ALL_PREP_ITEMS` (`FLAVORS` + `PUP_CUP`). Change products/flavors/prices here.
- `src/cart.ts`: Pure cart math. `CartItem` = `{ key, flavorId, secondFlavorId?, quantity }`; `key`
  is the flavor/product id, or the two flavor ids sorted and joined with `+`, so the same pair
  merges either order (Pup Cup never takes a second flavor). `getItemUnitPrice(item, override?)`
  returns $2, $2.50, or $1 (Pup Cup), or the coupon override (Pup Cup capped at $1).
  `getCartTotal(cart, override?)`, `formatPrice` (`$1`, `$2`, `$2.50`), `formatItemLabel`, and
  legacy `createFakeOrder` (not used by the UI) also live here.
- `src/coupons.ts`: `Coupon` = `{ code, pricePerSnowcone }`; codes are trimmed and uppercased.
  `localStorage` key `noahs_snowcones_coupons_v1`; `upsertCoupon`, `deleteCoupon`, `findCoupon`,
  `roundMoney`.
- `src/orders.ts`: `buildOrder(cart, customerName, card, { coupon? })` → `StoredOrder` (line items
  carry `secondFlavorId/secondFlavorName` for half & half; `couponCode` if used). `localStorage`
  key `noahs_snowcones_orders_v1`. `getPrepSummary` tracks all 5 flavors (splitting half & half
  0.5/0.5) plus Pup Cup; `toggleOrderStatus`, `deleteOrder`, `formatOrderTime`.
- `src/orderAlerts.ts`: Pure new-order detection (`detectNewPendingOrders`, `mergeAlertOrders`,
  `formatOrderItemsShort`), persisted Admin chime preference (`noahs_snowcones_admin_sound_v1`),
  and Web Audio 3-note chime (`primeOrderChime`, `playNewOrderChime`).
- `src/adminAuth.ts`: Admin Portal access code (`ADMIN_ACCESS_CODE = '22'`, `ADMIN_CODE_LENGTH`,
  `isValidAdminCode`, `sanitizeAdminCodeInput`).
- `src/theme.ts`: Light/dark theme persistence (`noahs_snowcones_theme_v1`) with system preference
  fallback.
- `src/components/Icons.tsx`: Crisp inline SVG UI icons (sun/moon, bag, lock, check, refresh,
  printer, trash, arrows, credit card, backspace, close, bell, volume on/off).
- `src/components/ShopQrCode.tsx`: Offline vector SVG QR code generator (via `qrcode` matrix) for
  `https://snowcones.nickweseman.com`, always rendered black-on-white with a 4-module quiet zone.
- `src/components/PupCupArt.tsx`: Custom SVG Pup Cup artwork (cup with paw print, fluffy swirl, and
  dog biscuit).
- `src/components/SnowconeArt.tsx`: SVG snowcone; optional `secondFlavor` draws a left/right split
  dome (clip paths with `useId` for unique ids), and delegates `pup-cup` to `PupCupArt`.
- `src/components/FallingSnowcones.tsx`: Holiday falling baby snowcones overlay (15 small SVG cones
  cycling through single and half & half flavors, `pointer-events: none`, `z-index: 0` behind page
  content, 2D CSS fall + sway without `will-change` for iOS WKWebView stability, hidden for
  `prefers-reduced-motion` and print).
- `tests/bugfixes.test.ts` covers masking, required name, quantity cap, order dates, sync guard, and
  blocked storage.
- `tests/pupCupAndAlerts.test.ts` covers Pup Cup pricing/cart/prep counts and Admin new-order alert
  detection, merging, formatting, and chime mute persistence.
- `wrangler.jsonc`: Cloudflare Pages config declaring D1 binding `DB` (`noahs-snowcones-db`).
- `src/shopStatus.ts`: Shared Open / Closed state (`ShopStatus`, `DEFAULT_SHOP_STATUS` defaulting to
  closed, `DEFAULT_CLOSED_MESSAGE`, `sanitizeClosedMessage`, `loadShopStatus`, `saveShopStatus`,
  `SLEEPY_DREAMS`, `getNextSleepyDream`).
- `src/components/SleepyStandArt.tsx`: Custom SVG closed-stand scene (striped awning, moon & stars,
  sleepy snowcone in a starry nightcap, snoozing Pup Cup sidekick, and floating `z z Z`).
- `src/components/ClosedShopCard.tsx`: Cute Closed storefront card with swaying hanging `CLOSED`
  sign, interactive `Wave Goodnight` dream bubbles, and read-only `Our Menu When We Reopen` preview.
- `tests/shopStatus.test.ts`: Unit tests for closed-by-default status normalization, message
  sanitization, storage persistence, and sleepy dream cycling.
- `migrations/0001_init.sql`, `migrations/0002_shop_status.sql`: D1 schema for `orders`, `coupons`,
  and `shop_settings`.
- `functions/api/_db.ts`, `health.ts`, `orders.ts`, `orders/[id].ts`, `coupons.ts`,
  `coupons/[code].ts`, `status.ts`: Cloudflare Pages Functions REST API (`Cache-Control: no-store`,
  idempotent schema check) sharing orders, coupons, and open/closed shop status across all devices.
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
- `docs/nye-2026-ideas.md`: Brainstormed NYE 2026 party promo ideas (unapproved; reference only).

## Rules (do not regress)

- Keep the UI super stripped down, big, colorful, and kid-friendly.
- Customer Name is required at checkout (blank shows an inline message and focuses the field).
- Never add credit card validation to checkout, and never display the words "fake", "play", or
  "pretend" anywhere in the customer-facing UI (use "Use Saved Card" for autofill and "Total Sales"
  in Admin Portal).
- Admin Portal requires code `22` to unlock and re-locks when returning to the Shop.
- Prices: $2 single, $2.50 half & half, $1 Pup Cup; a coupon overrides every snowcone's price
  (including $0) and applies to Pup Cup without raising it above $1.
- Never display second-line flavor description/tagline text in the Shop UI (show flavor names only).
- Admin Portal alerts at the top of the window when new pending orders arrive while unlocked (no
  false alert on initial unlock), with a muteable gentle chime.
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

- **No server-side admin code check on the API** — accepted as is 2026-12-30 — code `22` gates the
  screen only.
- **Full card numbers in pre-`f1475e1` D1 rows** — accepted as is 2026-12-30 — masked on read; no
  cleanup needed.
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
- 2026-12-31 `d2dd8ab`: Added $1 Pup Cup product (3rd tab with custom `PupCupArt` SVG, no flavor picker,
  tracked in Admin prep counts), removed second-line flavor taglines from the Shop UI, and added
  top-of-window Admin Portal new-order popup alerts with a Web Audio chime and mute toggle.
- 2027-01-01 `8ad740b`: Added cute Closed storefront mode (defaulting to Closed) with hanging `SORRY, WE'RE
  CLOSED` sign, `SleepyStandArt` (sleepy snowcone in a nightcap + snoozing Pup Cup + awning +
  floating `z z Z`), interactive `Wave Goodnight` dream bubbles, read-only menu preview, D1-backed
  `/api/status`, and Admin Portal Open/Closed toggle + closed-sign message editor.
- 2027-01-01: Added non-printing footer links to TV Quest (`https://tvquest.nickweseman.com/`) and
  Chungie Games (`https://chungiegames.com/`) above the `Build <sha>` marker.
