# Noah's Snowcones

A super simple, kid-friendly pretend snowcone shop (`snowcones.nickweseman.com`).

- **Product:** Snowcones — $2 each
- **Flavors:** Grape, Tiger's Blood, Lemon Lime, and `????` (easy to update in `src/flavors.ts`)
- **Checkout:** Pretend credit card form with no validation, just for fun

## Development

```bash
npm install
npm run dev
npm test
npm run build
```

## Deploy & Rollback

- **Deploy:** Push to `master` auto-deploys to Cloudflare Pages (`npm run build`, output directory `dist`).
- **Rollback:** Roll back to any previous deployment in Cloudflare Pages or `git revert <sha>` and push to `master`.
- **Secrets required:** None (static public site, no Cloudflare Access).
