# AGENTS.md — packages/ops/create-sailor

Execution contract for Nebutra's published `create-sailor` scaffolding CLI.

## Scope

Applies to everything under `packages/ops/create-sailor/`.

`create-sailor` v2 implements the **zero-question converged scaffold** (ADR 2026-09-24 Sailor convergence): every scaffolded project gets the same complete production monorepo with zero capability pruning or provider-selection prompts. The only interactive question (when `[name]` and `--yes` are both omitted) is the target directory. Which vendor powers each capability at runtime is determined by environment keys in `.env.local`, not scaffold-time branching.

## Source Of Truth

- Published package surface and binary entry:
  `package.json` (`engines.node >= 22.0.0`),
  `bin/create-sailor.js`,
  `src/index.ts`,
  `tsup.config.ts` (`target: "node22"`, bundles `@nebutra/*` via `noExternal` so published `npx create-sailor` never leaks `workspace:*` dependencies)
- CLI option flags, NDJSON event schema, and fixed scaffold pipeline:
  `src/steps/cli-setup.ts` (`--preset`, `--pm`, `--yes`, `--dry-run`, `--json`, `--no-install`, `--no-git`, `--no-color`),
  `src/steps/scaffold.ts` (`runScaffold`),
  `src/steps/types.ts`
- Terminal banner, help text, and completion output:
  `src/ui/banner.ts`,
  `src/ui/help.ts`,
  `src/ui/done.ts`
- Canonical scaffold manifest writer (`nebutra.config.json`, `stack: "sailor-2026-09"`):
  `src/utils/config.ts`
- Template download, staging safety, `.templateignore` stripping, and `*.for-template.*` variant swapping:
  `src/utils/git.ts`
- Target path resolution and home/root directory safety guard:
  `src/utils/project-target.ts`
- Sailor Studio look preset (`--preset <preset>` — accepts design-language IDs like `linear` / `vercel`, Studio short codes, Studio `?preset=` URLs, inline JSON, and `.json` files; writes `packages/design/tokens/project/preset` and renders `project.css`):
  `src/utils/preset.ts`
- Initial project brand setup (`brand:init --yes --name <Brand>` + `brand:apply`, or `.sailor/brand.json` pending marker when `--no-install`):
  `src/utils/brand.ts`
- Governance-lint wiring (emits `governance.config.json` and patches root `package.json` `lint` script):
  `src/utils/governance-lints.ts`
- Hybrid global + mainland-China compliance components & pre-interpolated policy MDX writers:
  `src/utils/compliance.ts`
- Prisma schema target discovery (`packages/platform/db` → `packages/db` → `apps/web`) and seed script generator:
  `src/utils/seed.ts`
- Zero-key local environment (`DATABASE_URL="pglite:"` + generated secrets), extras, license & onboarding helpers:
  `src/utils/env.ts`,
  `src/utils/env-secrets.ts`,
  `src/utils/scaffold-extras.ts`,
  `src/utils/license-emit.ts`,
  `src/utils/welcome.ts`,
  `src/utils/first-run.ts`,
  `src/utils/analytics-emit.ts`,
  `src/utils/npm.ts`
- Published `@nebutra/*` caret ranges:
  re-export only from `packages/ops/preset/src/nebutra-package-versions.ts` via `src/utils/nebutra-versions.ts`. **Never** maintain a local version map.
- Checked-in scaffold overlay assets:
  `templates/` (`backends/gateway`, `deploy/Dockerfile.web`, `deploy/docker-compose.yml`, `e2e`, `infra`, `tests/architecture/no-cycles.test.ts`, `LICENSE-APACHE-2.0.txt`)
- Package-local tests:
  `src/**/*.test.ts`

## Contract Boundaries

- **Target directory safety (`src/utils/git.ts`, `src/index.ts`):** Never delete, truncate, or mutate anything in `targetDir` before a template archive or `SAILOR_TEMPLATE_LOCAL_DIR` tree has been fully staged, `.templateignore`-stripped, and `*.for-template.*`-swapped inside `os.tmpdir()`. `SIGINT` rollback may only remove entries recorded as newly created by `mergeIntoTarget`.
- **Fail fast before download (`src/index.ts`, `src/utils/preset.ts`):** Validate `--preset`, `pnpm` availability (when `--pm` is unset), and unsafe target directories (`~`, `/`) before starting network I/O.
- **No provider-pruning or legacy vertical flags:** Do not reintroduce deleted provider-marker stripping or retired Web3 / E-Commerce / RecSys feature flags. All capabilities ship in one converged codebase.
- **Concrete compliance output (`src/utils/compliance.ts`):** Policy MDX files must be emitted with concrete interpolated values (no raw `{{COMPANY_*}}` mustache tokens left behind) and frontmatter metadata so `pnpm brand:apply` (`scripts/brand-apply.ts`) can re-sync them when `brand.config.ts` changes.
- **Categorized workspace layout:** Helpers touching workspace packages (`seed.ts`, `Dockerfile.web`, `templates/tests/architecture/no-cycles.test.ts`, `scripts/brand-apply.ts`) must support the 2-level categorized `packages/<category>/<name>/` layout first, falling back to `packages/<name>/` where appropriate.

## Generated And Derived Files

- `dist/` is derived ESM binary output produced by `tsup`.
- Scaffolded project trees in temporary test directories are derived and never checked in.
- Update `templates/` or `src/utils/*` transforms rather than patching generated artifacts by hand.

## Governance Lints Emitted Into The Scaffold

The scaffold ships four generalized, config-driven governance lints under `scripts/governance/**` (`_config.mjs` + `lint-no-raw-inputs.mjs` + `lint-repository-seam.mjs` + `lint-brand-literals.mjs` + `lint-microcopy.mjs`):

- `src/utils/governance-lints.ts` (`applyGovernanceLints`) writes `governance.config.json` and rebuilds the output's root `package.json` `lint` chain (stripping monorepo-only `scripts/lint-*.mjs` commands while keeping the `biome check .` head).
- All four lints are **always wired** because every scaffold ships the UI layer, `apps/`, and Postgres/Prisma:
  - `rawInputs` — enforces `@nebutra/ui/primitives` form controls across `apps/`.
  - `repositorySeam` — shrink-only baseline synced with shipped core-domain bypasses in root `governance.config.json` (zero deleted or already-migrated files).
  - `brandLiterals` — shrink-only baseline synced with root `governance.config.json` `brandLiterals.allowlist` and filtered via `filterBrandLiteralBaseline()` using the exact `lint-brand-literals.mjs` rules (skipping `knownExemptPatterns`, `// @brand-exempt`, and comment lines).
  - `microcopyRules` — starts with empty `bannedPatterns` and `allowlist` so downstream teams can add their own copy rules.

## Validation

- Build & unit/integration tests:
  `pnpm --filter create-sailor build && pnpm --filter create-sailor test`
- Formatting, lint, and brand-literal ratchet:
  `biome check packages/ops/create-sailor` and `node scripts/lint-brand-literals.mjs`
