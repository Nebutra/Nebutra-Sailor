# Nebutra Sailor CLI Reference

> Auto-generated from `packages/ops/cli/src/commands/metadata.ts` via `pnpm docs:cli`. Do not edit by hand.

## CLI Binaries

| Binary | Package | Purpose |
|--------|---------|---------|
| `nebutra` | `nebutra` | Nebutra — the CLI for Sailor projects: status, dev, db, and codegen |
| `create-sailor` | `create-sailor` | Zero-question v2 project scaffolder for Apache-2.0 Nebutra-Sailor SaaS workspaces (target directory is the only prompt; capabilities and providers activate from env keys) |
| `nebutra-mcp` | `@nebutra/mcp` | Model Context Protocol (MCP) server that exposes Nebutra project structure and tools to AI agents and editors |

## `nebutra`

Nebutra — the CLI for Sailor projects: status, dev, db, and codegen

```bash
nebutra [command] [options]
```

### Global Options

| Flag | Description |
|------|-------------|
| `--format <type>` | Output format: json, table, plain |
| `--yes, --no-interactive` | Skip all interactive prompts (Agent mode) |
| `--no-color` | Disable colored output |
| `--verbose` | Enable verbose output |
| `--quiet` | Suppress non-essential output |

### Subcommands

#### `nebutra init`

Initialize a Nebutra project and create nebutra.config.json

