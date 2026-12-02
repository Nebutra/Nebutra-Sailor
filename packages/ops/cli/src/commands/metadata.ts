/**
 * CLI Command Metadata
 *
 * Describes all commands available in the Nebutra governance CLI.
 * Used both for generating documentation and providing structured help.
 *
 * This is the single source of truth for CLI command documentation.
 */

export interface CommandArgument {
  name: string;
  description: string;
  required: boolean;
  variadic?: boolean;
}

export interface CommandOption {
  flags: string;
  description: string;
  default?: string | boolean;
  required?: boolean;
}

export interface CommandExample {
  command: string;
  description: string;
}

export interface CommandMeta {
  name: string;
  description: string;
  usage?: string;
  arguments?: CommandArgument[];
  options?: CommandOption[];
  examples?: CommandExample[];
  subcommands?: CommandMeta[];
}

/**
 * Nebutra CLI - Governance and Platform Operations
 */
export const nebultraCommand: CommandMeta = {
  name: "nebutra",
  description: "Nebutra — the CLI for Sailor projects: status, dev, db, and codegen",
  usage: "nebutra [command] [options]",
  options: [
    {
      flags: "--format <type>",
      description: "Output format: json, table, plain",
    },
    {
      flags: "--yes, --no-interactive",
      description: "Skip all interactive prompts (Agent mode)",
    },
    {
      flags: "--no-color",
      description: "Disable colored output",
    },
    {
      flags: "--verbose",
      description: "Enable verbose output",
    },
    {
      flags: "--quiet",
      description: "Suppress non-essential output",
    },
  ],
  subcommands: [
    {
      name: "init",
      description: "Initialize a Nebutra project and create nebutra.config.json",
      usage: "nebutra init [options]",
      options: [
        {
          flags: "--dry-run",
          description: "Preview changes without writing files (exits with code 10)",
        },
        {
          flags: "--if-not-exists",
          description: "Skip initialization if nebutra.config.json already exists",
        },
      ],
      arguments: [],
      examples: [
        {
          command: "nebutra init",
          description: "Initialize Nebutra configuration in the current directory",
        },
        {
          command: "nebutra init --dry-run",
          description: "Preview initialization changes without writing files",
        },
        {
          command: "nebutra --yes init --if-not-exists",
          description: "Initialize without prompts, skip if already configured",
        },
      ],
    },
    {
      name: "mcp",
      description: "Start the Nebutra MCP server for AI agents and editors",
      usage: "nebutra mcp [options]",
      arguments: [],
      options: [
        {
          flags: "--stdio",
          description: "Use stdio transport for communication (default: enabled)",
          default: true,
        },
      ],
      examples: [
        {
          command: "nebutra mcp",
          description: "Start the MCP server for AI-powered project context integration",
        },
        {
          command: "nebutra mcp --stdio",
          description: "Explicitly start the MCP server using stdio transport",
        },
      ],
    },
    {
      name: "schema",
      description: "Show command schema and argument documentation (Agent-friendly JSON output)",
      usage: "nebutra schema [command] [subcommands...] [options]",
      arguments: [
        {
          name: "command",
          description: "Command name to show schema for (e.g., init, dev, theme)",
          required: false,
        },
        {
          name: "subcommands",
          description: "Optional nested subcommand path (e.g., inspect, provider enable)",
          required: false,
          variadic: true,
        },
      ],
      options: [
        {
          flags: "--all",
          description: "Show full schema for all commands as JSON",
          default: false,
        },
        {
          flags: "--list",
          description: "List all available command names",
          default: false,
        },
        {
          flags: "--exit-codes",
          description: "Show exit codes reference",
          default: false,
        },
      ],
      examples: [
        {
          command: "nebutra schema --all",
          description: "Show complete JSON of all commands, subcommands, args, and options",
        },
        {
          command: "nebutra schema theme inspect",
          description: "Show schema for a nested subcommand",
        },
        {
          command: "nebutra schema --list",
          description: "List just the command names (quick discovery)",
        },
        {
          command: "nebutra schema --exit-codes",
          description: "Show exit codes reference for all possible exit codes",
        },
      ],
    },
    {
      name: "brand",
      description: "Manage governed brand tokens, palettes, and visual system outputs",
      usage: "nebutra brand <init|apply|palette|sync|verify> [options]",
      arguments: [],
      options: [],
      examples: [
        {
          command: "nebutra brand palette --primary=#0033FE --secondary=#0BF1C3",
          description: "Generate Silk-Refraction brand palette",
        },
        {
          command: "nebutra brand apply",
          description: "Apply brand configuration across the project",
        },
      ],
      subcommands: [
        {
          name: "init",
          description: "Initialize brand system configuration",
          usage: "nebutra brand init [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview changes without executing" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
          examples: [{ command: "nebutra brand init", description: "Initialize brand.config.ts" }],
        },
        {
          name: "apply",
          description: "Apply brand configuration to the project",
          usage: "nebutra brand apply [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview changes without executing" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
          examples: [
            { command: "nebutra brand apply", description: "Propagate brand identity end-to-end" },
          ],
        },
        {
          name: "palette",
          description: "Generate brand color palette from custom colors",
          usage: "nebutra brand palette [options]",
          arguments: [],
          options: [
            {
              flags: "--primary <hex>",
              description: "Primary brand color (hex format, e.g. #0033FE)",
            },
            {
              flags: "--secondary <hex>",
              description: "Secondary brand color (hex format, e.g. #0BF1C3)",
            },
            { flags: "--dry-run", description: "Preview changes without executing" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
          examples: [
            {
              command: "nebutra brand palette --primary=#0033FE --secondary=#0BF1C3",
              description: "Generate Silk-Refraction brand palette",
            },
          ],
        },
        {
          name: "sync",
          description: "Synchronize brand tokens across all packages",
          usage: "nebutra brand sync [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview changes without executing" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
          examples: [{ command: "nebutra brand sync", description: "Synchronize brand tokens" }],
        },
        {
          name: "verify",
          description: "Verify brand token consistency across the project",
          usage: "nebutra brand verify [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview changes without executing" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
          examples: [
            { command: "nebutra brand verify", description: "Verify brand governance compliance" },
          ],
        },
      ],
    },
    {
      name: "i18n",
      description: "Manage localization files and multilingual product copy",
      usage: "nebutra i18n <sync|validate|add|status> [options]",
      arguments: [],
      options: [],
      examples: [
        { command: "nebutra i18n validate", description: "Validate locale message catalogs" },
        { command: "nebutra i18n status", description: "Show translation coverage per locale" },
      ],
      subcommands: [
        {
          name: "sync",
          description: "Synchronize language translations across the project",
          usage: "nebutra i18n sync [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview changes without executing" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
        },
        {
          name: "validate",
          description: "Validate all locale files for missing or extra keys",
          usage: "nebutra i18n validate [options]",
          arguments: [],
          options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
        },
        {
          name: "add",
          description: "Add a new locale with template files (e.g. 'en', 'es', 'zh-CN')",
          usage: "nebutra i18n add <locale> [options]",
          arguments: [{ name: "locale", description: "BCP-47 locale tag to add", required: true }],
          options: [
            {
              flags: "--dry-run",
              description: "Preview what would be created without writing files",
            },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
        },
        {
          name: "status",
          description: "Show translation coverage per locale and app",
          usage: "nebutra i18n status [options]",
          arguments: [],
          options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
        },
      ],
    },
    {
      name: "infra",
      description: "Manage local infrastructure services for Nebutra development",
      usage: "nebutra infra [subcommand]",
      examples: [
        {
          command: "nebutra infra up --lite",
          description: "Start lightweight local infrastructure",
        },
      ],
    },
    {
      name: "env",
      description: "Validate and manage environment variables across apps and packages",
      usage: "nebutra env [subcommand]",
    },
    {
      name: "license",
      description:
        "Record a Nebutra support/billing license key locally (Sailor scaffolds are Apache-2.0 — nothing in the CLI is gated by this)",
      usage: "nebutra license [subcommand]",
      arguments: [],
      options: [],
      subcommands: [
        {
          name: "activate",
          description:
            "Validate and record a license key locally (support/billing record, not a feature unlock)",
          usage: "nebutra license activate <key>",
          arguments: [
            {
              name: "key",
              description: "Your Nebutra support/billing license key",
              required: true,
            },
          ],
          options: [
            {
              flags: "--quiet",
              description: "Suppress output",
            },
          ],
          examples: [
            {
              command: "nebutra license activate liz_1234567890",
              description: "Record your license key locally",
            },
          ],
        },
        {
          name: "status",
          description: "Check the locally configured license status",
          usage: "nebutra license status",
          arguments: [],
          options: [
            {
              flags: "--quiet",
              description: "Suppress output",
            },
          ],
          examples: [
            {
              command: "nebutra license status",
              description: "Check if you have an active license",
            },
          ],
        },
      ],
    },
    {
      name: "ai",
      description: "Configure AI providers, gateway routing, and agent-ready defaults",
      usage: "nebutra ai <provider|gateway|route|models|agents|test|config> [options]",
      arguments: [],
      options: [],
      examples: [
        {
          command: "nebutra ai provider list",
          description: "List supported and enabled AI providers",
        },
        {
          command: "nebutra ai gateway status",
          description: "Inspect local AI gateway governance",
        },
      ],
      subcommands: [
        {
          name: "provider",
          description: "Manage runtime AI provider governance",
          usage: "nebutra ai provider <list|enable|disable>",
          subcommands: [
            {
              name: "list",
              description: "List supported and enabled AI providers",
              usage: "nebutra ai provider list [options]",
              arguments: [],
              options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
            },
            {
              name: "enable",
              description: "Enable one or more runtime AI providers in nebutra.config.json",
              usage: "nebutra ai provider enable <providers...> [options]",
              arguments: [
                {
                  name: "providers",
                  description: "Provider IDs to enable",
                  required: true,
                  variadic: true,
                },
              ],
              options: [
                { flags: "--env", description: "Print required environment variable placeholders" },
                { flags: "--format <type>", description: "Output format: json or plain" },
              ],
            },
            {
              name: "disable",
              description: "Disable one or more runtime AI providers in nebutra.config.json",
              usage: "nebutra ai provider disable <providers...> [options]",
              arguments: [
                {
                  name: "providers",
                  description: "Provider IDs to disable",
                  required: true,
                  variadic: true,
                },
              ],
              options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
            },
          ],
        },
        {
          name: "gateway",
          description: "Manage local AI gateway governance",
          usage: "nebutra ai gateway <init|status>",
          subcommands: [
            {
              name: "init",
              description: "Initialize the local AI gateway governance block",
              usage: "nebutra ai gateway init [options]",
              arguments: [],
              options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
            },
            {
              name: "status",
              description: "Show local AI gateway governance status",
              usage: "nebutra ai gateway status [options]",
              arguments: [],
              options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
            },
          ],
        },
        {
          name: "route",
          description: "Manage AI routing policies",
          usage: "nebutra ai route <set|list>",
          subcommands: [
            {
              name: "set",
              description: "Create or update an AI route policy",
              usage: "nebutra ai route set <name> --policy <policy> --fallback <list>",
              arguments: [{ name: "name", description: "Route policy name", required: true }],
              options: [
                { flags: "--policy <policy>", description: "Routing policy id", required: true },
                {
                  flags: "--fallback <list>",
                  description: "Comma-separated provider:model fallback chain",
                  required: true,
                },
                { flags: "--format <type>", description: "Output format: json or plain" },
              ],
            },
            {
              name: "list",
              description: "List configured AI routes",
              usage: "nebutra ai route list [options]",
              arguments: [],
              options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
            },
          ],
        },
        {
          name: "models",
          description: "List configured AI models and providers",
          usage: "nebutra ai models [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview without making changes" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
        },
        {
          name: "agents",
          description: "List available agents in the project",
          usage: "nebutra ai agents [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview without making changes" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
        },
        {
          name: "test",
          description: "Send a test prompt to the default AI model (requires running API gateway)",
          usage: "nebutra ai test <prompt> [options]",
          arguments: [{ name: "prompt", description: "Prompt string to send", required: true }],
          options: [
            { flags: "--dry-run", description: "Preview without executing" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
        },
        {
          name: "config",
          description: "Show current AI configuration and provider status",
          usage: "nebutra ai config [options]",
          arguments: [],
          options: [
            { flags: "--dry-run", description: "Preview without making changes" },
            { flags: "--format <type>", description: "Output format: json or plain" },
          ],
        },
      ],
    },
    {
      name: "db",
      description: "Manage database schema, migrations, seeds, and generated clients",
      usage: "nebutra db [subcommand]",
    },
    {
      name: "generate",
      description: "Generate apps, modules, API surfaces, and typed project artifacts",
      usage: "nebutra generate <app|package|route|component> <name> [options]",
      arguments: [],
      options: [],
      examples: [
        { command: "nebutra generate app dashboard", description: "Scaffold a new Next.js 16 app" },
        {
          command: "nebutra generate package billing-ext --category commerce",
          description: "Scaffold a categorized workspace package",
        },
        {
          command: "nebutra generate route /v1/projects",
          description: "Scaffold a Hono API route in backends/gateway",
        },
      ],
      subcommands: [
        {
          name: "app",
          description: "Scaffold a new Next.js app (Next.js 16 + Tailwind v4)",
          usage: "nebutra generate app <name> [options]",
          arguments: [{ name: "name", description: "App directory name", required: true }],
          options: [
            { flags: "--dry-run", description: "Preview changes without writing files" },
            { flags: "--yes", description: "Skip all prompts" },
            {
              flags: "--template <type>",
              description: "App template (default: nextjs)",
              default: "nextjs",
            },
            { flags: "--port <number>", description: "Dev server port", default: "3000" },
          ],
        },
        {
          name: "package",
          description: "Scaffold a new categorized package (@nebutra/<name>)",
          usage: "nebutra generate package <name> --category <category> [options]",
          arguments: [{ name: "name", description: "Package name", required: true }],
          options: [
            {
              flags: "--category <category>",
              description:
                "Package category: design | iam | commerce | integrations | platform | ops | ai",
              required: true,
            },
            { flags: "--dry-run", description: "Preview changes without writing files" },
            { flags: "--yes", description: "Skip all prompts" },
          ],
        },
        {
          name: "route",
          description: "Scaffold a Hono API route in backends/gateway",
          usage: "nebutra generate route <path> [options]",
          arguments: [{ name: "path", description: "API route path", required: true }],
          options: [
            { flags: "--dry-run", description: "Preview changes without writing files" },
            { flags: "--yes", description: "Skip all prompts" },
          ],
        },
        {
          name: "component",
          description: "Scaffold a UI component with Storybook story",
          usage: "nebutra generate component <name> [options]",
          arguments: [{ name: "name", description: "Component name", required: true }],
          options: [
            { flags: "--dry-run", description: "Preview changes without writing files" },
            { flags: "--yes", description: "Skip all prompts" },
            {
              flags: "--variants <list>",
              description: "Comma-separated variant names (e.g., 'primary,secondary')",
            },
            {
              flags: "--sizes <list>",
              description: "Comma-separated size names (e.g., 'sm,md,lg')",
            },
          ],
        },
      ],
    },
    {
      name: "dev",
      description: "Start development workflows for selected Nebutra apps or presets",
      usage: "nebutra dev [options]",
      arguments: [],
      options: [
        {
          flags: "--app <name>",
          description:
            "App to run: web, landing, storybook, idp, mail-preview, gateway, admin, auth, design, studio, router, forge, sailor-docs, docs, kcq, kcq-docs",
        },
        { flags: "--dry-run", description: "Preview what would run (exit code 10)" },
      ],
      examples: [
        { command: "nebutra dev --app=web", description: "Start the web app dev server" },
        { command: "nebutra dev --app=gateway", description: "Start the edge gateway dev server" },
      ],
    },
    {
      name: "build",
      description: "Run build workflows through the Nebutra CLI",
      usage: "nebutra build [options]",
      arguments: [],
      options: [
        { flags: "--app <name>", description: "App to build" },
        {
          flags: "--strict",
          description: "Run strict build with UI governance verification (pnpm build:strict)",
        },
        { flags: "--dry-run", description: "Preview what would run (exit code 10)" },
      ],
    },
    {
      name: "lint",
      description: "Run lint workflows through the Nebutra CLI",
      usage: "nebutra lint [options]",
      arguments: [],
      options: [
        { flags: "--app <name>", description: "App to lint" },
        { flags: "--fix", description: "Fix linting issues automatically" },
        { flags: "--dry-run", description: "Preview what would run (exit code 10)" },
      ],
    },
    {
      name: "typecheck",
      description: "Run TypeScript checks through the Nebutra CLI",
      usage: "nebutra typecheck [options]",
      arguments: [],
      options: [
        { flags: "--app <name>", description: "App to typecheck" },
        { flags: "--dry-run", description: "Preview what would run (exit code 10)" },
      ],
    },
    {
      name: "test",
      description: "Run unit, architecture, and E2E verification workflows",
      usage: "nebutra test [subcommand] [options]",
      arguments: [
        {
          name: "subcommand",
          description: "Optional test suite: e2e, size, or arch",
          required: false,
        },
      ],
      options: [
        { flags: "--watch", description: "Run tests in watch mode (unit tests only)" },
        { flags: "--coverage", description: "Generate coverage report (unit tests only)" },
        {
          flags: "--app <name>",
          description:
            "Run tests for a specific app or workspace package (e.g., web, gateway, sailor-docs, auth, ui, preset)",
        },
        { flags: "--dry-run", description: "Preview what would run (exit code 10)" },
      ],
      examples: [
        { command: "nebutra test --app=gateway", description: "Run gateway unit tests" },
        { command: "nebutra test e2e", description: "Run Playwright end-to-end tests" },
        { command: "nebutra test arch", description: "Run architecture boundary verification" },
      ],
      subcommands: [
        {
          name: "e2e",
          description: "Run end-to-end tests (Playwright)",
          usage: "nebutra test e2e [options]",
          arguments: [],
          options: [
            { flags: "--ui", description: "Open interactive UI mode" },
            { flags: "--ci", description: "Run in CI mode with strict options" },
            { flags: "--dry-run", description: "Preview what would run (exit code 10)" },
          ],
        },
        {
          name: "size",
          description: "Check bundle size (analyze largest assets)",
          usage: "nebutra test size [options]",
          arguments: [],
          options: [
            { flags: "--why", description: "Show breakdown of largest bundle assets" },
            { flags: "--dry-run", description: "Preview what would run (exit code 10)" },
          ],
        },
        {
          name: "arch",
          description: "Run architecture tests (verify design layer isolation)",
          usage: "nebutra test arch [options]",
          arguments: [],
          options: [{ flags: "--dry-run", description: "Preview what would run (exit code 10)" }],
        },
      ],
    },
    {
      name: "e2e",
      description: "Run browser end-to-end verification suites",
      usage: "nebutra e2e [suite]",
    },
    {
      name: "theme",
      description: "Inspect and apply registry-backed Nebutra design languages",
      usage: "nebutra theme <list|inspect|apply> [id] [options]",
      arguments: [],
      options: [],
      examples: [
        { command: "nebutra theme list", description: "List all 9 design languages" },
        {
          command: "nebutra theme inspect linear",
          description: "Inspect a design language manifest",
        },
        {
          command: "nebutra theme apply linear",
          description: "Apply a design language to this project",
        },
      ],
      subcommands: [
        {
          name: "list",
          description: "List design languages",
          usage: "nebutra theme list [options]",
          arguments: [],
          options: [{ flags: "--format <type>", description: "Output format: json or table" }],
          examples: [
            { command: "nebutra theme list", description: "List all design languages" },
            {
              command: "nebutra theme list --format json",
              description: "Emit design languages as JSON",
            },
          ],
        },
        {
          name: "inspect",
          description: "Show a design language by id",
          usage: "nebutra theme inspect <id> [options]",
          arguments: [
            {
              name: "id",
              description: "Design language id (e.g., factory, linear, vanta, raycast)",
              required: true,
            },
          ],
          options: [{ flags: "--format <type>", description: "Output format: json or table" }],
          examples: [
            {
              command: "nebutra theme inspect linear",
              description: "Inspect the linear design language",
            },
          ],
        },
        {
          name: "apply",
          description: "Apply a design language preset to this project",
          usage: "nebutra theme apply <id> [options]",
          arguments: [
            {
              name: "id",
              description: "Design language id (e.g., factory, linear, vanta)",
              required: true,
            },
          ],
          options: [
            {
              flags: "--only <group>",
              description: "Change only one group of knobs: theme | fonts",
            },
            { flags: "--no-build", description: "Write the preset without rebuilding the tokens" },
            { flags: "--format <type>", description: "Output format: json or table" },
          ],
          examples: [
            { command: "nebutra theme apply linear", description: "Switch project look to linear" },
          ],
        },
      ],
    },
    {
      name: "apply",
      description: "Put a Sailor Studio preset on this project (its look, in one code)",
      usage: "nebutra apply --preset <code> [--only theme|fonts] [--no-build]",
      arguments: [],
      options: [
        {
          flags: "--preset <code>",
          description: "Preset code from Sailor Studio, or a design language id",
          required: true,
        },
        { flags: "--only <group>", description: "Change only one group of knobs: theme | fonts" },
        { flags: "--no-build", description: "Write the preset without rebuilding the tokens" },
        { flags: "--format <type>", description: "Output format: json or table" },
      ],
      examples: [
        {
          command: "nebutra apply --preset linear",
          description: "Apply the linear design language",
        },
        {
          command: "nebutra apply --preset vanta --only theme",
          description: "Update theme knobs while preserving current font choices",
        },
      ],
    },
    {
      name: "studio",
      description:
        "Sailor Studio for agents: preset schema, review link in the browser, pull onto the project",
      usage: "nebutra studio <schema|preview|list|pull> [preset] [options]",
      arguments: [],
      options: [],
      examples: [
        {
          command: "nebutra studio schema",
          description: "Print the Sailor Studio preset JSON Schema",
        },
        { command: "nebutra studio preview linear", description: "Preview a Sailor Studio look" },
        {
          command: "nebutra studio pull --latest",
          description: "Pull your newest saved Studio look",
        },
      ],
      subcommands: [
        {
          name: "schema",
          description: "Print the preset JSON Schema (what a preset may contain)",
          usage: "nebutra studio schema",
          arguments: [],
          options: [],
          examples: [
            { command: "nebutra studio schema", description: "Output preset JSON Schema" },
          ],
        },
        {
          name: "preview",
          description: "Validate a preset and print the Sailor Studio link to review it",
          usage: "nebutra studio preview <preset> [options]",
          arguments: [
            {
              name: "preset",
              description: "Preset code, JSON, file path, or Sailor Studio URL",
              required: true,
            },
          ],
          options: [
            { flags: "--open", description: "Open the link in the browser" },
            { flags: "--json", description: "Machine-readable output" },
          ],
          examples: [
            {
              command: "nebutra studio preview linear",
              description: "Preview a Sailor Studio look",
            },
          ],
        },
        {
          name: "list",
          description: "The looks you saved in Studio (nebutra login), newest first",
          usage: "nebutra studio list [options]",
          arguments: [],
          options: [{ flags: "--json", description: "Machine-readable output" }],
          examples: [
            { command: "nebutra studio list --json", description: "List saved looks as JSON" },
          ],
        },
        {
          name: "pull",
          description:
            "Put a preset (code, JSON, file or Studio link) on this project; --latest takes your newest saved one",
          usage: "nebutra studio pull [preset] [options]",
          arguments: [
            {
              name: "preset",
              description: "Preset code, JSON, file path, or Studio link (optional with --latest)",
              required: false,
            },
          ],
          options: [
            { flags: "--latest", description: "Use the newest preset saved to your account" },
            {
              flags: "--only <group>",
              description: "Change only one group of knobs: theme | fonts",
            },
            { flags: "--no-build", description: "Write the preset without rebuilding the tokens" },
            { flags: "--json", description: "Machine-readable output" },
          ],
          examples: [
            {
              command: "nebutra studio pull linear",
              description: "Pull and apply a Studio preset",
            },
            {
              command: "nebutra studio pull --latest",
              description: "Apply your newest saved preset",
            },
          ],
        },
      ],
    },
    {
      name: "admin",
      description:
        "Platform administration for platform staff: list, grant and revoke staff access (confirmation required)",
      usage:
        "nebutra admin staff <list|whoami|grant <email> --role <role> --note <why>|revoke <email> --note <why>> [--yes] [--json]",
      arguments: [],
      options: [],
      examples: [
        { command: "nebutra admin staff whoami", description: "Show your platform staff standing" },
        { command: "nebutra admin staff list --json", description: "List staff grants as JSON" },
      ],
      subcommands: [
        {
          name: "staff",
          description: "Manage who may operate the platform",
          usage: "nebutra admin staff <list|whoami|grant|revoke> [options]",
          subcommands: [
            {
              name: "list",
              description: "List staff grants, tombstones included",
              usage: "nebutra admin staff list [--json]",
              arguments: [],
              options: [{ flags: "--json", description: "Machine-readable output" }],
            },
            {
              name: "whoami",
              description: "Your own platform standing",
              usage: "nebutra admin staff whoami [--json]",
              arguments: [],
              options: [{ flags: "--json", description: "Machine-readable output" }],
            },
            {
              name: "grant",
              description: "Grant or change a platform role (platform_owner only)",
              usage: "nebutra admin staff grant <email> --role <role> --note <text> [options]",
              arguments: [
                { name: "email", description: "Staff member email address", required: true },
              ],
              options: [
                { flags: "--role <role>", description: "Platform staff role", required: true },
                {
                  flags: "--note <text>",
                  description: "Why this person has this role",
                  required: true,
                },
                {
                  flags: "--yes",
                  description: "Confirm without asking (agents: only after the person agreed)",
                },
                { flags: "--json", description: "Machine-readable output" },
              ],
            },
            {
              name: "revoke",
              description: "Revoke a grant by tombstone (platform_owner only)",
              usage: "nebutra admin staff revoke <email> --note <text> [options]",
              arguments: [
                { name: "email", description: "Staff member email address", required: true },
              ],
              options: [
                { flags: "--note <text>", description: "Why the access ends", required: true },
                {
                  flags: "--yes",
                  description: "Confirm without asking (agents: only after the person agreed)",
                },
                { flags: "--json", description: "Machine-readable output" },
              ],
            },
          ],
        },
      ],
    },
    {
      name: "ui",
      description: "Search, inspect, validate, and plan migrations for @nebutra/ui components",
      usage: "nebutra ui <search|component|validate|migrate> [options]",
      arguments: [],
      options: [],
      examples: [
        {
          command: "nebutra ui search button",
          description: "Search @nebutra/ui component contracts",
        },
        {
          command: "nebutra ui component Button",
          description: "Inspect the Button contract and imports",
        },
        {
          command: "nebutra ui validate",
          description: "Validate production evidence across UI components",
        },
      ],
      subcommands: [
        {
          name: "search",
          description: "Search the agent-readable @nebutra/ui component contract",
          usage: "nebutra ui search [query] [options]",
          arguments: [{ name: "query", description: "Free-text search query", required: false }],
          options: [
            { flags: "--limit <number>", description: "Maximum number of results", default: "20" },
            { flags: "--offset <number>", description: "Pagination offset", default: "0" },
            { flags: "--tag <tag>", description: "Filter by generated tag" },
            { flags: "--status <status>", description: "Filter by status" },
            { flags: "--maturity <maturity>", description: "Filter by maturity" },
            { flags: "--manifest <path>", description: "Read a specific agent-manifest.json" },
            { flags: "--format <type>", description: "Output format: json, table, plain" },
          ],
          examples: [
            {
              command: "nebutra ui search button",
              description: "Search @nebutra/ui component contracts",
            },
          ],
        },
        {
          name: "component",
          description: "Print one component contract with imports, evidence, and migration policy",
          usage: "nebutra ui component <name> [options]",
          arguments: [
            { name: "name", description: "Component name (e.g., Button, Dialog)", required: true },
          ],
          options: [
            { flags: "--manifest <path>", description: "Read a specific agent-manifest.json" },
            { flags: "--format <type>", description: "Output format: json, table, plain" },
          ],
          examples: [
            {
              command: "nebutra ui component Button --format json",
              description: "Inspect Button as JSON",
            },
          ],
        },
        {
          name: "validate",
          description: "Validate production evidence for one component or the full UI contract",
          usage: "nebutra ui validate [name] [options]",
          arguments: [
            { name: "name", description: "Optional component name to validate", required: false },
          ],
          options: [
            { flags: "--manifest <path>", description: "Read a specific agent-manifest.json" },
            {
              flags: "--warn-only",
              description: "Report validation failures without a non-zero exit",
            },
            { flags: "--format <type>", description: "Output format: json, table, plain" },
          ],
          examples: [
            { command: "nebutra ui validate", description: "Validate full UI contract evidence" },
          ],
        },
        {
          name: "migrate",
          description: "Print dry-run codemod and migration hints for a component",
          usage: "nebutra ui migrate <name> [options]",
          arguments: [
            {
              name: "name",
              description: "Component name to inspect migrations for",
              required: true,
            },
          ],
          options: [
            { flags: "--manifest <path>", description: "Read a specific agent-manifest.json" },
            { flags: "--apply", description: "Reserved for future codemod execution" },
            { flags: "--format <type>", description: "Output format: json, table, plain" },
          ],
          examples: [
            {
              command: "nebutra ui migrate Button",
              description: "Show migration guidance for Button",
            },
          ],
        },
      ],
    },
    {
      name: "services",
      description: "Inspect and manage microservice health, logs, scaling, and rollouts",
      usage: "nebutra services [subcommand]",
    },
    {
      name: "secrets",
      description: "Manage encrypted tenant and platform secrets",
      usage: "nebutra secrets [subcommand]",
    },
    {
      name: "completions",
      description: "Generate shell completions for the current Nebutra command surface",
      usage: "nebutra completions [shell]",
      arguments: [
        {
          name: "shell",
          description: "Shell to generate completions for: bash, zsh, fish, or install",
          required: false,
        },
      ],
    },
    {
      name: "login",
      description: "Authorize this machine with your Nebutra account (device flow)",
      usage: "nebutra login [options]",
      options: [
        {
          flags: "--json",
          description: "Print verification details as JSON and exit immediately (agent mode)",
        },
        { flags: "--no-browser", description: "Don't try to open a browser" },
        {
          flags: "--poll",
          description:
            "Poll until approved/denied/expired, resuming a pending `login --json` if present",
        },
        { flags: "--format <type>", description: "Output format: json or plain" },
      ],
      examples: [
        { command: "nebutra login", description: "Human flow: open browser, wait for approval" },
        {
          command: "nebutra login --json",
          description: "Agent flow: print verification link/code and exit immediately",
        },
        {
          command: "nebutra login --poll --json",
          description: "Resume and wait for a pending login",
        },
      ],
    },
    {
      name: "logout",
      description: "Clear local Nebutra CLI session state",
      usage: "nebutra logout",
    },
    {
      name: "whoami",
      description: "Show the Nebutra identity this machine is authorized as",
      usage: "nebutra whoami [options]",
      options: [
        { flags: "--json", description: "Output as JSON" },
        { flags: "--format <type>", description: "Output format: json or plain" },
      ],
    },
    {
      name: "upgrade",
      description: "Upgrade local Nebutra CLI tooling",
      usage: "nebutra upgrade [options]",
      arguments: [],
      options: [
        { flags: "--yes", description: "Execute the upgrade command without confirmation" },
        {
          flags: "--dry-run",
          description: "Show the upgrade command without executing (exit 10)",
        },
        { flags: "--format <type>", description: "Output format: json or plain" },
      ],
      examples: [
        {
          command: "nebutra upgrade --dry-run",
          description: "Preview the detected upgrade command",
        },
        { command: "nebutra upgrade --yes", description: "Upgrade to the latest CLI release" },
      ],
    },
    {
      name: "link",
      description: "Link a local project to Nebutra platform metadata",
      usage: "nebutra link [project-id] [options]",
      arguments: [{ name: "project-id", description: "Project ID to link to", required: false }],
      options: [{ flags: "--format <type>", description: "Output format: json or plain" }],
      examples: [
        {
          command: "nebutra link proj_abc123",
          description: "Link root nebutra.config.json to proj_abc123",
        },
      ],
    },
    {
      name: "unlink",
      description: "Unlink local Nebutra project metadata",
      usage: "nebutra unlink [options]",
      arguments: [],
      options: [
        { flags: "--force", description: "Delete the entire nebutra.config.json" },
        { flags: "--format <type>", description: "Output format: json or plain" },
      ],
      examples: [
        {
          command: "nebutra unlink",
          description: "Remove projectId from root nebutra.config.json",
        },
      ],
    },
    {
      name: "status",
      description:
        "Show capability readiness — live, local-fallback, or missing-key, per environment",
      usage: "nebutra status [options]",
      arguments: [],
      options: [
        {
          flags: "--json",
          description: "Emit machine-readable JSON",
        },
      ],
      examples: [
        {
          command: "nebutra status",
          description: "Show a readiness table for every capability in nebutra.config.json",
        },
        {
          command: "nebutra status --json",
          description: "Emit { stack, locale, capabilities } as JSON for agents",
        },
      ],
    },
    {
      name: "sync",
      description:
        "Make .env.example / .env.local agree with the declared capabilities (idempotent)",
      usage: "nebutra sync [options]",
      arguments: [],
      options: [
        {
          flags: "--dry-run",
          description: "Preview planned additions without writing files (exits with code 10)",
        },
        {
          flags: "--json",
          description: "Emit machine-readable JSON",
        },
      ],
      examples: [
        {
          command: "nebutra sync",
          description:
            "Add any env keys required by declared capabilities to .env.example, create .env.local if missing",
        },
        {
          command: "nebutra sync --dry-run",
          description: "Preview planned additions without writing files",
        },
        {
          command: "nebutra sync --json",
          description: "Emit { added, unchanged, warnings } as JSON for agents",
        },
      ],
    },
    {
      name: "doctor",
      description: "Check local project setup and common Nebutra configuration issues",
      usage: "nebutra doctor [options]",
      arguments: [],
      options: [
        {
          flags: "--json",
          description: "Emit machine-readable JSON",
        },
      ],
      examples: [
        { command: "nebutra doctor", description: "Run interactive health and layout checks" },
        {
          command: "nebutra doctor --json",
          description: "Emit structured { healthy, nodeVersion, checks, preset, root } JSON",
        },
      ],
    },
  ],
};

/**
 * create-sailor CLI - Zero-Question v2 Project Scaffolder
 */
export const createSailorCommand: CommandMeta = {
  name: "create-sailor",
  description:
    "Zero-question v2 project scaffolder for Apache-2.0 Nebutra-Sailor SaaS workspaces (target directory is the only prompt; capabilities and providers activate from env keys)",
  usage: "create-sailor [name] [options]",
  arguments: [
    {
      name: "name",
      description:
        "Project name or target directory (default: my-app; use . for current directory)",
      required: false,
    },
  ],
  options: [
    {
      flags: "-y, --yes",
      description: "Run non-interactively with zero prompts (uses ./my-app when no name is given)",
    },
    {
      flags: "--preset <preset>",
      description: "Sailor Studio preset code or design-language id (e.g. linear, vanta)",
    },
    {
      flags: "-p, --pm <pm>",
      description: "Package manager: pnpm | npm | yarn | bun",
    },
    {
      flags: "--git",
      description: "Initialize a git repository (default: enabled)",
      default: true,
    },
    {
      flags: "--no-git",
      description: "Skip git repository initialization",
    },
    {
      flags: "--install",
      description: "Install dependencies after scaffolding (default: enabled)",
      default: true,
    },
    {
      flags: "--no-install",
      description: "Skip package installation",
    },
    {
      flags: "--dry-run",
      description: "Preview planned scaffold actions without writing files",
    },
    {
      flags: "--json",
      description: "Emit machine-readable NDJSON progress events",
    },
    {
      flags: "--no-color",
      description: "Disable colored output",
    },
  ],
  examples: [
    {
      command: "npx create-sailor@latest my-app",
      description: "Scaffold a ready-to-run Apache-2.0 Sailor workspace in ./my-app",
    },
    {
      command: "npx create-sailor@latest my-app --preset linear --yes",
      description: "Scaffold non-interactively with the linear Sailor Studio look",
    },
    {
      command: "npx create-sailor@latest my-app --dry-run --json",
      description: "Emit planned scaffold steps as machine-readable JSON without writing files",
    },
  ],
};

/**
 * nebutra-mcp CLI - MCP Server for AI Integration
 */
export const nebutraMcpCommand: CommandMeta = {
  name: "nebutra-mcp",
  description:
    "Model Context Protocol (MCP) server that exposes Nebutra project structure and tools to AI agents and editors",
  usage: "nebutra-mcp",
  arguments: [],
  options: [],
  examples: [
    {
      command: "nebutra mcp",
      description: "Start the MCP server via the nebutra CLI",
    },
  ],
};

/**
 * All CLI commands
 */
export const allCommands: CommandMeta[] = [nebultraCommand, createSailorCommand, nebutraMcpCommand];
