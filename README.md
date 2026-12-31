# Noah's Snowcones

A super simple, kid-friendly pretend snowcone shop (`snowcones.nickweseman.com`).

- **Product:** Snowcones, $2 single flavor or $2.50 half & half (two flavors in one cone)
- **Flavors:** Grape, Tiger's Blood, Lemon Lime, Cotton Candy, and Bring Your Own
- **Checkout:** Required Customer Name + zero-validation credit card form, plus coupon codes
- **Admin Portal:** Same URL (header button). Daily prep counts per flavor, all orders with
  Mark Made, and a coupon code manager (price override, including free)
- **Storage:** Shared Cloudflare D1 (`noahs-snowcones-db`) via Cloudflare Pages Functions
  (`/api/orders`, `/api/coupons`, `/api/health`) so orders from every phone appear in one shared
  Admin Portal

## Development

```bash
npm install
npm run dev
npm test
npm run build
```

## Deploy & Rollback

- **Deploy:** Push to `master` auto-deploys to Cloudflare Pages project `noahs-snowcones`
  (`npm run build`, output directory `dist`) at `https://snowcones.nickweseman.com`.
- **Rollback:** Roll back to a previous deployment in Cloudflare Pages, or `git revert <sha>` and push
  to `master`.
- **Secrets required:** None (static public site, no Cloudflare Access).
