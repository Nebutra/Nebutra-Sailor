# nebutra

> The unified CLI for Nebutra Sailor projects — capability readiness, Sailor Studio presets, design languages, `@nebutra/ui` contracts, database & infra workflows, and codegen.

## Installation

```bash
npm install -g nebutra@latest
# or run inside any Sailor workspace without global install
pnpm exec nebutra --help
```

## Quick Start

```bash
# Scaffold a new Sailor project (one-time creation entry point)
npx create-sailor@latest my-app
npx create-sailor@latest my-app --preset linear

# Inside a Sailor project:
nebutra status                                  # Check live / local-fallback / missing-key per capability
nebutra sync                                    # Reconcile .env.example / .env.local with declared capabilities
nebutra doctor                                  # Validate Node, workspace layout, env, and active Studio preset

# Sailor Studio & Design System:
nebutra theme list                              # List all 9 design languages (factory, linear, vercel, stripe, …)
nebutra theme inspect linear                    # Inspect a design language manifest
nebutra theme apply linear                      # Apply a design language preset to this project
nebutra studio preview linear --open            # Preview & review a preset in Sailor Studio
nebutra studio pull --latest                    # Pull your newest saved look from Sailor Studio
nebutra brand palette --primary=#0033FE --secondary=#0BF1C3

# @nebutra/ui Agent Contracts:
nebutra ui search button                        # Search @nebutra/ui components & patterns
nebutra ui component button                     # Inspect imports, docs URL, and contract metadata

# Day-to-day Development:
nebutra dev --app=web                           # Start dev server for a single app
nebutra db migrate                              # Run pending Prisma migrations
nebutra generate app blog                       # Scaffold a Next.js 16 + Tailwind v4 app
nebutra generate package billing-ext --category commerce
```

## Commands

| Command | Description |
|---------|-------------|
| `init` | Initialize `nebutra.config.json` in an existing workspace (`--dry-run`, `--if-not-exists`) |
| `status` | Show capability readiness — `live`, `local-fallback`, or `missing-key`, per env (`--json`) |
| `sync` | Reconcile `.env.example` / `.env.local` with declared capabilities (`--dry-run`, `--json`) |
| `doctor` | Check Node version, categorized package layout, env files, and active Studio preset (`--json`) |
| `apply` | Apply a Sailor Studio preset code or design language id (`--preset`, `--only theme\|fonts`, `--no-build`) |
| `studio` | Sailor Studio agent loop: `schema`, `preview`, `list`, `pull` (`--latest`, `--json`) |
| `theme` | Design languages (Brand Packages): `list`, `inspect <id>`, `apply <id>` |
| `brand` | Brand token workflow: `init`, `apply`, `palette`, `sync`, `verify` |
| `ui` | `@nebutra/ui` component contracts: `search`, `component`, `validate`, `migrate` |
| `generate` (`gen`) | Scaffold `app`, categorized `package --category <cat>`, `route`, or `component` |
| `dev` / `build` / `lint` / `typecheck` | Turborepo-orchestrated app & package workflows (`--app <name>`, `--dry-run`) |
| `test` / `e2e` | Unit, coverage, bundle size, architecture, and Playwright E2E suites |
| `db` | Prisma workflows: `generate`, `migrate`, `push`, `seed`, `studio`, `reset`, `status` |
| `infra` | Docker Compose services: `up` (`--lite`), `down`, `status`, `logs`, `reset` |
| `env` | Environment tools: `validate`, `template`, `diff`, `show` |
| `i18n` | Message catalog workflows: `sync`, `validate`, `add`, `status` |
| `ai` | Runtime AI provider & gateway governance (`provider`, `gateway`, `route`, `models`, `agents`, `config`) |
| `mcp` | Start the Nebutra MCP stdio server (`nebutra-mcp`) for AI coding agents |
| `login` / `logout` / `whoami` | Device-flow authentication with your Nebutra account (`--json`, `--poll`) |
| `link` / `unlink` | Link or unlink local `nebutra.config.json` project metadata |
| `admin` | Platform staff management: `admin staff <list\|whoami\|grant\|revoke>` |
| `services` / `secrets` | Platform service health and hosted tenant vault operations |
| `license` | Record a support/billing license key locally (Sailor scaffolds are Apache-2.0; nothing is gated) |
| `schema` | Agent-friendly JSON schema for commands, subcommands, arguments, options, and exit codes |
| `completions` | Shell tab completions for `bash`, `zsh`, and `fish` |
| `upgrade` (`self-update`) | Check for updates and upgrade the `nebutra` CLI binary |

Project creation lives in the dedicated `create-sailor` package (`npx create-sailor@latest my-app`) — see ADR 2026-09-24 (Sailor convergence).

## Global Options

| Flag | Description |
|------|-------------|
| `--format <type>` | Output format: `json`, `table`, `plain` |
| `--yes`, `--no-interactive` | Skip interactive prompts (automatically implied in non-TTY / CI / agent mode) |
| `--verbose` | Enable verbose output |
| `--quiet` | Suppress non-essential output |
| `--no-color` | Disable ANSI colored output |

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEBUTRA_LOG_LEVEL` | Log level (`debug`, `info`, `warn`, `error`) |
| `NEBUTRA_OUTPUT_FORMAT` | Default output format (`json`, `table`, `plain`) |
| `NEBUTRA_TOKEN` | Bearer token override for CI / headless `studio`, `mcp`, and `admin` commands |
| `NO_COLOR` | Disable colored output |
| `CI` | Auto-enable non-interactive mode |

## Agent Introspection

```bash
nebutra schema --all          # Complete JSON schema of all commands, subcommands, flags, and exit codes
nebutra schema studio         # JSON schema for a specific command group
nebutra status --json         # Live per-capability readiness report
nebutra doctor --json         # Machine-readable workspace health report
```