```bash
nebutra init [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without writing files (exits with code 10) |
| `--if-not-exists` | — | Skip initialization if nebutra.config.json already exists |

```bash
# Initialize Nebutra configuration in the current directory
nebutra init
# Preview initialization changes without writing files
nebutra init --dry-run
# Initialize without prompts, skip if already configured
nebutra --yes init --if-not-exists
```

#### `nebutra mcp`

Start the Nebutra MCP server for AI agents and editors

```bash
nebutra mcp [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--stdio` | `true` | Use stdio transport for communication (default: enabled) |

```bash
# Start the MCP server for AI-powered project context integration
nebutra mcp
# Explicitly start the MCP server using stdio transport
nebutra mcp --stdio
```

#### `nebutra schema`

Show command schema and argument documentation (Agent-friendly JSON output)

```bash
nebutra schema [command] [subcommands...] [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `command` | No | Command name to show schema for (e.g., init, dev, theme) |
| `subcommands...` | No | Optional nested subcommand path (e.g., inspect, provider enable) |

| Option | Default | Description |
|--------|---------|-------------|
| `--all` | `false` | Show full schema for all commands as JSON |
| `--list` | `false` | List all available command names |
| `--exit-codes` | `false` | Show exit codes reference |

```bash
# Show complete JSON of all commands, subcommands, args, and options
nebutra schema --all
# Show schema for a nested subcommand
nebutra schema theme inspect
# List just the command names (quick discovery)
nebutra schema --list
# Show exit codes reference for all possible exit codes
nebutra schema --exit-codes
```

#### `nebutra brand`

Manage governed brand tokens, palettes, and visual system outputs

```bash
nebutra brand <init|apply|palette|sync|verify> [options]
```

```bash
# Generate Silk-Refraction brand palette
nebutra brand palette --primary=#0033FE --secondary=#0BF1C3
# Apply brand configuration across the project
nebutra brand apply
```

##### `nebutra brand init`

Initialize brand system configuration

```bash
nebutra brand init [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without executing |
| `--format <type>` | — | Output format: json or plain |

```bash
# Initialize brand.config.ts
nebutra brand init
```

##### `nebutra brand apply`

Apply brand configuration to the project

```bash
nebutra brand apply [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without executing |
| `--format <type>` | — | Output format: json or plain |

```bash
# Propagate brand identity end-to-end
nebutra brand apply
```

##### `nebutra brand palette`

Generate brand color palette from custom colors

```bash
nebutra brand palette [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--primary <hex>` | — | Primary brand color (hex format, e.g. #0033FE) |
| `--secondary <hex>` | — | Secondary brand color (hex format, e.g. #0BF1C3) |
| `--dry-run` | — | Preview changes without executing |
| `--format <type>` | — | Output format: json or plain |

```bash
# Generate Silk-Refraction brand palette
nebutra brand palette --primary=#0033FE --secondary=#0BF1C3
```

##### `nebutra brand sync`

Synchronize brand tokens across all packages

```bash
nebutra brand sync [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without executing |
| `--format <type>` | — | Output format: json or plain |

```bash
# Synchronize brand tokens
nebutra brand sync
```

##### `nebutra brand verify`

Verify brand token consistency across the project

```bash
nebutra brand verify [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without executing |
| `--format <type>` | — | Output format: json or plain |

```bash
# Verify brand governance compliance
nebutra brand verify
```

#### `nebutra i18n`

Manage localization files and multilingual product copy

```bash
nebutra i18n <sync|validate|add|status> [options]
```

```bash
# Validate locale message catalogs
nebutra i18n validate
# Show translation coverage per locale
nebutra i18n status
```

##### `nebutra i18n sync`

Synchronize language translations across the project

```bash
nebutra i18n sync [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without executing |
| `--format <type>` | — | Output format: json or plain |

##### `nebutra i18n validate`

Validate all locale files for missing or extra keys

```bash
nebutra i18n validate [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

##### `nebutra i18n add`

Add a new locale with template files (e.g. 'en', 'es', 'zh-CN')

```bash
nebutra i18n add <locale> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `locale` | Yes | BCP-47 locale tag to add |

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview what would be created without writing files |
| `--format <type>` | — | Output format: json or plain |

##### `nebutra i18n status`

Show translation coverage per locale and app

```bash
nebutra i18n status [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

#### `nebutra infra`

Manage local infrastructure services for Nebutra development

```bash
nebutra infra [subcommand]
```

```bash
# Start lightweight local infrastructure
nebutra infra up --lite
```

#### `nebutra env`

Validate and manage environment variables across apps and packages

```bash
nebutra env [subcommand]
```

#### `nebutra license`

Record a Nebutra support/billing license key locally (Sailor scaffolds are Apache-2.0 — nothing in the CLI is gated by this)

```bash
nebutra license [subcommand]
```

##### `nebutra license activate`

Validate and record a license key locally (support/billing record, not a feature unlock)

```bash
nebutra license activate <key>
```

| Argument | Required | Description |
|----------|----------|-------------|
| `key` | Yes | Your Nebutra support/billing license key |

| Option | Default | Description |
|--------|---------|-------------|
| `--quiet` | — | Suppress output |

```bash
# Record your license key locally
nebutra license activate liz_1234567890
```

##### `nebutra license status`

Check the locally configured license status

```bash
nebutra license status
```

| Option | Default | Description |
|--------|---------|-------------|
| `--quiet` | — | Suppress output |

```bash
# Check if you have an active license
nebutra license status
```

#### `nebutra ai`

Configure AI providers, gateway routing, and agent-ready defaults

```bash
nebutra ai <provider|gateway|route|models|agents|test|config> [options]
```

```bash
# List supported and enabled AI providers
nebutra ai provider list
# Inspect local AI gateway governance
nebutra ai gateway status
```

##### `nebutra ai provider`

Manage runtime AI provider governance

```bash
nebutra ai provider <list|enable|disable>
```

##### `nebutra ai provider list`

List supported and enabled AI providers

```bash
nebutra ai provider list [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai provider enable`

Enable one or more runtime AI providers in nebutra.config.json

```bash
nebutra ai provider enable <providers...> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `providers...` | Yes | Provider IDs to enable |

| Option | Default | Description |
|--------|---------|-------------|
| `--env` | — | Print required environment variable placeholders |
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai provider disable`

Disable one or more runtime AI providers in nebutra.config.json

```bash
nebutra ai provider disable <providers...> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `providers...` | Yes | Provider IDs to disable |

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai gateway`

Manage local AI gateway governance

```bash
nebutra ai gateway <init|status>
```

##### `nebutra ai gateway init`

Initialize the local AI gateway governance block

```bash
nebutra ai gateway init [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai gateway status`

Show local AI gateway governance status

```bash
nebutra ai gateway status [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai route`

Manage AI routing policies

```bash
nebutra ai route <set|list>
```

##### `nebutra ai route set`

Create or update an AI route policy

```bash
nebutra ai route set <name> --policy <policy> --fallback <list>
```

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Route policy name |

| Option | Default | Description |
|--------|---------|-------------|
| `--policy <policy>` | — | Routing policy id |
| `--fallback <list>` | — | Comma-separated provider:model fallback chain |
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai route list`

List configured AI routes

```bash
nebutra ai route list [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai models`

List configured AI models and providers

```bash
nebutra ai models [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview without making changes |
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai agents`

List available agents in the project

```bash
nebutra ai agents [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview without making changes |
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai test`

Send a test prompt to the default AI model (requires running API gateway)

```bash
nebutra ai test <prompt> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `prompt` | Yes | Prompt string to send |

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview without executing |
| `--format <type>` | — | Output format: json or plain |

##### `nebutra ai config`

Show current AI configuration and provider status

```bash
nebutra ai config [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview without making changes |
| `--format <type>` | — | Output format: json or plain |

#### `nebutra db`

Manage database schema, migrations, seeds, and generated clients

```bash
nebutra db [subcommand]
```

#### `nebutra generate`

Generate apps, modules, API surfaces, and typed project artifacts

```bash
nebutra generate <app|package|route|component> <name> [options]
```

```bash
# Scaffold a new Next.js 16 app
nebutra generate app dashboard
# Scaffold a categorized workspace package
nebutra generate package billing-ext --category commerce
# Scaffold a Hono API route in backends/gateway
nebutra generate route /v1/projects
```

##### `nebutra generate app`

Scaffold a new Next.js app (Next.js 16 + Tailwind v4)

```bash
nebutra generate app <name> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | App directory name |

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without writing files |
| `--yes` | — | Skip all prompts |
| `--template <type>` | `nextjs` | App template (default: nextjs) |
| `--port <number>` | `3000` | Dev server port |

##### `nebutra generate package`

Scaffold a new categorized package (@nebutra/<name>)

```bash
nebutra generate package <name> --category <category> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Package name |

| Option | Default | Description |
|--------|---------|-------------|
| `--category <category>` | — | Package category: design \| iam \| commerce \| integrations \| platform \| ops \| ai |
| `--dry-run` | — | Preview changes without writing files |
| `--yes` | — | Skip all prompts |

##### `nebutra generate route`

Scaffold a Hono API route in backends/gateway

```bash
nebutra generate route <path> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `path` | Yes | API route path |

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without writing files |
| `--yes` | — | Skip all prompts |

##### `nebutra generate component`

Scaffold a UI component with Storybook story

```bash
nebutra generate component <name> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Component name |

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview changes without writing files |
| `--yes` | — | Skip all prompts |
| `--variants <list>` | — | Comma-separated variant names (e.g., 'primary,secondary') |
| `--sizes <list>` | — | Comma-separated size names (e.g., 'sm,md,lg') |

#### `nebutra dev`

Start development workflows for selected Nebutra apps or presets

```bash
nebutra dev [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--app <name>` | — | App to run: web, landing, storybook, idp, mail-preview, gateway, admin, auth, design, studio, router, forge, sailor-docs, docs, kcq, kcq-docs |
| `--dry-run` | — | Preview what would run (exit code 10) |

```bash
# Start the web app dev server
nebutra dev --app=web
# Start the edge gateway dev server
nebutra dev --app=gateway
```

#### `nebutra build`

Run build workflows through the Nebutra CLI

```bash
nebutra build [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--app <name>` | — | App to build |
| `--strict` | — | Run strict build with UI governance verification (pnpm build:strict) |
| `--dry-run` | — | Preview what would run (exit code 10) |

#### `nebutra lint`

Run lint workflows through the Nebutra CLI

```bash
nebutra lint [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--app <name>` | — | App to lint |
| `--fix` | — | Fix linting issues automatically |
| `--dry-run` | — | Preview what would run (exit code 10) |

#### `nebutra typecheck`

Run TypeScript checks through the Nebutra CLI

```bash
nebutra typecheck [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--app <name>` | — | App to typecheck |
| `--dry-run` | — | Preview what would run (exit code 10) |

#### `nebutra test`

Run unit, architecture, and E2E verification workflows

```bash
nebutra test [subcommand] [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `subcommand` | No | Optional test suite: e2e, size, or arch |

| Option | Default | Description |
|--------|---------|-------------|
| `--watch` | — | Run tests in watch mode (unit tests only) |
| `--coverage` | — | Generate coverage report (unit tests only) |
| `--app <name>` | — | Run tests for a specific app or workspace package (e.g., web, gateway, sailor-docs, auth, ui, preset) |
| `--dry-run` | — | Preview what would run (exit code 10) |

```bash
# Run gateway unit tests
nebutra test --app=gateway
# Run Playwright end-to-end tests
nebutra test e2e
# Run architecture boundary verification
nebutra test arch
```

##### `nebutra test e2e`

Run end-to-end tests (Playwright)

```bash
nebutra test e2e [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--ui` | — | Open interactive UI mode |
| `--ci` | — | Run in CI mode with strict options |
| `--dry-run` | — | Preview what would run (exit code 10) |

##### `nebutra test size`

Check bundle size (analyze largest assets)

```bash
nebutra test size [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--why` | — | Show breakdown of largest bundle assets |
| `--dry-run` | — | Preview what would run (exit code 10) |

##### `nebutra test arch`

Run architecture tests (verify design layer isolation)

```bash
nebutra test arch [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview what would run (exit code 10) |

#### `nebutra e2e`

Run browser end-to-end verification suites

```bash
nebutra e2e [suite]
```

#### `nebutra theme`

Inspect and apply registry-backed Nebutra design languages

```bash
nebutra theme <list|inspect|apply> [id] [options]
```

```bash
# List all 9 design languages
nebutra theme list
# Inspect a design language manifest
nebutra theme inspect linear
# Apply a design language to this project
nebutra theme apply linear
```

##### `nebutra theme list`

List design languages

```bash
nebutra theme list [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or table |

```bash
# List all design languages
nebutra theme list
# Emit design languages as JSON
nebutra theme list --format json
```

##### `nebutra theme inspect`

Show a design language by id

```bash
nebutra theme inspect <id> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `id` | Yes | Design language id (e.g., factory, linear, vanta, raycast) |

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or table |

```bash
# Inspect the linear design language
nebutra theme inspect linear
```

##### `nebutra theme apply`

Apply a design language preset to this project

```bash
nebutra theme apply <id> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `id` | Yes | Design language id (e.g., factory, linear, vanta) |

| Option | Default | Description |
|--------|---------|-------------|
| `--only <group>` | — | Change only one group of knobs: theme \| fonts |
| `--no-build` | — | Write the preset without rebuilding the tokens |
| `--format <type>` | — | Output format: json or table |

```bash
# Switch project look to linear
nebutra theme apply linear
```

#### `nebutra apply`

Put a Sailor Studio preset on this project (its look, in one code)

```bash
nebutra apply --preset <code> [--only theme|fonts] [--no-build]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--preset <code>` | — | Preset code from Sailor Studio, or a design language id |
| `--only <group>` | — | Change only one group of knobs: theme \| fonts |
| `--no-build` | — | Write the preset without rebuilding the tokens |
| `--format <type>` | — | Output format: json or table |

```bash
# Apply the linear design language
nebutra apply --preset linear
# Update theme knobs while preserving current font choices
nebutra apply --preset vanta --only theme
```

#### `nebutra studio`

Sailor Studio for agents: preset schema, review link in the browser, pull onto the project

```bash
nebutra studio <schema|preview|list|pull> [preset] [options]
```

```bash
# Print the Sailor Studio preset JSON Schema
nebutra studio schema
# Preview a Sailor Studio look
nebutra studio preview linear
# Pull your newest saved Studio look
nebutra studio pull --latest
```

##### `nebutra studio schema`

Print the preset JSON Schema (what a preset may contain)

```bash
nebutra studio schema
```

```bash
# Output preset JSON Schema
nebutra studio schema
```

##### `nebutra studio preview`

Validate a preset and print the Sailor Studio link to review it

```bash
nebutra studio preview <preset> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `preset` | Yes | Preset code, JSON, file path, or Sailor Studio URL |

| Option | Default | Description |
|--------|---------|-------------|
| `--open` | — | Open the link in the browser |
| `--json` | — | Machine-readable output |

```bash
# Preview a Sailor Studio look
nebutra studio preview linear
```

##### `nebutra studio list`

The looks you saved in Studio (nebutra login), newest first

```bash
nebutra studio list [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--json` | — | Machine-readable output |

```bash
# List saved looks as JSON
nebutra studio list --json
```

##### `nebutra studio pull`

Put a preset (code, JSON, file or Studio link) on this project; --latest takes your newest saved one

```bash
nebutra studio pull [preset] [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `preset` | No | Preset code, JSON, file path, or Studio link (optional with --latest) |

| Option | Default | Description |
|--------|---------|-------------|
| `--latest` | — | Use the newest preset saved to your account |
| `--only <group>` | — | Change only one group of knobs: theme \| fonts |
| `--no-build` | — | Write the preset without rebuilding the tokens |
| `--json` | — | Machine-readable output |

```bash
# Pull and apply a Studio preset
nebutra studio pull linear
# Apply your newest saved preset
nebutra studio pull --latest
```

#### `nebutra admin`

Platform administration for platform staff: list, grant and revoke staff access (confirmation required)

```bash
nebutra admin staff <list|whoami|grant <email> --role <role> --note <why>|revoke <email> --note <why>> [--yes] [--json]
```

```bash
# Show your platform staff standing
nebutra admin staff whoami
# List staff grants as JSON
nebutra admin staff list --json
```

##### `nebutra admin staff`

Manage who may operate the platform

```bash
nebutra admin staff <list|whoami|grant|revoke> [options]
```

##### `nebutra admin staff list`

List staff grants, tombstones included

```bash
nebutra admin staff list [--json]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--json` | — | Machine-readable output |

##### `nebutra admin staff whoami`

Your own platform standing

```bash
nebutra admin staff whoami [--json]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--json` | — | Machine-readable output |

##### `nebutra admin staff grant`

Grant or change a platform role (platform_owner only)

```bash
nebutra admin staff grant <email> --role <role> --note <text> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `email` | Yes | Staff member email address |

| Option | Default | Description |
|--------|---------|-------------|
| `--role <role>` | — | Platform staff role |
| `--note <text>` | — | Why this person has this role |
| `--yes` | — | Confirm without asking (agents: only after the person agreed) |
| `--json` | — | Machine-readable output |

##### `nebutra admin staff revoke`

Revoke a grant by tombstone (platform_owner only)

```bash
nebutra admin staff revoke <email> --note <text> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `email` | Yes | Staff member email address |

| Option | Default | Description |
|--------|---------|-------------|
| `--note <text>` | — | Why the access ends |
| `--yes` | — | Confirm without asking (agents: only after the person agreed) |
| `--json` | — | Machine-readable output |

#### `nebutra ui`

Search, inspect, validate, and plan migrations for @nebutra/ui components

```bash
nebutra ui <search|component|validate|migrate> [options]
```

```bash
# Search @nebutra/ui component contracts
nebutra ui search button
# Inspect the Button contract and imports
nebutra ui component Button
# Validate production evidence across UI components
nebutra ui validate
```

##### `nebutra ui search`

Search the agent-readable @nebutra/ui component contract

```bash
nebutra ui search [query] [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `query` | No | Free-text search query |

| Option | Default | Description |
|--------|---------|-------------|
| `--limit <number>` | `20` | Maximum number of results |
| `--offset <number>` | `0` | Pagination offset |
| `--tag <tag>` | — | Filter by generated tag |
| `--status <status>` | — | Filter by status |
| `--maturity <maturity>` | — | Filter by maturity |
| `--manifest <path>` | — | Read a specific agent-manifest.json |
| `--format <type>` | — | Output format: json, table, plain |

```bash
# Search @nebutra/ui component contracts
nebutra ui search button
```

##### `nebutra ui component`

Print one component contract with imports, evidence, and migration policy

```bash
nebutra ui component <name> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Component name (e.g., Button, Dialog) |

| Option | Default | Description |
|--------|---------|-------------|
| `--manifest <path>` | — | Read a specific agent-manifest.json |
| `--format <type>` | — | Output format: json, table, plain |

```bash
# Inspect Button as JSON
nebutra ui component Button --format json
```

##### `nebutra ui validate`

Validate production evidence for one component or the full UI contract

```bash
nebutra ui validate [name] [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | No | Optional component name to validate |

| Option | Default | Description |
|--------|---------|-------------|
| `--manifest <path>` | — | Read a specific agent-manifest.json |
| `--warn-only` | — | Report validation failures without a non-zero exit |
| `--format <type>` | — | Output format: json, table, plain |

```bash
# Validate full UI contract evidence
nebutra ui validate
```

##### `nebutra ui migrate`

Print dry-run codemod and migration hints for a component

```bash
nebutra ui migrate <name> [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Component name to inspect migrations for |

| Option | Default | Description |
|--------|---------|-------------|
| `--manifest <path>` | — | Read a specific agent-manifest.json |
| `--apply` | — | Reserved for future codemod execution |
| `--format <type>` | — | Output format: json, table, plain |

```bash
# Show migration guidance for Button
nebutra ui migrate Button
```

#### `nebutra services`

Inspect and manage microservice health, logs, scaling, and rollouts

```bash
nebutra services [subcommand]
```

#### `nebutra secrets`

Manage encrypted tenant and platform secrets

```bash
nebutra secrets [subcommand]
```

#### `nebutra completions`

Generate shell completions for the current Nebutra command surface

```bash
nebutra completions [shell]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `shell` | No | Shell to generate completions for: bash, zsh, fish, or install |

#### `nebutra login`

Authorize this machine with your Nebutra account (device flow)

```bash
nebutra login [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--json` | — | Print verification details as JSON and exit immediately (agent mode) |
| `--no-browser` | — | Don't try to open a browser |
| `--poll` | — | Poll until approved/denied/expired, resuming a pending `login --json` if present |
| `--format <type>` | — | Output format: json or plain |

```bash
# Human flow: open browser, wait for approval
nebutra login
# Agent flow: print verification link/code and exit immediately
nebutra login --json
# Resume and wait for a pending login
nebutra login --poll --json
```

#### `nebutra logout`

Clear local Nebutra CLI session state

```bash
nebutra logout
```

#### `nebutra whoami`

Show the Nebutra identity this machine is authorized as

```bash
nebutra whoami [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--json` | — | Output as JSON |
| `--format <type>` | — | Output format: json or plain |

#### `nebutra upgrade`

Upgrade local Nebutra CLI tooling

```bash
nebutra upgrade [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--yes` | — | Execute the upgrade command without confirmation |
| `--dry-run` | — | Show the upgrade command without executing (exit 10) |
| `--format <type>` | — | Output format: json or plain |

```bash
# Preview the detected upgrade command
nebutra upgrade --dry-run
# Upgrade to the latest CLI release
nebutra upgrade --yes
```

#### `nebutra link`

Link a local project to Nebutra platform metadata

```bash
nebutra link [project-id] [options]
```

| Argument | Required | Description |
|----------|----------|-------------|
| `project-id` | No | Project ID to link to |

| Option | Default | Description |
|--------|---------|-------------|
| `--format <type>` | — | Output format: json or plain |

```bash
# Link root nebutra.config.json to proj_abc123
nebutra link proj_abc123
```

#### `nebutra unlink`

Unlink local Nebutra project metadata

```bash
nebutra unlink [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--force` | — | Delete the entire nebutra.config.json |
| `--format <type>` | — | Output format: json or plain |

```bash
# Remove projectId from root nebutra.config.json
nebutra unlink
```

#### `nebutra status`

Show capability readiness — live, local-fallback, or missing-key, per environment

```bash
nebutra status [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--json` | — | Emit machine-readable JSON |

```bash
# Show a readiness table for every capability in nebutra.config.json
nebutra status
# Emit { stack, locale, capabilities } as JSON for agents
nebutra status --json
```

#### `nebutra sync`

Make .env.example / .env.local agree with the declared capabilities (idempotent)

```bash
nebutra sync [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--dry-run` | — | Preview planned additions without writing files (exits with code 10) |
| `--json` | — | Emit machine-readable JSON |

```bash
# Add any env keys required by declared capabilities to .env.example, create .env.local if missing
nebutra sync
# Preview planned additions without writing files
nebutra sync --dry-run
# Emit { added, unchanged, warnings } as JSON for agents
nebutra sync --json
```

#### `nebutra doctor`

Check local project setup and common Nebutra configuration issues

```bash
nebutra doctor [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--json` | — | Emit machine-readable JSON |

```bash
# Run interactive health and layout checks
nebutra doctor
# Emit structured { healthy, nodeVersion, checks, preset, root } JSON
nebutra doctor --json
```

## `create-sailor`

Zero-question v2 project scaffolder for Apache-2.0 Nebutra-Sailor SaaS workspaces (target directory is the only prompt; capabilities and providers activate from env keys)

```bash
create-sailor [name] [options]
```

### Global Options

| Flag | Description |
|------|-------------|
| `-y, --yes` | Run non-interactively with zero prompts (uses ./my-app when no name is given) |
| `--preset <preset>` | Sailor Studio preset code or design-language id (e.g. linear, vanta) |
| `-p, --pm <pm>` | Package manager: pnpm \| npm \| yarn \| bun |
| `--git` | Initialize a git repository (default: enabled) |
| `--no-git` | Skip git repository initialization |
| `--install` | Install dependencies after scaffolding (default: enabled) |
| `--no-install` | Skip package installation |
| `--dry-run` | Preview planned scaffold actions without writing files |
| `--json` | Emit machine-readable NDJSON progress events |
| `--no-color` | Disable colored output |

### Quick Examples

```bash
# Scaffold a ready-to-run Apache-2.0 Sailor workspace in ./my-app
npx create-sailor@latest my-app
# Scaffold non-interactively with the linear Sailor Studio look
npx create-sailor@latest my-app --preset linear --yes
# Emit planned scaffold steps as machine-readable JSON without writing files
npx create-sailor@latest my-app --dry-run --json
```

## `nebutra-mcp`

Model Context Protocol (MCP) server that exposes Nebutra project structure and tools to AI agents and editors

```bash
nebutra-mcp
```

### Quick Examples

```bash
# Start the MCP server via the nebutra CLI
nebutra mcp
```

## Exit Codes

| Code | Constant | Meaning |
|------|----------|---------|
| `0` | `SUCCESS` | Command completed successfully |
| `1` | `ERROR` | General or unknown error occurred |
| `2` | `INVALID_ARGS` | Invalid arguments or options provided |
| `3` | `NOT_FOUND` | Requested resource not found |
| `4` | `PERMISSION_DENIED` | Permission denied or authentication required |
| `5` | `CONFLICT` | Resource already exists |
| `6` | `NETWORK_ERROR` | Network or external service error (may be retryable) |
| `7` | `TIMEOUT` | Operation timed out (may be retryable) |
| `8` | `CANCELLED` | Operation cancelled by user |
| `9` | `CONFIG_ERROR` | Configuration error or missing configuration |
| `10` | `DRY_RUN_OK` | Dry-run completed successfully |
| `11` | `INCOMPATIBLE` | Incompatible version or dependency conflict |
| `12` | `RESOURCE_EXHAUSTED` | System resource exhausted |
