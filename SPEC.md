# SPEC.md — Noah's Snowcones

## Goal

A super stripped-down, basic, kid-friendly pretend ecommerce storefront for **Noah's Snowcones**,
hosted publicly on Cloudflare Pages at `snowcones.nickweseman.com`.

## Scope

- **Products:**
  - Single-flavor snowcone: **$2**.
  - Half & half snowcone (two flavors in one cone): **$2.50**.
  - Pup Cup: **$1** (separate 3rd tab with custom Pup Cup artwork; no flavor picker).
- **Five snowcone flavor options** (displayed by name only, no flavor description/tagline line in the UI):
  1. Grape
  2. Tiger's Blood
  3. Lemon Lime
  4. Cotton Candy
  5. Bring Your Own
- **Shop:** Toggle between **1 Flavor ($2)**, **1/2 & 1/2 ($2.50)**, and **Pup Cup ($1)**. In half &
  half mode, pick a first half and a second half (the two must differ; picking the other half's
  flavor swaps them). Snowcone art shows both colors split down the middle.
- **Cart:** Simple add/increment/decrement/remove. Same flavor pair in either order merges into one
  line (Grape + Cotton Candy = Cotton Candy + Grape).
- **Checkout:** Dedicated, **required Customer Name** field plus a kid-friendly credit card form with
  **zero validation** (any text or blank fields succeed) and an optional one-tap **"Use Saved
  Card"** autofill button. Never show the words "fake", "play", or "pretend" in the UI.
- **Light / Dark Mode:** Header toggle (`🌙` / `☀️`) persisted in `localStorage` with system
  preference fallback.
- **QR Code Sharing & Printing:** Scannable vector SVG QR code pointing to
  `https://snowcones.nickweseman.com` on the homepage and in the Admin Portal, with a one-tap
  **Print QR Sign** button in the Admin Portal that prints a clean black-on-white stand poster.
- **Coupon Codes at Checkout:** Optional coupon code input at checkout. A matching Admin Portal
  coupon (case-insensitive) overrides the price of **every** snowcone in the order, single or half &
  half, including `$0` / FREE, and applies to Pup Cups without raising their price above `$1`.
- **Shop Open / Closed Mode (currently Closed):**
  - Default storefront state is **Closed**, displaying a kid-friendly hanging **"Sorry, We're Closed"** shop sign, a custom sleepy snowcone + snoozing Pup Cup stand illustration (`SleepyStandArt`) with gentle breathing/swaying animations (respecting `prefers-reduced-motion`), an interactive **Wave Goodnight** dream bubble, and a read-only **"Our Menu When We Reopen"** flavor & price preview.
  - Shared Open / Closed status and customizable closed-sign headline are stored in Cloudflare D1 (`shop_settings` via `/api/status`) and controlled by an **Open / Close the Stand** toggle + sign editor in the Admin Portal (code `22`).
- **Admin Portal:** **Admin Portal** button on the same URL, protected by admin code **`22`**
  (re-locks when exiting to the Shop). Shows:
  - Stand Open / Closed status toggle (`Open the Stand` / `Close the Stand`) and customizable closed-sign message editor.
  - Top-of-window new-order popup alert when new pending orders arrive on sync, with a **View**
    button, dismiss button, and an optional gentle chime with a **Sound On / Muted** toggle.
  - To Make, Total Ordered, Total Sales.
  - Per-flavor and Pup Cup "to make" counts. A half & half cone counts as 0.5 of each flavor.
  - Printable Shop QR Code card (`Print QR Sign`).
  - All orders (pending first), with Mark Made ✓ toggle, single delete, and two-tap Clear All.
  - Coupon Codes manager: create/update/delete codes with a per-snowcone price.
- **Storage:** Shared **Cloudflare D1** database (`noahs-snowcones-db`, bound as `DB`) via
  Cloudflare Pages Functions (`/api/orders`, `/api/coupons`, `/api/health`) so orders placed on any
  phone appear in the shared Admin Portal and coupons work across all devices. Browser
  `localStorage` is kept only as a local cache when offline, with an explicit sync status banner.
