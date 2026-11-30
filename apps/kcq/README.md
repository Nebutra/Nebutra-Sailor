# KCQ product workbench

Nebutra's product shell (shared React navigation with the canonical Vue chart) around the canonical KCQ chart library. Account
identity and organization membership come from `@nebutra/auth/browser` and
the shared auth center. No independent user store or auth secret is created.

Set `KCQ_SOURCE_DIR` to a checkout of the canonical repository with the
browser persistence-scope API, then run `pnpm --filter @nebutra/kcq build`.
The deploy workflow checks out an immutable revision, installs its toolchain,
and builds this app, rather than the library preview. KCQ source aliases are
generated from the upstream export map. Product code imports public APIs.

Honesty layer: organization membership is validated by Better Auth; local
layouts, watchlists, chart preferences and Agent sessions are partitioned by
account and workspace. Workspace changes reload the page to discard singleton
caches. These are browser-local preferences, not cloud synchronization or a
permission boundary against same-origin scripts. Organization provisioning,
team administration and billing remain in Nebutra. Managed AI is served by the
gateway through Nebutra Router (see BYOK.md, "Managed AI"); no model credential is
provisioned in or exposed to the browser.

Market data connectors run inside the same Singapore Fly Machine as the static host (one Machine, supervised processes; see `docs/ops/nebutra/2026-10-09-kcq-consolidation.md`) and are proxied by nginx over loopback:
GOTDX at `/market/tdx` (A shares, indices and extended markets), TradingView
at `/market/python` (global historical bars), and the canonical Binance V1
connector at `/market/binance` (spot bars, real trades, trade archives and
depth). All three enter the chart source catalog. Binance real trades power
the library's footprint display mode; the connector has no trading credentials.
Old scoped loopback defaults migrate to hosted endpoints;
custom addresses and user source choices are retained.

Connector revisions are pinned in `connector-sources.json`. `deploy-kcq-fly.yml`
builds one image containing the product, nginx and the three connectors and
deploys it; it then verifies real search, recent bars and Binance depth/trades on
the Machine, not just process liveness. `verify_only` re-runs that check without
deploying. `infra/fly/kcq-supervisor.py` restarts each process independently
and prefixes its logs (`[tdx]`, `[binance]`, `[python]`, `[nginx]`). Upstream directory SQLite
files and Binance trade archives are disposable caches, regenerated after Machine replacement. GOTDX
runs in Shanghai timezone to preserve upstream timestamp interpretation.
Nginx restricts exposed paths, request sizes, rates and concurrent connections;
connectors are not published as Fly services and receive no account/trading secrets.

BaoStock is withheld until upstream login succeeds; FinShare is withheld while
its tested continuous-contract history is stale. MT5 requires a Windows host
with a logged-in terminal and cannot run on these Linux Machines. THS daily
bars require a separately provisioned API key and are not hosted. These data
sources are not advertised as provisioned.

Frontend layout and interaction requirements live in [DESIGN.md](./DESIGN.md).

## First chart and product support

An empty chart offers A-share, Binance BTC/USDT and NASDAQ Apple shortcuts.
Each shortcut resolves the exact instrument through the hosted provider's public
catalog, retaining its identity, routing metadata and trading session. It never
replaces a saved selection. Requests time out after 12 seconds and can be
cancelled; stale responses cannot overwrite a later toolbar selection. Bar
failures offer the canonical controller's reload action.

The account menu and empty state open compact research guidance. This reuses the
Agent's existing editable prompt templates and read-only control; no AI request
is sent by selecting a market, opening help or choosing a template. Managed AI
still requires sign-in and available wallet balance.

Feedback opens a GitHub Issue draft for the user to review and submit. No report
is submitted automatically. Optional diagnostics show only the pinned chart
revision, resolved theme and compact/wide viewport category. They exclude
account details, URLs, chart symbols, research history, provider endpoints and
credentials. Reports are public; the form asks users to omit private data.

Activation events use the strict `kcq.activation` contract in
`@nebutra/analytics/events` and its shared transport. Tracking defaults off,
requires stored analytics consent, respects Do Not Track / Global Privacy
Control, and has no pre-consent queue. The random identifier exists only in
memory for the current page. Events contain allowlisted step names and optional
shortcut IDs; no user/workspace IDs, prompts, symbols or URLs. Old Agent runs
are excluded when sessions are restored.

Set the public build inputs `VITE_PUBLIC_POSTHOG_KEY` and
`VITE_PUBLIC_POSTHOG_HOST` to enable the receiver. The deployment workflow maps
the existing `NEXT_PUBLIC_POSTHOG_KEY` repository variable/secret and
`NEXT_PUBLIC_POSTHOG_HOST` variable to those inputs. Without a project key,
events are a no-op even after consent. This delivers event instrumentation,
not a conversion dashboard or verified production analytics ingestion.

