# KCQ upstream integration (2026-11-30)

## Release based on canonical main

The main reference is `534e8b27f9dd1172e6e981486f85a70bfbc14216`. It is the
first parent of the integration commit and an ancestor of
[the chart revision](https://github.com/TsekaLuk/KLineChartQuant/commit/04d191a78fa3bb2ab80f408c1995a1816c00645d)
pinned in `apps/kcq/chart-source.json`. The [Sailor release branch](https://github.com/Nebutra/Nebutra-Sailor/tree/codex/kcq-xjy-main)
pins the three connector revisions in `apps/kcq/connector-sources.json`.
The [compatibility run](https://github.com/Nebutra/Nebutra-Sailor/actions/runs/46398520775)
checks the exact product pin, generated docs and UI.

The chart and connectors ship together. GOTDX and Binance use their canonical
V1.1 snapshots. TradingView uses the existing shared poller with a V1.1 batch
subscription and frame envelope. The Twelve Data gateway retains its original
wire field names. The managed BYOK transport translates them at the boundary.

The Agent host runs in a SharedWorker scoped to the account and workspace.
Legacy settings are retained for rollback. Existing JSONL sessions open from a
separate copy. Layouts are read from v2 or v3 and stored in the v5 database.
The candle viewport repositions from the new geometry on its first migration.

Xiaojiyun serves this build from `releases/main-534e8b27-04d191a7`. The
rollback block below restores `releases/v0.11.0-b2550c20`. The workbench,
health endpoint and both doc indexes returned
HTTPS 200. Anonymous market connection and wallet requests returned 401.
The Apple shortcut loaded 500 TradingView bars. GOTDX and TradingView each
returned a V1.1 hello frame for the requested instrument.

Both pre-release and public browser checks loaded 1,004 GOTDX bars across two
requests at 5,000px. The first public attempt timed out before it received
bars. A full retry passed, including the separate case that zoomed out,
fetched an older page and restored its saved layout after reloading. Both
editor modes and the Agent panel passed under the production CSP. Paid calls
and signed-in flows were outside this rollout's acceptance.

## Previous stable release

The chart pin is `b2550c2035a33128ca062bc8fbe6ac7a81858a02` in the product
fork's `codex/nebutra-v0.11.0-wired` branch. The matching Nebutra source is
`fa9495541fb452ebc36cd90fe883a9ef55b200ee` on `codex/kcq-xjy-v0.11.0`.
The branch advances to `f350ac440bbe86e1b7d2d80b5c1879e90a675984` for
workflow changes. Browser checks use the Chrome included with Ubuntu 24.04.
`v0.11.0` became their shared base with canonical `main`. The canonical
head at `534e8b27f9dd1172e6e981486f85a70bfbc14216` has another 142 commits.
The newer
[`v0.11.1-alpha.2`](https://github.com/363045841/KLineChartQuant/releases/tag/v0.11.1-alpha.2)
is an alpha release.

The integration uses the registered market-data API and the public `/agent`
entry. Existing V1 connectors keep their endpoint configuration and page-size
limits. Layouts created before the upgrade are decoded from the scoped v2
record, with its pane ratios preserved. The chart writes changes to a separate
v3 record. The original v2 record stays readable by the rollback release.

The detached editor loads a same-origin document with the release's compiled
script and stylesheet. Both embedded and detached editors passed on Xiaojiyun
with the existing CSP. The initial 5,000px chart loaded 1,080 real GOTDX bars
over two requests, respecting the connector's 798-bar limit. Zooming out,
saving a layout and reloading it also passed the pre-release market check.

## Integration sequence

1. Integrate `v0.11.0` in the product fork. Resolve the seven merge conflicts,
   including live-bar exports, history continuation, layout restoration,
   screenshot fonts and generated tokens. Preserve the managed Agent and
   layout contracts, migrate the public chart demo to the new chart data API,
   and connect the detached editor. Use Node 26 for these checks.
2. Bring in the new market stream protocol
   ([upstream #409](https://github.com/363045841/KLineChartQuant/pull/409)).
   Version the connector and chart upgrades together. Test resolved instrument
   IDs, reconnects, history-to-live continuity and subscription cleanup.
3. Integrate Script API v2 and the per-origin Agent host
   ([upstream #396](https://github.com/363045841/KLineChartQuant/pull/396)),
   then pick up the indicator/alert pipeline
   ([upstream #413](https://github.com/363045841/KLineChartQuant/pull/413))
   and the headless market and indicator read API
   ([upstream #417](https://github.com/363045841/KLineChartQuant/pull/417)).
   Keep managed AI authorization in Nebutra and test data-source permissions
   alongside the guest and signed-in workbench.

## Initial compatibility findings

- `v0.11.0` removes the editor-page Vite plugin imported from
  `packages/vue/scripts/script-editor-page-plugin.mjs`.
- The unmodified `v0.11.0` passed `pnpm build:packages` and its detached-editor
  worker test on Node 26. The source-based host needs to resolve the prebuilt
  editor entry from `dist`, as upstream's preview does, and verify that the
  detached editor and its workers load under the deployed CSP.
- Nebutra's typecheck against that build reported 17 errors. The stable tag
  lacks the fork's `createTradeDataSource`, `readActiveLayoutSettings` and
  `ReadOnlyProviderCredentialStore` exports. It also changes the workbench
  and Agent exports, removes `ChartMountOptions.data` and replaces the
  chart controller's `setData` and `resetToFetcher` APIs.
- The upstream Vue package manifest changes from `Apache-2.0` in the deployed
  pin to `AGPL-3.0-or-later` in `v0.11.0`. Include the new package's license and
  source reference when choosing the upgrade's distribution boundary.
- Canonical `main` also removes `scripts/indicator-entrypoints-plugin.mjs`.
- The proposed `main` merge has 32 conflicting paths. The original fork
  changes cover managed AI, scoped layout access, public market exports,
  and request-limited history. Test those behaviors on the integrated
  branch before updating the immutable pin.

The canonical candidate failed the product preflight in
[KCQ compatibility run 46374792602](https://github.com/Nebutra/Nebutra-Sailor/actions/runs/46374792602).
Use the fork check for the next compatible candidate.

```bash
node apps/kcq/scripts/upstream.mjs --source fork --ref <integration-sha>
```

Ship the chart, matching docs, and connector smoke results together after
the candidate passes. Keep the prior production pin available for rollback.

## Xiaojiyun rollout

[The initial release](https://github.com/Nebutra/Nebutra-Sailor/actions/runs/46374741070)
builds the pinned chart, docs and connector image on GitHub Actions. Its
build steps match `.github/workflows/deploy-kcq-fly.yml` through proxy
validation. The runner builds `infra/fly/Dockerfile.kcq` from the staged
context, exports the Linux amd64 container filesystem and uploads it as
`bundle-kcq`.

The VPS stores releases under `~/nebutra/kcq/releases`. The user unit
`nebutra-kcq.service` runs the release at `~/nebutra/kcq/current`. The
`namespace.py` launcher runs the image with bubblewrap and slirp4netns.
Only nginx reaches the host, at loopback port `3395`. Connector state lives
in `~/nebutra/kcq/state`. The staged configuration from `prepare-rootfs.py`
forwards BYOK and managed AI to the Hono gateway over the private
`nebutra-kcq-gateway.socket`.

Smoke the workbench, public pages, localized docs and real GOTDX,
TradingView and Binance Spot history on the staged origin. Verify the
anonymous BYOK endpoint returns 401. San Jose egress receives HTTP 451 from
Binance USDT-M Futures (`fapi.binance.com`), while Binance Spot
(`data-api.binance.vision`, `data-stream.binance.vision`, `data.binance.vision`)
is reachable directly; `kcq-supervisor.py` sets `BINANCE_MARKETS=spot` so
catalog searches and live streams serve Spot cleanly without touching Perp.

The `nebutra-xiaojiyun` Tunnel routes `kcq.nebutra.com` to the loopback
listener. The workbench verifies its browser session before chart boot.
The Auth Worker handles `auth.nebutra.com/api/auth/*`. The auth UI uses
the VPS origin for the rest of that hostname. Run the headless browser
check against the public hostname after activation.

The initial public check loaded the workbench as a guest and fetched 500
GOTDX bars through the chart UI. The origin served TradingView history for
NASDAQ AAPL and OANDA XAUUSD. The workbench, homepage and docs returned
HTTPS 200. The UI smoke passed all four viewport and theme combinations.
Signed-in and paid flows require separate acceptance.

Landing and Auth are also public. Web and the API origin are running on the
VPS with loopback listeners. Web's `/workspace` and `/api/health` return 200
on port `3303`. The API's `/api/misc/health` reports a reachable database and
an offline cache on port `3301`. These two public hostnames remain pending.

For subsequent releases, prepare the new filesystem in a sibling release
directory, switch `current` atomically, and restart the user unit. If public
checks fail, point `current` back at the previous release and restart.

The v0.11.0 release is under `releases/v0.11.0-b2550c20` in the KCQ deployment
directory. It reuses the connector runtime from `releases/453eb1c-153bfb63`
and preserves the older hashed assets needed by cached pages. After activation,
the public `/health`, `/app`, `/home`, `/docs` and `/zh/docs` returned HTTPS 200.
On public HTTPS, the market smoke loaded all 1,080 bars, zoomed and restored a
saved layout. The Apple shortcut rendered 500 TradingView bars. Both editor
modes loaded under the deployed CSP. Anonymous BYOK and wallet requests returned
401. The rollout exercised the guest path.
The [release compatibility run](https://github.com/Nebutra/Nebutra-Sailor/actions/runs/46390949811)
passed the pinned product, documentation build and four-viewport UI checks.

To roll back the main release, run the following on Xiaojiyun as the service
owner. It checks both release directories before moving the symlink. The
previous v0.11.0 build uses its v3 layout record. Edits saved by the main
release stay in its v5 record and are available when that release returns.

```bash
(
  set -eu
  cd "$HOME/nebutra/kcq"
  target=releases/v0.11.0-b2550c20
  test -L current
  test "$(readlink current)" = releases/main-534e8b27-04d191a7
  test -d "$target"
  swap=$(mktemp -d .rollback.XXXXXXXX)
  trap 'unlink "$swap/current" 2>/dev/null || :; rmdir "$swap"' EXIT
  ln -s "$target" "$swap/current"
  mv -Tf "$swap/current" current
  systemctl --user restart nebutra-kcq.service
  curl -fsS --retry 15 --retry-connrefused --retry-delay 1 http://127.0.0.1:3395/health
)
```

After the origin responds, confirm public `/app` and `/docs` return 200. Run
the guest market smoke against the restored chart pin in addition to the
health endpoint.

### Landing content

The landing build script on Xiaojiyun reads `config/landing-content.env`
inside the deployment directory. Set `NEXT_PUBLIC_SANITY_PROJECT_ID` to the
Nebutra project and `NEXT_PUBLIC_SANITY_DATASET=production`. Use the same
environment file in `nebutra-landing.service`. The public values match
the CMS configuration in `.github/workflows/deploy-fly.yml`.

Build the standalone bundle with this configuration before switching the
service. A runtime change can recover individual article URLs while the
prerendered blog index and RSS still contain the original build's content.
Check `/blog`, `/zh-Hans/blog`, `/api/blog/rss`, and the English and Chinese
versions of `why-we-build-nebutra` before and after moving traffic.

The [recovery build](https://github.com/Nebutra/Nebutra-Sailor/actions/runs/46381566300)
ran on a standard GitHub runner after the VPS build hit Node's heap limit.
The public indexes and RSS each returned 10 English essays. All 22 English
and Chinese article URLs rendered their expected titles and article markup.
