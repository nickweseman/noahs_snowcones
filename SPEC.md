# SPEC.md — Noah's Snowcones

## Goal

A super stripped-down, basic, kid-friendly pretend ecommerce storefront for **Noah's Snowcones**,
hosted publicly on Cloudflare Pages at `snowcones.nickweseman.com`.

## Scope

- **Single product:** Snowcone for **$2**.
- **Four flavors:**
  1. Grape
  2. Tiger's Blood
  3. Lemon Lime
  4. Cotton Candy
- **Cart:** Simple add/increment/decrement/remove with clear `$2 × qty` and total math.
- **Pretend Checkout:** Dedicated **Customer Name** field plus a kid-friendly fake credit card form
  with **zero validation** (any text or blank fields succeed) and an optional one-tap "Use Play
  Card" autofill button.
- **Admin Portal:** Accessible via an **Admin Portal** button on the same URL. Shows all placed
  orders (persisted in browser `localStorage`), a per-flavor "Snowcones to Make" prep summary for
  the day, total play money, one-tap **Mark Made ✓** toggles, individual order delete, two-tap
  **Clear All**, and a **Coupon Codes** manager to create/delete codes that override the per-snowcone
  price (including `$0` / FREE).
- **Coupon Codes at Checkout:** Optional coupon code input at checkout that overrides the per-snowcone
  price when a matching Admin Portal coupon is entered (case-insensitive).
- **Confirmation:** Friendly celebration screen with pretend order number, item summary, and a
  button to start a new order.
- **Build marker:** Non-printing footer `Build <7-char sha>`.
- **Hosting:** Static Cloudflare Pages (public, no Cloudflare Access, no backend, no secrets).

## Phases

### Phase 1 — Initial Storefront & Deploy

**Exit criteria:**
- Storefront renders cleanly on desktop and tablet/mobile with big kid-friendly buttons.
- All 4 flavors selectable with live snowcone art, cart math accurate at $2 each, fake checkout
  accepts any/blank input and shows confirmation.
- `npm test`, `npm run typecheck`, and `npm run build` pass.
- Pushed to GitHub (`master`), connected to Cloudflare Pages, and live at
  `https://snowcones.nickweseman.com`.

## Approved decisions

- 2026-12-30: Initial stripped-down kid-friendly storefront built with React + Vite + TypeScript and
  zero external runtime dependencies beyond React. Fourth flavor finalized as Cotton Candy.
