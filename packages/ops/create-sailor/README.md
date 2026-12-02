# create-sailor

> **Skip to production.** The open-source (Apache-2.0) production layer for agent-built software: auth, billing for global and China rails, multi-tenancy, design system, and an AI gateway in one command — running locally with zero keys. You own the code.

[![npm version](https://img.shields.io/npm/v/create-sailor.svg?color=0033FE)](https://www.npmjs.com/package/create-sailor)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-0033FE.svg)](https://www.apache.org/licenses/LICENSE-2.0)

## Quick Start

```bash
# npx
npx create-sailor@latest my-app

# npm
npm create sailor@latest my-app

# pnpm
pnpm create sailor@latest my-app

# bun
bunx create-sailor@latest my-app
```

## Zero-Question v2 Flow

`create-sailor` v2 uses a single converged stack with **zero stack questions**:

- When you pass a target directory (`create-sailor my-app` or `create-sailor .`), or pass `--yes` (`./my-app`), scaffolding runs end-to-end with **no interactive prompts**.
- When invoked with no arguments in an interactive terminal, **the only question asked is where to create the project**.
- Nothing is pruned at scaffold time. Every project receives the full production baseline, runs locally out of the box with an embedded PGlite database (`DATABASE_URL="pglite:"`) and generated secrets, and activates external providers dynamically as keys are added to `.env.local`.

| Capability | Included Baseline |
|---|---|
| App + API | Next.js + Hono gateway (mounted in Next, or deployed standalone) |
| Database | Postgres (`pgvector`) + Prisma (local zero-setup preview via PGlite) |
| Auth | Better Auth (email/password, OAuth, passkeys, organizations, 2FA) |
| Payments | Creem (global Merchant of Record), plus WeChat Pay / Alipay for mainland China |
| Email | Resend (console fallback locally) |
| SMS | Twilio Verify, plus Aliyun for mainland China |
| Object storage | S3-compatible bucket (Cloudflare R2, Aliyun OSS) |
| Queue / cache | QStash / Redis |
| AI & MCP | Unified AI gateway + Model Context Protocol server |
| Monitoring / analytics / captcha | Sentry / PostHog / Turnstile |

Mainland-China deployments set `NEBUTRA_LOCALE=cn` at runtime: checkout prioritizes WeChat Pay / Alipay, SMS prioritizes Aliyun, and `NEXT_PUBLIC_ICP_NUMBER` enables the ICP / PSB compliance footers — from the exact same codebase.

## CLI Usage & Options

```bash
create-sailor [name] [options]
```

| Option | Description |
|---|---|
| `[name]` | Project name or path (default: `my-app`; pass `.` for the current directory) |
| `--preset <preset>` | Apply a Sailor Studio visual preset at scaffold time: a design-language ID (`linear`, `vercel`, `stripe`, `raycast`, `notion`, `gsap`, `vanta`, `cosmos`, `factory`), a Sailor Studio short preset code, a Studio share/review link (`https://nebutra.com/sailor/studio?preset=...`), inline JSON, or a `.json` file (`./preset.json`) |
| `-p, --pm <id>` | Package manager for dependency install (`pnpm` default — required for `workspace:*` and `catalog:`; accepts `pnpm`, `npm`, `yarn`, `bun`) |
| `-y, --yes` | Non-interactive mode; defaults target directory to `./my-app` when `[name]` is omitted |
| `--dry-run` | Print the planned scaffold steps and exit without writing any files |
| `--json` | Emit machine-readable NDJSON events (`start`, `plan`, `step`, `done`, `error`) for AI agents and CI |
| `--no-install` | Skip running package installation (defers brand application to first `pnpm dev`) |
| `--no-git` | Skip initializing a Git repository and initial commit |
| `--no-color` | Disable ANSI color output |
| `-h, --help` | Show CLI help |
| `-v, --version` | Show CLI version |

Requires **Node.js >= 22.0.0** and **pnpm >= 11**.

### Examples

```bash
# Scaffold into ./my-app with the default House look
npx create-sailor@latest my-app

# Scaffold with a built-in design language preset
npx create-sailor@latest my-app --preset linear
npx create-sailor@latest my-app --preset vercel

# Scaffold from a Sailor Studio short code, share link, or preset JSON file
npx create-sailor@latest my-app --preset "https://nebutra.com/sailor/studio?preset=vercel"
npx create-sailor@latest my-app --preset ./preset.json

# Preview planned actions without touching disk
npx create-sailor@latest my-app --preset linear --dry-run

# Unattended / agent / CI run with NDJSON event stream
npx create-sailor@latest --yes --json --no-install
```

## After Scaffolding

```bash
cd my-app
pnpm dev                  # site :3000 · app :3001/welcome · gateway :3002 — no keys, no Docker
pnpm nebutra status       # inspect live vs local-fallback capabilities (--json for agents)
```

- **Demo sign-in (local PGlite):** `admin@example.com` / `preview-demo`
- **Custom Postgres:** set `DATABASE_URL` in `.env.local`, then run `pnpm db:migrate && pnpm db:seed`
- **Rebrand anytime:** edit `brand.config.ts` and run `pnpm brand:apply`
- **Change visual look anytime:** run `pnpm nebutra apply --preset <preset>`
- **Self-host anywhere:** ships standalone Next.js output (`Dockerfile.web`) and `docker-compose.yml` (`pgvector/pgvector:pg16` + `redis:7-alpine`)

## Package Architecture (`src/`)

- `src/index.ts` — CLI entrypoint, pre-checks (`--preset`, `pnpm`, unsafe target guard), `--dry-run` planner, and `SIGINT` rollback
- `src/steps/` — `cli-setup.ts` (Commander flags), `scaffold.ts` (fixed converged pipeline), `types.ts` (options & NDJSON event contracts)
- `src/ui/` — `banner.ts`, `help.ts`, `done.ts`
- `src/utils/` — targeted bootstrapper modules (`git.ts`, `project-target.ts`, `preset.ts`, `brand.ts`, `governance-lints.ts`, `compliance.ts`, `seed.ts`, `env.ts`, `env-secrets.ts`, `scaffold-extras.ts`, `license-emit.ts`, `welcome.ts`, `first-run.ts`, `analytics-emit.ts`, `npm.ts`, `config.ts`, `nebutra-versions.ts`)
- `templates/` — checked-in scaffold overlays (`backends/gateway`, `deploy`, `e2e`, `infra`, `tests/architecture`)

## Documentation

- **Getting Started**: [nebutra.com/docs/getting-started/installation](https://nebutra.com/docs/getting-started/installation)
- **Customization Guide**: [nebutra.com/docs/customization/overview](https://nebutra.com/docs/customization/overview)
- **Privacy Policy**: [nebutra.com/privacy](https://nebutra.com/privacy)
- **Licensing**: [nebutra.com/licensing](https://nebutra.com/licensing)

## License

Apache-2.0 — this package, the Sailor monorepo it scaffolds from, and every project it generates. Each scaffolded project receives the Apache-2.0 `LICENSE` and `NOTICE`: commercial use and closed-source distribution are free, with no registration or license key required. Keep `LICENSE` and `NOTICE` when redistributing source.

---

**Built by [Nebutra](https://nebutra.com)** for teams shipping AI-native products.
