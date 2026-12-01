# AGENTS.md — Nebutra-Sailor

AI coding agent onboarding guide for Cursor, Claude Code, Codex, Windsurf, and GitHub Copilot.

> Keep this file repo-relative. Do not add local absolute paths such as
> `/Users/...` or references to sibling checkout paths. If a workflow needs
> machine-local context, put it in the agent prompt, not in tracked docs.

---

## Project Overview

**Nebutra-Sailor** — Skip to production. The open-source (Apache-2.0) production layer for agent-built software: auth, global + China billing, multi-tenancy and an AI gateway in one command.

- **Runtime**: Node.js >= 22, pnpm 11.28.5+
- **Framework**: Next.js 16 (App Router, React 19, Turbopack)
- **Styling**: Tailwind CSS v4 + CSS variables from `@nebutra/tokens`
- **Language**: TypeScript 5.9 (strict mode)
- **Linting**: Biome (not ESLint)
- **Testing**: Vitest (unit) + Playwright (E2E)
- **Monorepo**: Turborepo with pnpm workspaces
- **License**: Apache-2.0 — repository, every npm package and every scaffolded project (root `NOTICE`; trademarks not granted, see `TRADEMARK.md`)

---

## Repository Structure

```
apps/                  # User-facing apps (Next.js / Storybook / Mintlify)
  landing/        # Public marketing site (Next.js 16, next-intl, 7 locales)
  web/                 # Authenticated SaaS dashboard (Next.js 16, Clerk auth)
  storybook/           # Component library documentation (Storybook 8.x)
  sailor-docs/         # Product/design documentation app
  studio/              # Sanity Studio v5 — CMS for blog/changelog/pages
  idp/                 # Identity Provider application

backends/              # No-UI backends (split by language à la vercel/vercel)
  gateway/             # TypeScript / Hono — BFF, auth, tenancy, rate-limit, routing
  python/              # Python / FastAPI — only for ML/LLM batch work (see ADR 2026-05-10)
    _shared/  ai/

packages/
  ai/                    agents, MCP, provider adapters
  commerce/              billing, contracts, legal, marketing, metering, waitlist
  design/                brand, icons, theme, tokens, UI, design sync
  iam/                   auth, identity, tenant, permissions, audit, vault, OAuth
  integrations/          cache, email, event bus, notifications, queue, search, storage, webhooks
  ops/                   CLI, create-sailor, presets, Sanity, Supabase, China compliance
  platform/              analytics, config, db, errors, gateway-core, health, logger, rate-limit
```

---

## Agent Operating Contract

1. Start from `main` unless the user explicitly asks for a branch. Check
   `git status --branch --short` before edits and preserve unrelated dirty
   changes.
2. Read the nearest `AGENTS.md` before changing a package or app. The root file
   gives global defaults; package-local files own the local contract.
3. Use TDD for behavior changes: write the failing test, run it red, implement,
   run it green, then refactor.
4. Prefer production-proven libraries and provider SDKs over hand-rolled
   infrastructure. If a provider adapter is only scaffolded, keep metadata
   honest instead of marking it production-ready.
5. Keep checked-in docs and examples portable. Use repo-relative paths and
   commands; do not mention sibling local checkouts.
6. If copying patterns from Supastarter or other starters, copy the proven
   product behavior, then localize to Nebutra package boundaries and tests.
7. Do not broaden a fix into unrelated formatting churn. Stage only intended
   files when committing.
8. **Product intelligence phase (2026-09-08).** Closure is rescinded. New
   product apps are allowed (labs/wip, README states the honesty layer); new
   packages only with a real consumer in the same PR. Keep one canonical
   implementation per domain, ship security invariants with failing +
   regression cases, and keep the full done-chain. Product information
   architecture stays Exploration until the cartography gate in `research/`
   is met. Canonical text:
   [docs/architecture/2026-09-08-product-intelligence-phase.md](docs/architecture/2026-09-08-product-intelligence-phase.md).

## Quick Start

```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm db:generate

# Start infrastructure (PostgreSQL, Redis, ClickHouse)
pnpm infra:up          # full stack
pnpm infra:lite        # lightweight (PostgreSQL only)

# Start development
pnpm dev               # all apps
pnpm dev:dashboard     # web + api-gateway only
pnpm dev:marketing     # landing + studio only

# Run tests
pnpm test              # unit tests (Vitest)
pnpm e2e               # E2E tests (Playwright)
pnpm test:arch         # architecture smoke tests

# Type checking & linting
pnpm typecheck         # TypeScript check (turbo)
pnpm lint              # Biome linting
pnpm lint:fix          # Auto-fix lint issues

# Build
pnpm build             # production build (all apps)
```

---

## Key Conventions

### Imports — Always Use the Right Package

