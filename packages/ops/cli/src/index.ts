#!/usr/bin/env node

import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command } from "commander";
import { registerAdminCommand } from "./commands/admin";
import { registerAiCommand } from "./commands/ai";
import { registerApplyCommand } from "./commands/apply";
import { registerBrandCommand } from "./commands/brand";
import { registerCompletionsCommand } from "./commands/completions";
import { registerDbCommand } from "./commands/db";
import { registerDevCommand } from "./commands/dev";
import { registerE2eCommand } from "./commands/e2e";
import { registerEnvCommand } from "./commands/env";
import { registerGenerateCommand } from "./commands/generate";
import { registerI18nCommand } from "./commands/i18n";
import { registerInfraCommand } from "./commands/infra";
import { initCommand } from "./commands/init";
import { registerLicenseCommand } from "./commands/license";
import { registerLinkCommand } from "./commands/link";
import { registerLoginCommand } from "./commands/login";
import { registerLogoutCommand } from "./commands/logout";
import { registerMcpCommand } from "./commands/mcp-server";
import { registerSchemaCommand } from "./commands/schema";
import { registerSecretsCommand } from "./commands/secrets";
import { registerServicesCommand } from "./commands/services";
import { registerStatusCommand } from "./commands/status";
import { registerStudioCommand } from "./commands/studio";
import { registerSyncCommand } from "./commands/sync";
import { registerTestCommand } from "./commands/test";
import { registerThemeCommand } from "./commands/theme";
import { registerUiCommand } from "./commands/ui";
import { registerUnlinkCommand } from "./commands/unlink";
import { registerUpgradeCommand } from "./commands/upgrade";
import { registerWhoamiCommand } from "./commands/whoami";
import { CommandError, reportCommandError, runCommand } from "./utils/command-error";
import { applyProxyFromEnv } from "./utils/env-proxy";
import { ExitCode } from "./utils/exit-codes";
import { maybeShowFirstRunBanner } from "./utils/first-run";
import { readCliVersion } from "./utils/resolve-cli-package";
import { maybeNotifyUpdate } from "./utils/update-notifier";

applyProxyFromEnv();

// Error-handling convention: new commands MUST wrap their `.action(...)` body
// with `runCommand(...)` from "./utils/command-error" and throw `CommandError`
// (with a specific `ExitCode`) instead of calling `process.exit` directly.
// Existing commands migrate opportunistically.
//
// Command-naming convention: <resource> <action> (noun-verb), matching gh,
// vercel, and supabase. Examples: `workflow init <provider>`, `db migrate`,
// `infra up`, `env validate`, `secrets list`, `search reindex`, `services
// restart`. Top-level verbs (`init`, `add`, `create`, `dev`, `build`, `lint`,
// `typecheck`, `doctor`) are exceptions — they are the project's primary
// daily-use verbs and stay flat. Exceptions: `e2e <suite>` takes a positional
// argument instead of an action (the suite name *is* the resource). When
// renaming a command, ALWAYS keep the old form as a `.alias()` so existing
// docs/scripts continue to work.

const VERSION = readCliVersion();

export interface BuildProgramOptions {
  readonly version: string;
  readonly isInteractive?: boolean;
}