## Routes

| Path | Surface | Rendering |
|---|---|---|
| `/` | 302 to `/app` | nginx |
| `/app`, `/app/*` | Workbench (auth boot, chart persistence, Agent) | SPA, `index.html`, `noindex` |
| `/settings/profile` | Account settings | SPA, `index.html` |
| `/home` (en, `x-default`), `/zh/home`, `/benchmark`, `/zh/benchmark` | Public pages | Prerendered static HTML, `public.html` entry |

Everything else is a real 404. The public table lives in `src/public/routes.ts`; robots,
sitemap, prerender and the dev server derive from it, and nginx plus
`tests/architecture/seo-locale-closure.test.ts` pin the same paths. Public pages never run the
auth or persistence boot; the build fails if anything reachable from `public.html` pulls in auth,
the chart, the workbench, Agent providers or React (`publicBoundary` in `vite.config.mjs`).
`build` runs the client build, an SSR build of `src/public/entry-server.ts`, then
`scripts/prerender.mjs`, which writes `dist/<path>.html` with @unhead/vue head tags (title,
description, canonical, hreflang en/zh-Hans/x-default, OG/Twitter, theme-color, color-scheme).

Locale: English is the default URL. Without a stored choice, a browser that prefers Chinese is
sent from the default URL to `/zh/...`; a `/zh/...` URL is never detected away from, so crawlers
see both variants. Choosing a language in the page header stores it (`kcq:locale`) and it wins
on later visits. `<html lang>` follows the route.

Account settings live at `/settings/profile` on the KCQ host. Route and profile
regressions run from the repository root with
`pnpm exec vitest run --config apps/kcq/vitest.config.ts`.

## Upstream maintenance

`chart-source.json` records the deployed immutable commit separately from the
canonical `upstreamRepository`. Upstream PRs #297 and #298 (workspace/navigation
and BYOK) are merged. The 2026-10-22 integration starts from upstream
`8d4fba5d` and cherry-picks the fork's managed
Agent, canonical branding, history prefetch and live instrument identity.
The fork also exports the canonical trade-source factory and read-only active
layout settings for the account page. See
`docs/ops/nebutra/2026-10-22-kcq-upstream-convergence.md` for the source ledger.
Never replace the pin with upstream main until the product compatibility gate passes.

The host initializes the canonical built-in script service after configuring
account/workspace persistence and before mounting the chart. It provides the
same service to the editor and disposes its worker on unmount. Script editor
assets and workspace aliases come from upstream's build plugins. The CSP
permits native compilation and QuickJS/WASM only in the dedicated script
worker; page scripts retain their existing policy. The complete Vue product is
distributed under AGPL-3.0-or-later. The generated package reference records
the individual source modules' licenses.

From the repository root, run `node apps/kcq/scripts/verify.mjs` for the same
library tests, product tests, typecheck and production build used by CI and Fly
releases. `kcq-compatibility.yml` runs this gate on relevant PRs/main pushes.

Check an upstream release with
`node apps/kcq/scripts/upstream.mjs --ref main` (or an immutable SHA/tag).
The script uses a new isolated checkout under ignored `.nebutra/kcq-candidates`,
fetches the canonical upstream, resolves its SHA, and runs the full gate.
Use `--source fork` with `--ref` to check an integration branch in the
configured product fork. The preflight lists every missing contract together.
It does not change the production pin or deploy. A missing product contract is
an upgrade blocker, even when the upstream demo builds successfully.

After a successful check, `node apps/kcq/scripts/upstream.mjs --ref <SHA> --apply`
prepares a pin change only if validation passes and the pin was not concurrently
edited. Review the change and wait for compatibility CI before releasing the
artifact. The [Xiaojiyun rollout](../../docs/ops/nebutra/2026-11-30-kcq-upstream.md#xiaojiyun-rollout)
describes how Nebutra builds and activates that artifact.
For a remote check, dispatch `kcq-compatibility.yml` with `candidate_ref` and,
for an integration branch, `candidate_source=fork`. Node 26 is required for
this chart and its detached editor build.

Chart/public API changes belong in a KCQ PR. Product auth, tenant access,
credential vault, billing and hosting belong in Nebutra. Connector revisions
remain independently pinned; a chart upgrade does not implicitly upgrade them.
Rollback by restoring the previous chart pin and product source in Git, passing
the same gate, then redeploying. This does not roll back database migrations.
