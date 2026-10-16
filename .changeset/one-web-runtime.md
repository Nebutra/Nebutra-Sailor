---
"create-sailor": minor
"nebutra": patch
"@nebutra/fonts": patch
---

One product-app runtime: Next.js. A scaffold's `pnpm dev` now runs the product app production runs — the redesigned shell, `/welcome` (capability table, one-click demo sign-in), `/usage`, `/billing` (provider-agnostic checkout from the gateway: Creem for cards, WeChat Pay / Alipay first under `NEBUTRA_LOCALE=cn`, a labelled checkout preview with no keys) and `/settings` — with the API gateway mounted at `/api` on the app's own port. The thin Vite + TanStack Router preview is gone.

- `create-sailor`: the preview env points the API at the app's origin (no `:3002`), `.env.local` gains a generated `SERVICE_SECRET`, next steps name the new welcome page, and npx's `npm_config_*` settings no longer leak into the project's pnpm install.
- `nebutra`: the first `pnpm nebutra status` builds the CLI without rebuilding (and wiping) the packages a running `pnpm dev` serves.
- `@nebutra/fonts`: MiSans faces stay out of local development when no asset bucket is set, instead of logging a failed CDN request on every CJK page.
