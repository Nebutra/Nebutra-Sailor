# Product app (`@nebutra/web`)

The signed-in product: workspace, usage, billing, settings, developer tools.
One runtime — Next.js App Router. The API gateway (`backends/gateway`) is
mounted in-process at `/api` unless `GATEWAY_MODE=external`.

## Develop

From the repo root, `pnpm dev` starts this app with the site, a local
database and the gateway — no keys needed — and prints
`http://localhost:3001/welcome`. On its own:

```bash
pnpm --filter @nebutra/web dev     # next dev on PORT (default 3001)
pnpm --filter @nebutra/web build   # next build (standalone)
pnpm --filter @nebutra/web start   # the standalone server production runs
```

## Deployment

Ships as a Fly Machine (`infra/fly/web.toml`) through
[`deploy-fly.yml`](../../.github/workflows/deploy-fly.yml) (`app=web`), behind
the Cloudflare Workers edge. `pnpm --filter @nebutra/web build` produces
the standalone bundle the Machine runs (`pnpm --filter @nebutra/web start` runs it locally).