- **Confirmation:** Celebration screen with pretend order number, items, coupon used, and total.
- **Build marker:** Non-printing footer `Build <7-char sha>`.
- **Hosting:** Cloudflare Pages + Pages Functions + D1 (public, no Cloudflare Access, no secrets).

## Phases

### Phase 1 — Storefront, Admin Portal, Coupons, Half & Half, Deploy

**Exit criteria:**
- Storefront renders cleanly on desktop and iPhone (mobile-first phone layout) with big kid-friendly
  buttons.
- All 4 flavors selectable (single or half & half) with live snowcone art, and cart math is right
  ($2 single, $2.50 half & half, coupon override).
- Fake checkout accepts any or blank card input (Customer Name is required) and shows confirmation. The order appears in the Admin
  Portal with correct per-flavor prep counts.
- `npm test`, `npm run typecheck`, and `npm run build` pass.
- Pushed to GitHub (`master`), connected to Cloudflare Pages, and live at
  `https://snowcones.nickweseman.com`.

## Approved decisions

- 2026-12-30: React + Vite + TypeScript, zero runtime dependencies beyond React.
- 2026-12-30: Fourth flavor is Cotton Candy (replaces the `????` placeholder).
- 2026-12-30: Customer Name field at checkout and a same-URL Admin Portal button (Nick asked).
- 2026-12-30: Admin Portal coupon codes that override the per-snowcone price, including free (Nick
  asked).
- 2026-12-30: Half & half snowcone (pick two flavors) for $2.50 (Nick asked). Coupons override it
  too; prep counts split each half & half cone 0.5/0.5.
- 2026-12-30: Orders and coupons stored in `localStorage` (single-device). A shared backend
  (Pages Function + KV/D1) was offered but not requested.
- 2026-12-30: Mobile target is iPhone (not iPad); overrides the global iPad default.
- 2026-12-30: Holiday winter theme with baby snowcones falling gently from the sky like snow
  (`pointer-events: none`, respects `prefers-reduced-motion`).
- 2026-12-30: Phase 2 — Shared multi-device orders and coupons via Cloudflare Pages Functions + D1
  (`noahs-snowcones-db`) so anyone can order from their own phone and all orders appear in the
  Admin Portal (Nick asked).
- 2026-12-30: Never show the words "fake", "play", or "pretend" anywhere in the customer-facing UI
  (Nick asked; use "Use Saved Card" and "Total Sales").
- 2026-12-30: Add light/dark mode toggle, homepage + Admin Portal QR code for
  `https://snowcones.nickweseman.com` with printable Admin QR stand sign, and require admin code
  `22` to unlock Admin Portal (Nick asked).
- 2026-12-30: Update Tiger's Blood description (watermelon & strawberry with a hint of coconut),
  make Cotton Candy pink-only (no blue), and add a Bring Your Own flavor option (e.g. Coke, Diet
  Coke) (Nick asked).
- 2026-12-30: Customer Name is required at checkout; the card fields still have zero validation (Nick
  asked).
- 2026-12-31: Add **Pup Cup ($1)** as a 3rd tab next to 1 Flavor and 1/2 & 1/2 (own cup art, no
  flavor picker, tracked in Admin prep counts), remove the second-line flavor description/tagline
  copy from the Shop UI, and add a top-of-window Admin Portal new-order popup with a gentle chime
  and mute toggle (Nick asked).
- 2027-01-01: Put the stand in **Closed** mode with a cute sleepy snowcone + snoozing Pup Cup
  stand screen, hanging `CLOSED` sign, interactive `Wave Goodnight` dream bubbles, read-only menu
  preview, and a shared D1-backed **Open / Close the Stand** toggle + custom sign editor in the
  Admin Portal (Nick asked).