```tsx
// UI components
import { Button, Input, Card } from "@nebutra/ui/primitives";

// Layout wrappers
import { PageHeader, EmptyState, LoadingState, ErrorState } from "@nebutra/ui/layout";

// Icons — Geist icons preferred, Lucide for generic
import { Search, Settings } from "@nebutra/icons";
import { ChevronRight } from "lucide-react";

// Theme switching
import { ThemeProvider, useTheme } from "@nebutra/tokens";

// Utility
import { cn } from "@nebutra/ui/utils";
```

### Styling — Semantic Tokens, Not Raw Values

```tsx
// Use CSS variables from @nebutra/tokens
<div className="bg-[var(--neutral-1)] text-[var(--neutral-12)] border-[var(--neutral-7)]">

// Brand gradient
<h1 style={{ background: "var(--brand-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>

// Never use inline hex values for brand colors
// Never import JS color tokens from @nebutra/ui/theme
```

### Animations — Always Use AnimateIn

```tsx
import { AnimateIn, AnimateInGroup } from "@nebutra/ui/components";

// Single element
<AnimateIn preset="emerge"><Component /></AnimateIn>

// Staggered list
<AnimateInGroup stagger="normal">
  {items.map(item => <AnimateIn key={item.id} preset="fadeUp"><Card /></AnimateIn>)}
</AnimateInGroup>

// Presets: emerge (default), flow, fade, fadeUp, scale
// Never use raw motion.div with hardcoded values
```

### Component Variants — Use CVA

```tsx
import { cva, type VariantProps } from "class-variance-authority";
const variants = cva("base-classes", { variants: { size: { sm: "p-4", md: "p-6" } } });
```

---

## Data Fetching Patterns

### Server Components (API Gateway)

```tsx
// Auto-generated typed client from OpenAPI spec
import { getTypedApi } from "@/lib/api/client";

// Server-side (auto-injects Clerk JWT)
const api = await getTypedApi();
const { data } = await api.GET("/api/v1/resource");
```

### Client Components (TanStack Query)

```tsx
import { useQuery } from "@tanstack/react-query";
import { browserApiClient } from "@/lib/api/client";

const { data, isLoading } = useQuery({
  queryKey: ["resource"],
  queryFn: () => browserApiClient.GET("/api/v1/resource"),
});
```

### API Types

Types are auto-generated from the Hono OpenAPI spec:
```bash
pnpm --filter @nebutra/gateway generate:spec   # Export OpenAPI JSON
pnpm generate:api-types                             # Generate TypeScript types
```

---

## Authentication & Authorization

- **Provider**: Clerk (via `@clerk/nextjs`)
- **Auth helpers**: `apps/web/src/lib/auth.ts`
  - `getAuth()` — Get userId, orgId, sessionClaims
  - `requireAuth()` — Server-side auth guard (redirects to /sign-in)
  - `requireOrg()` — Org check (redirects to /select-org)
  - `getTenantContext()` — Get tenantId + plan from org metadata

- **RBAC**: `apps/web/src/lib/permissions.ts`
  - Roles: `admin`, `member`, `viewer`
  - Scopes: `resource:action` format (e.g., `billing:manage`, `team:invite`)
  - Use `<PermissionGate require="scope">` component for UI gating
  - Use `hasPermission(role, scope)` for programmatic checks

---

## Database