export function buildProgram(options: BuildProgramOptions): Command {
  const program = new Command();

  // Auto-enable --yes mode when running in non-TTY (piped, CI/CD, Agent environments)
  const isInteractive =
    options.isInteractive ?? (process.stdin.isTTY !== false && process.stdout.isTTY !== false);

  program
    .name("nebutra")
    .description("Nebutra — the CLI for Sailor projects: status, dev, db, and codegen")
    .version(options.version)
    // Existing options
    .option("--verbose", "Enable verbose output")
    .option("--quiet", "Suppress non-essential output")
    // Global flags
    .option("--format <type>", "Output format: json, table, plain")
    .option("--yes", "Skip all interactive prompts (Agent mode)")
    .option("--no-interactive", "Alias for --yes")
    .option("--no-color", "Disable colored output");

  // ─── Core commands ───────────────────────────────────────

  program
    .command("init")
    .description("Initialize a Nebutra project and create nebutra.config.json")
    .option("--dry-run", "Preview changes without writing files (exits with code 10)")
    .option("--if-not-exists", "Skip initialization if nebutra.config.json already exists")
    .action((options, command: Command) =>
      runCommand(async () => {
        const globalOptions = command?.optsWithGlobals ? command.optsWithGlobals() : options;
        await initCommand({
          dryRun: options.dryRun || false,
          yes: globalOptions.yes || false,
          ifNotExists: options.ifNotExists || false,
        });
      }),
    );

  // ─── Delegated commands ──────────────────────────────────

  registerMcpCommand(program);
  registerSchemaCommand(program);
  registerBrandCommand(program);
  registerI18nCommand(program);
  registerInfraCommand(program);
  registerEnvCommand(program);
  registerLicenseCommand(program);
  registerAiCommand(program);
  registerDbCommand(program);
  registerGenerateCommand(program);
  registerDevCommand(program);
  registerTestCommand(program);
  registerE2eCommand(program);
  registerThemeCommand(program);
  registerApplyCommand(program);
  registerStudioCommand(program);
  registerAdminCommand(program);
  registerUiCommand(program);

  // ─── Platform commands ───────────────────────────────────
  registerServicesCommand(program);
  registerSecretsCommand(program);

  // ─── Utility commands ────────────────────────────────────

  registerCompletionsCommand(program);

  // ─── Lifecycle commands (login / logout / whoami / upgrade / link / unlink / status) ─
  registerLoginCommand(program);
  registerLogoutCommand(program);
  registerWhoamiCommand(program);
  registerUpgradeCommand(program);
  registerLinkCommand(program);
  registerUnlinkCommand(program);
  registerStatusCommand(program);
  registerSyncCommand(program);

  program
    .command("doctor")
    .description("Check your Nebutra project setup for common issues")
    .option("--json", "Emit machine-readable JSON")
    .action((options: { json?: boolean; format?: string }, command: Command) =>
      runCommand(async () => {
        const { logger } = await import("./utils/logger");
        const { findMonorepoRoot, findMonorepoRootOrExit } = await import("./utils/delegate");
        const fs = await import("node:fs");
        const path = await import("node:path");

        const globalOptions: Record<string, unknown> = command?.optsWithGlobals
          ? command.optsWithGlobals()
          : options;
        const isJson =
          Boolean(options?.json) ||
          globalOptions.format === "json" ||
          process.env.NEBUTRA_OUTPUT_FORMAT === "json";

        interface DoctorCheck {
          name: string;
          status: "ok" | "warn" | "error";
          message: string;
        }

        const checks: DoctorCheck[] = [];
        let hasErrors = false;
        const nodeVersion = process.version;

        const recordCheck = (
          name: string,
          status: DoctorCheck["status"],
          message: string,
        ): void => {
          checks.push({ name, status, message });
          if (status === "error") {
            hasErrors = true;
          }
          if (isJson) return;
          if (status === "ok") logger.success(message);
          else if (status === "warn") logger.warn(message);
          else logger.error(message);
        };

        if (!isJson) {
          logger.info("Running project health check...");
        }

        let root: string;
        if (isJson) {
          try {
            root = findMonorepoRoot();
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            process.stdout.write(
              `${JSON.stringify(
                {
                  healthy: false,
                  nodeVersion,
                  checks: [{ name: "root", status: "error", message }],
                  preset: "factory",
                  root: null,
                },
                null,
                2,
              )}\n`,
            );
            process.exit(ExitCode.CONFIG_ERROR);
          }
        } else {
          root = findMonorepoRootOrExit();
        }

        // Check Node version
        const majorVersion = parseInt(nodeVersion.replace("v", "").split(".")[0] ?? "0", 10);
        if (majorVersion < 22) {
          recordCheck("node", "error", `Node.js >= 22 required, found ${nodeVersion}`);
        } else {
          recordCheck("node", "ok", `Node.js version OK (${nodeVersion})`);
        }

        // Check nebutra.config.json
        if (fs.existsSync(path.join(root, "nebutra.config.json"))) {
          recordCheck("config", "ok", "nebutra.config.json found");
        } else {
          recordCheck("config", "warn", "nebutra.config.json missing. Try running 'nebutra init'");
        }

        // Check package.json
        if (fs.existsSync(path.join(root, "package.json"))) {
          recordCheck("package.json", "ok", "package.json found");
        } else {
          recordCheck("package.json", "error", "No package.json found in root directory");
        }

        // Check .env files
        const hasEnv =
          fs.existsSync(path.join(root, ".env")) || fs.existsSync(path.join(root, ".env.local"));
        if (hasEnv) {
          recordCheck("env", "ok", "Environment variables configured");
        } else {
          recordCheck(
            "env",
            "warn",
            "No .env or .env.local found. Some features may not work properly.",
          );
        }

        // Check active Sailor Studio preset (packages/design/tokens/project/preset)
        const presetFile = path.join(root, "packages", "design", "tokens", "project", "preset");
        let preset = "factory";
        if (fs.existsSync(presetFile)) {
          try {
            const rawPreset = fs.readFileSync(presetFile, "utf8").trim();
            if (rawPreset) {
              preset = rawPreset;
            }
          } catch {
            // fallback to "factory"
          }
        }
        recordCheck("preset", "ok", `Sailor Studio preset: ${preset}`);

        // ─── Monorepo-layout drift checks ───────────────────────
        // The 2026-05 restructure moved apps/api-gateway → backends/gateway and
        // adopted categorized packages (packages/<category>/<name>). Surface
        // drift so users know to migrate.

        const legacyApiGateway = path.join(root, "apps/api-gateway");
        if (fs.existsSync(legacyApiGateway)) {
          recordCheck(
            "legacy-api-gateway",
            "warn",
            "Legacy `apps/api-gateway/` present. Expected `backends/gateway/` — see CLAUDE.md for the W2.x restructure.",
          );
        }

        const backendsGateway = path.join(root, "backends/gateway");
        if (fs.existsSync(backendsGateway)) {
          recordCheck("gateway", "ok", "backends/gateway/ present");
        } else if (fs.existsSync(path.join(root, "backends"))) {
          // backends/ exists but gateway doesn't — scaffold-only projects may
          // not include it. Quiet pass.
        }

        // Categorized packages: packages/<category>/<name>/package.json should
        // exist (e.g. packages/design/ui, packages/iam/auth). Flat
        // packages/<name>/ that the CLI generates without --category is drift.
        const packagesDir = path.join(root, "packages");
        if (fs.existsSync(packagesDir)) {
          const KNOWN_CATEGORIES = new Set([
            "design",
            "iam",
            "commerce",
            "integrations",
            "platform",
            "ops",
            "ai",
          ]);
          try {
            const entries = fs.readdirSync(packagesDir, { withFileTypes: true });
            const flatPackages: string[] = [];
            for (const entry of entries) {
              if (!entry.isDirectory()) continue;
              if (KNOWN_CATEGORIES.has(entry.name)) continue;
              // A directory that is not a known category AND has its own
              // package.json is a flat (uncategorized) package — drift.
              const pkgPath = path.join(packagesDir, entry.name, "package.json");
              if (fs.existsSync(pkgPath)) flatPackages.push(entry.name);
            }
            if (flatPackages.length > 0) {
              recordCheck(
                "packages-layout",
                "warn",
                `Found ${flatPackages.length} uncategorized package(s) under packages/: ${flatPackages.join(", ")}. ` +
                  "Expected packages/<category>/<name>/ — see CLAUDE.md.",
              );
            } else {
              recordCheck("packages-layout", "ok", "Packages follow categorized layout");
            }
          } catch {
            // ignore — best-effort check
          }
        }

        // Scaffold-meta marker: present iff project was created via
        // create-sailor. Missing is fine for direct forks, but if a stale
        // .nebutra/ dir without scaffold-meta.json exists, that's drift.
        const scaffoldMetaDir = path.join(root, ".nebutra");
        const scaffoldMetaFile = path.join(scaffoldMetaDir, "scaffold-meta.json");
        if (fs.existsSync(scaffoldMetaFile)) {
          recordCheck(
            "scaffold-meta",
            "ok",
            ".nebutra/scaffold-meta.json present (CLI-scaffolded project)",
          );
        } else if (fs.existsSync(scaffoldMetaDir)) {
          recordCheck(
            "scaffold-meta",
            "warn",
            ".nebutra/ directory exists but scaffold-meta.json is missing. Harmless — the marker is provenance only and grants nothing.",
          );
        }

        if (isJson) {
          process.stdout.write(
            `${JSON.stringify(
              {
                healthy: !hasErrors,
                nodeVersion,
                checks,
                preset,
                root,
              },
              null,
              2,
            )}\n`,
          );
          if (hasErrors) {
            process.exit(ExitCode.CONFIG_ERROR);
          }
          return;
        }

        // Post-scaffold golden path when create-sailor marker is present
        if (
          fs.existsSync(scaffoldMetaFile) ||
          fs.existsSync(path.join(root, "nebutra.config.json"))
        ) {
          logger.info("");
          logger.info("Golden path to a running app:");
          logger.info("  1. nebutra status    # what is live, what needs a key");
          logger.info("  2. pnpm dev          # http://localhost:3001");
          logger.info("");
          logger.info("Optional, once you want your own Postgres:");
          logger.info("  pnpm infra:up && pnpm db:migrate");
        }

        if (hasErrors) {
          throw new CommandError({
            code: "doctor_failed",
            message: "Doctor found critical issues that require your attention.",
            suggestion: "Fix the errors above, then re-run `nebutra doctor`.",
            exitCode: ExitCode.CONFIG_ERROR,
          });
        } else {
          logger.success("Doctor is happy. Your project looks healthy!");
        }
      }),
    );

  // ─── Parse & run ─────────────────────────────────────────

  // Merge --no-interactive into --yes for unified handling
  program.hook("preAction", (thisCommand) => {
    const opts = thisCommand.optsWithGlobals();
    // Set --yes=true if running non-interactively or in non-TTY
    if (!isInteractive || opts.noInteractive) {
      opts.yes = true;
    }
  });

  // Add help text with examples for Agents
  program.addHelpText(
    "after",
    `
Examples:
  $ nebutra init                          Initialize a new project
  $ nebutra status                        Show capability readiness (live/local-fallback/missing-key)
  $ nebutra status --json                 Machine-readable capability status
  $ nebutra sync                          Sync .env.example/.env.local with declared capabilities
  $ nebutra sync --dry-run                Preview env-file additions without writing
  $ nebutra dev --app=web                 Start dev for the web app
  $ nebutra db migrate                    Run pending database migrations
  $ nebutra generate app blog             Scaffold a new app
  $ nebutra brand palette --primary=#0033FE --secondary=#0BF1C3  Generate Silk-Refraction brand palette
  $ nebutra theme list                      List all 9 design languages
  $ nebutra theme inspect linear            Inspect a design language manifest
  $ nebutra studio preview linear           Preview a Sailor Studio look
  $ nebutra ui search button                Search @nebutra/ui component contracts
  $ nebutra infra up --lite               Start PostgreSQL + Redis
  $ nebutra test e2e                      Run Playwright E2E tests
  $ nebutra schema --all                  Full CLI schema (for Agents)

  Platform:
  $ nebutra services status               Microservice health overview
  $ nebutra secrets list --tenant org_123 List encrypted secrets

Exit Codes:
  0   Success                       2   Invalid arguments
  1   General error                 3   Resource not found
  4   Permission denied             5   Conflict/exists
  6   Network error (retryable)     7   Timeout (retryable)
  8   Cancelled by user             9   Config error
  10  Dry-run OK                    11  Incompatible
  12  Resource exhausted

Environment:
  NEBUTRA_LOG_LEVEL       Log level (debug|info|warn|error)
  NEBUTRA_OUTPUT_FORMAT   Output format (json|table|plain)
  NO_COLOR                Disable colored output
  CI                      Auto-enable non-interactive mode
`,
  );

  return program;
}

async function main() {
  // Show first-run telemetry opt-out banner (gated by TTY + env + marker)
  maybeShowFirstRunBanner();

  // Start update check in background (non-blocking)
  const notifyUpdate = await maybeNotifyUpdate(VERSION);

  const program = buildProgram({
    version: VERSION,
    isInteractive: process.stdin.isTTY !== false && process.stdout.isTTY !== false,
  });

  if (process.argv.length <= 2) {
    program.outputHelp();
    process.exit(ExitCode.SUCCESS);
  }

  await program.parseAsync(process.argv);

  // Show update notification (if available) after command completes
  await notifyUpdate();
}

function isEntrypoint(): boolean {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(resolve(process.argv[1]));
  } catch {
    return fileURLToPath(import.meta.url) === resolve(process.argv[1]);
  }
}

const entrypoint = isEntrypoint();

if (entrypoint) {
  main().catch((err) => {
    process.exitCode = reportCommandError(err);
  });
}
