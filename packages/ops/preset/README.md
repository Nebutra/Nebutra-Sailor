# @nebutra/preset

Configuration schema, capability derivation, deployment target resolution, and `@nebutra/*` package version SSOT for Nebutra Sailor workspaces.

## Overview

`@nebutra/preset` is a lightweight configuration-resolution layer consumed at build time, by infrastructure scripts, and by the `nebutra` / `create-sailor` CLIs. It contains zero runtime dependencies on application or database packages:

1. **`NebutraConfigSchema` (`defineConfig` / `resolveConfig` / `loadPresetConfig`)** — Validates `preset.config.ts` or `nebutra.config.json` (apps, feature flags, design language theme, locales, API protocols, Better Auth provider, deploy targets, and `brandConfigPath`).
2. **`resolveProductCapabilities`** — Derives cohesive product capabilities (workspace mode, onboarding flow, auth capabilities, billing subject/metering, and notification surfaces/channels) from the resolved config.
3. **`deploy-target` (`DEPLOYABLE_SERVICES` / `resolveDeployTarget`)** — Enforces per-surface deployment target constraints (`frontend`, `edgeGateway`, `originBackend`) and resolves `DEPLOY_TARGET_*` environment overrides.
4. **`nebutra-package-versions` (`NEBUTRA_PACKAGE_VERSIONS`)** — Dependency-free single source of truth for published `@nebutra/*` npm caret ranges re-exported by `nebutra` and `create-sailor`.

## Configuration Usage

```typescript
import {
  defineConfig,
  getActiveApps,
  getFeatureEnvVars,
  resolveConfig,
  resolveProductCapabilities,
} from "@nebutra/preset";

export default defineConfig({
  theme: "linear",
  locales: ["en", "zh"],
  defaultLocale: "en",
  apps: {
    web: true,
    landing: true,
    admin: true,
  },
  features: {
    ai: true,
    billing: true,
    sso: true,
    realtime: true,
  },
  deployTargets: {
    web: "fly",
    "sailor-docs": "cloudflare-workers",
    gateway: "cloudflare-workers",
  },
  brandConfigPath: "brand.config.ts",
});

const resolved = resolveConfig(defineConfig({ theme: "factory" }));
const capabilities = resolveProductCapabilities(resolved);
const envVars = getFeatureEnvVars(resolved);
const activeApps = getActiveApps(resolved);
```

### Design Languages (`ThemeId`)

`theme` accepts any registered `@nebutra/theme` design language ID (`LANGUAGE_IDS` — `"factory"`, `"cosmos"`, `"gsap"`, `"linear"`, `"notion"`, `"raycast"`, `"stripe"`, `"vanta"`, `"vercel"`) or `"custom"`. Defaults to `"factory"`.

### Config File Discovery (`loadPresetConfig`)

`loadPresetConfig(rootDir?)` resolves configuration in order:

1. `preset.config.{ts,mjs,js}`
2. `nebutra.config.{ts,mjs,js}` (legacy, marked `deprecated: true`)
3. `nebutra.config.json` (`create-sailor` manifest fallback)

## Deploy Targets (`@nebutra/preset/deploy-target`)

Deployable services are restricted to runnable apps and edge gateways (never domain library packages):

- **Frontend services** (default `"fly"`, allowed: `vercel`, `standalone`, `cloudflare-pages`, `cloudflare-workers`, `railway`, `fly`):
  `web`, `landing`, `auth`, `idp`, `admin`, `design`, `studio`, `sailor-docs`, `router`, `forge`, `kcq`, `kcq-docs`
- **Edge gateway** (default `"cloudflare-workers"`, allowed: `cloudflare-workers`, `vercel-functions`, `ecs-docker`, `k8s`, `aws`, `gcp`, `railway`, `fly`):
  `gateway`
- **Origin backend** (default `"fly"`, allowed: `ecs-docker`, `k8s`, `aws`, `gcp`, `railway`, `fly`):
  `python-ai`

Each service reads its `DEPLOY_TARGET_<SERVICE>` environment variable (for example, `DEPLOY_TARGET_WEB`, `DEPLOY_TARGET_SAILOR_DOCS`, `DEPLOY_TARGET_GATEWAY`).

## Published Package Versions SSOT (`@nebutra/preset/nebutra-package-versions`)

Scaffolded user projects must never receive `"workspace:*"`. Import published caret ranges from the zero-dependency subpath:

```typescript
import {
  getNebutraPackageVersion,
  getNebutraPackageVersionOrNull,
  NEBUTRA_PACKAGE_VERSIONS,
} from "@nebutra/preset/nebutra-package-versions";

const uiRange = getNebutraPackageVersion("@nebutra/ui"); // "^4.0.1"
```

Keep ranges synchronized with workspace `package.json` versions via:

```bash
pnpm package-versions:sync   # update ranges from public package.json manifests
pnpm package-versions:check  # verify zero drift in CI / release gates
```