One source: `packages/platform/db/prisma/` — `schema.prisma` (tables and each
table's `/// @rls` access rule), `platform.sql` (functions, role settings), and
generated `generated/rls.sql` + migrations. **Read the contract at the top of
`packages/platform/db/README.md` before changing the schema.** In short: edit
schema.prisma, let `db:migrate` generate the migration, never hand-write
policies/functions/grants into a migration, never `db push` a shared database.
Deploys run `db:deploy` first; `pnpm lint` and CI enforce the rest
(ADR 2026-09-25 database convergence).

```bash
pnpm db:generate       # client + generated/rls.sql
pnpm db:migrate        # dev: generate a migration from your schema change
pnpm db:deploy         # any database: migrate + platform.sql + rls.sql, then verify
pnpm db:check          # read-only drift report
pnpm db:studio         # Open Prisma Studio
```

---

## API Gateway (Hono)

Located at `backends/gateway/`. Middleware stack (in order):
1. Request/trace ID correlation
2. CORS (dynamic domain allowlist)
3. Compression (gzip/deflate/brotli)
4. Security headers (HSTS, X-Frame-Options, etc.)
5. Rate limiting (token bucket)
6. Idempotency (request deduplication)
7. Usage metering
8. Audit mutation logging
9. API versioning
10. Tenant context extraction

Route groups: `admin/`, `ai/`, `billing/`, `events/`, `legal/`, `webhooks/`

---

## Testing

### Unit Tests (Vitest)
- Config: `vitest.workspace.ts` (workspace-level), per-package `vitest.config.ts`
- Coverage thresholds: 80% lines/functions, 70% branches
- Run: `pnpm test` or `pnpm test:coverage`

### Architecture Tests
- Property-based tests using `fast-check`
- Validates dependency flow, token usage, no-inline-CSS
- Run: `pnpm test:arch`

### E2E Tests (Playwright)
- Config: `playwright.config.ts`
- Tests: `e2e/*.spec.ts` (landing, auth, dashboard)
- CI: 4-way sharded, Chromium
- Run: `pnpm e2e` or `pnpm e2e:ui`

---

## CI/CD

GitHub Actions workflows live in `.github/workflows/`. The load-bearing ones:
- `ci.yml` — Primary pipeline (lint → typecheck → build → test → e2e → coverage)
- `deploy-*.yml` — per-surface deploys. Xiaojiyun hosts Nebutra's standalone
  product surfaces behind Cloudflare Tunnel, while Cloudflare Workers serve the
  edge gateway (`deploy-gateway.yml`) and auth edge (`deploy-auth-cloudflare.yml`).
  The remaining gated surfaces (`deploy-origin-ecs`, `deploy-auth-*`,
  `deploy-sailor-docs`) are gated by their `DEPLOY_TARGET_*` selector (ADR
  2026-06-04). Vercel was retired on 2026-09-22 and Fly was retired on
  2026-11-30. No workflow deploys to Kubernetes or publishes container images:
  `deploy.yml` and `docker-build-push.yml` were retired on 2026-09-02, so
  `deploy-origin-ecs` is `workflow_dispatch`-only until an image publish
  returns, and `infra/iac/k8s/` is experimental, not exercised by CI.
- `golden-e2e.yml` — golden-path suite (`e2e/golden`, closure P1.5) against
  production builds of `apps/web` + `apps/landing`. Nightly, manual, and main
  pushes touching the golden surface — not a PR gate. Runs the public spec with
  no secrets; the session-gated specs need `E2E_SESSION_COOKIE_VALUE`,
  `E2E_DATABASE_URL`, `E2E_AUTH_SECRET` (header of the workflow has the details).
- `security-scan.yml` — CodeQL + dependency scanning
- `chromatic.yml` — Storybook visual regression
- `lighthouse-dashboard.yml` — Performance monitoring

Supply-chain policy lives in `docs/security/supply-chain-governance.md` and is
enforced by `pnpm supply-chain:verify`.

Change detection: Turborepo `--affected` + `dorny/paths-filter` for conditional jobs.

---

## Content Management (Sanity)

- **Studio**: `apps/studio/` (Sanity v5)
- **Client**: `packages/sanity/`
- **Schema types**: Post, Author, Category, Page, SiteSettings
- **Queries**: `getPosts()`, `getPostBySlug()`, `getCategories()`, `getSiteSettings()`

---

## What NOT to Do

```tsx
// Never import from @primer/react (removed)
import { Box } from "@primer/react";

// Never use inline hex for brand colors
<div style={{ color: "#0033FE" }}>

// Never use raw motion.div with hardcoded values
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>

// Never use console.log (use @nebutra/logger)
console.log("debug");

// Never hardcode secrets
const key = "sk-proj-xxxxx";

// Never create components without Storybook stories
```

---

## Useful Commands

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Start all apps in dev mode |
| `pnpm dev:dashboard` | Dashboard + API only |
| `pnpm dev:marketing` | Landing page + Studio |
| `pnpm build` | Production build |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | Biome lint |
| `pnpm test` | Run unit tests |
| `pnpm e2e` | Run E2E tests |
| `pnpm supply-chain:verify` | Verify pnpm/workflow supply-chain guardrails |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:studio` | Open Prisma Studio |
| `pnpm infra:up` | Start Docker infrastructure |
| `pnpm brand:sync` | Sync brand assets |
| `pnpm generate:api-types` | Regenerate API types from OpenAPI |

---

## File Naming Conventions

- Components: `kebab-case.tsx` (e.g., `auth-banner.tsx`)
- Tests: `*.test.ts` or `*.spec.ts`
- E2E tests: `e2e/*.spec.ts`
- Storybook: `*.stories.tsx`
- Config: `*.config.ts`
- Types: co-located with source, or `types.ts`

---

## Package Boundaries

| Need | Package | Import |
|------|---------|--------|
| UI chrome | `@nebutra/ui` | `@nebutra/ui/primitives` |
| Composed patterns | `@nebutra/ui` | `@nebutra/ui/components` |
| Chat surfaces | `@nebutra/ui` | `@nebutra/ui/chat` |
| Layout shells | `@nebutra/ui` | `@nebutra/ui/layout` |
| CSS variables | `@nebutra/tokens` | `@import "@nebutra/tokens/styles.css"` |
| Icons | `@nebutra/icons` | Named exports |
| Database | `@nebutra/db` | Prisma client |
| Auth adapter | `@nebutra/identity` | Provider adapters |
| Billing | `@nebutra/billing` | Creem (cards, merchant of record) + WeChat Pay/Alipay operations |
| Email | `@nebutra/email` | Send templates |
| AI | `@nebutra/agents` | streamText, generateText, embed, BaseAgent, AgentOrchestrator |
| Logging | `@nebutra/logger` | Structured logger |
| Errors | `@nebutra/errors` | Typed errors |
| Audit | `@nebutra/audit` | Log audit events |
