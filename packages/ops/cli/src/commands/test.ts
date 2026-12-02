import type { Command } from "commander";
import { mergeGlobalOptions, type RegisterCommand } from "../utils/commander-types";

type OutputFormat = "json" | "plain" | "table";
function asOutputFormat(value: unknown): OutputFormat | undefined {
  if (value === "json" || value === "plain" || value === "table") return value;
  return undefined;
}

import * as p from "@clack/prompts";
import pc from "picocolors";
import { pnpmRun, turboRun } from "../utils/delegate";
import { ExitCode } from "../utils/exit-codes";
import { dryRunOutput } from "../utils/output";

interface TestOptions {
  watch?: boolean;
  coverage?: boolean;
  app?: string;
  dryRun?: boolean;
  verbose?: boolean;
  quiet?: boolean;
  format?: string;
}

interface E2EOptions {
  ui?: boolean;
  ci?: boolean;
  dryRun?: boolean;
  verbose?: boolean;
  quiet?: boolean;
  format?: string;
}

interface SizeOptions {
  why?: boolean;
  dryRun?: boolean;
  verbose?: boolean;
  quiet?: boolean;
  format?: string;
}

/**
 * Canonical mapping from CLI `--app` filters (and legacy path aliases) to
 * monorepo workspace package names for `turbo run test --filter`.
 */
export const TEST_PACKAGE_MAP: Record<string, string> = {
  // Apps & backends
  landing: "@nebutra/landing",
  web: "@nebutra/web",
  admin: "@nebutra/admin",
  auth: "@nebutra/auth-center",
  "auth-center": "@nebutra/auth-center",
  design: "@nebutra/design",
  studio: "@nebutra/studio",
  idp: "@nebutra/idp",
  router: "@nebutra/router",
  forge: "@nebutra/forge",
  "sailor-docs": "@nebutra/sailor-docs",
  docs: "@nebutra/sailor-docs",
  storybook: "@nebutra/storybook",
  "mail-preview": "@nebutra/mail-preview",
  kcq: "@nebutra/kcq",
  "kcq-docs": "@nebutra/kcq-docs",
  gateway: "@nebutra/gateway",
  "backends/gateway": "@nebutra/gateway",
  // Workspace packages
  ui: "@nebutra/ui",
  tokens: "@nebutra/tokens",
  brand: "@nebutra/brand",
  theme: "@nebutra/theme",
  fonts: "@nebutra/fonts",
  icons: "@nebutra/icons",
  preset: "@nebutra/preset",
  queue: "@nebutra/queue",
  search: "@nebutra/search",
  cache: "@nebutra/cache",
  email: "@nebutra/email",
  notifications: "@nebutra/notifications",
  permissions: "@nebutra/permissions",
  webhooks: "@nebutra/webhooks",
  metering: "@nebutra/metering",
  billing: "@nebutra/billing",
  uploads: "@nebutra/uploads",
  vault: "@nebutra/vault",
  tenant: "@nebutra/tenant",
  audit: "@nebutra/audit",
  agents: "@nebutra/agents",
  mcp: "@nebutra/mcp",
};

/**
 * List of canonical app/package filters advertised for `nebutra test --app`.
 */
export const VALID_APPS = [
  "landing",
  "web",
  "admin",
  "auth",
  "design",
  "studio",
  "idp",
  "router",
  "forge",
  "sailor-docs",
  "docs",
  "storybook",
  "kcq",
  "kcq-docs",
  "gateway",
  "ui",
  "tokens",
  "brand",
  "theme",
  "fonts",
  "icons",
  "preset",
  "queue",
  "search",
  "cache",
  "email",
  "notifications",
  "permissions",
  "webhooks",
  "metering",
  "billing",
  "uploads",
  "vault",
  "tenant",
  "audit",
  "agents",
  "mcp",
] as const;

/**
 * Validate and resolve an `--app` filter to its workspace package name.
 */
export function resolveTestFilter(app: string): string {
  if (app === "design-docs") {
    throw new Error(
      `App ${pc.red("design-docs")} has been retired. Use ${pc.cyan("--app=design")} or ${pc.cyan("--app=sailor-docs")} instead.`,
    );
  }
  const mapped = TEST_PACKAGE_MAP[app];
  if (!mapped) {
    const suggestion = pc.yellow(`Valid apps: ${VALID_APPS.join(", ")}`);
    throw new Error(`Invalid app: ${pc.red(app)}\n${suggestion}`);
  }
  return mapped;
}

const validateApp = resolveTestFilter;

/**
 * Handle test command
 */
export async function testCommand(options: TestOptions) {
  if (options.dryRun) {
    dryRunOutput(
      {
        mode: "dry-run",
        timestamp: new Date().toISOString(),
        command: "test",
        options: {
          app: options.app,
          watch: options.watch,
          coverage: options.coverage,
        },
        task: options.coverage
          ? "pnpm test:coverage"
          : options.watch
            ? "pnpm test:watch"
            : "pnpm test",
      },
      { format: asOutputFormat(options.format) },
    );
    process.exit(ExitCode.DRY_RUN_OK);
  }

  try {
    if (options.app && (options.watch || options.coverage)) {
      p.log.error(
        pc.red("Cannot use --watch or --coverage with --app filter (app-level tests use turbo)"),
      );
      process.exit(ExitCode.INVALID_ARGS);
    }

    if (options.app) {
      const appName = validateApp(options.app);
      if (!options.quiet) {
        p.log.info(pc.cyan(`Running tests for ${pc.bold(appName)}...`));
      }
      const result = await turboRun("test", { filter: appName });
      process.exit(result.exitCode);
    }

    let script = "test";
    if (options.coverage) script = "test:coverage";
    else if (options.watch) script = "test:watch";

    if (!options.quiet) {
      const msg =
        script === "test:coverage"
          ? "Running tests with coverage..."
          : script === "test:watch"
            ? "Running tests in watch mode..."
            : "Running tests...";
      p.log.info(pc.cyan(msg));
    }

    const result = await pnpmRun(script, { interactive: true });
    process.exit(result.exitCode);
  } catch (error) {
    if (error instanceof Error) {
      p.log.error(pc.red(error.message));
    } else {
      p.log.error(pc.red("Unknown error occurred"));
    }
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Handle test e2e command
 */
export async function testE2eCommand(options: E2EOptions) {
  if (options.dryRun) {
    dryRunOutput(
      {
        mode: "dry-run",
        timestamp: new Date().toISOString(),
        command: "test e2e",
        options: {
          ui: options.ui,
          ci: options.ci,
        },
        task: options.ci ? "pnpm e2e:ci" : options.ui ? "pnpm e2e:ui" : "pnpm e2e",
      },
      { format: asOutputFormat(options.format) },
    );
    process.exit(ExitCode.DRY_RUN_OK);
  }

  try {
    if (options.ui && options.ci) {
      p.log.error(pc.red("Cannot use --ui and --ci together"));
      process.exit(ExitCode.INVALID_ARGS);
    }

    let script = "e2e";
    if (options.ci) script = "e2e:ci";
    else if (options.ui) script = "e2e:ui";

    if (!options.quiet) {
      const msg =
        script === "e2e:ci"
          ? "Running E2E tests (CI mode)..."
          : script === "e2e:ui"
            ? "Opening E2E tests in UI mode..."
            : "Running E2E tests...";
      p.log.info(pc.cyan(msg));
    }

    const result = await pnpmRun(script, { interactive: true });
    process.exit(result.exitCode);
  } catch (error) {
    if (error instanceof Error) {
      p.log.error(pc.red(error.message));
    } else {
      p.log.error(pc.red("Unknown error occurred"));
    }
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Handle test size command
 */
export async function testSizeCommand(options: SizeOptions) {
  if (options.dryRun) {
    dryRunOutput(
      {
        mode: "dry-run",
        timestamp: new Date().toISOString(),
        command: "test size",
        options: {
          why: options.why,
        },
        task: options.why ? "pnpm size:why" : "pnpm size",
      },
      { format: asOutputFormat(options.format) },
    );
    process.exit(ExitCode.DRY_RUN_OK);
  }

  try {
    const script = options.why ? "size:why" : "size";

    if (!options.quiet) {
      const msg = options.why
        ? "Analyzing bundle size (showing largest assets)..."
        : "Checking bundle size...";
      p.log.info(pc.cyan(msg));
    }

    const result = await pnpmRun(script, { interactive: true });
    process.exit(result.exitCode);
  } catch (error) {
    if (error instanceof Error) {
      p.log.error(pc.red(error.message));
    } else {
      p.log.error(pc.red("Unknown error occurred"));
    }
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Handle test arch command
 */
export async function testArchCommand(options: Omit<TestOptions, "watch" | "coverage" | "app">) {
  if (options.dryRun) {
    dryRunOutput(
      {
        mode: "dry-run",
        timestamp: new Date().toISOString(),
        command: "test arch",
        task: "pnpm test:arch",
      },
      { format: asOutputFormat(options.format) },
    );
    process.exit(ExitCode.DRY_RUN_OK);
  }

  try {
    if (!options.quiet) {
      p.log.info(pc.cyan("Running architecture tests..."));
    }

    const result = await pnpmRun("test:arch", { interactive: true });
    process.exit(result.exitCode);
  } catch (error) {
    if (error instanceof Error) {
      p.log.error(pc.red(error.message));
    } else {
      p.log.error(pc.red("Unknown error occurred"));
    }
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Register test and test subcommands
 */
export const registerTestCommand: RegisterCommand = (program) => {
  const testCmd = program
    .command("test [subcommand]")
    .description("Run tests (Vitest, Playwright, bundle size, architecture)")
    .option("--watch", "Run tests in watch mode (unit tests only)")
    .option("--coverage", "Generate coverage report (unit tests only)")
    .option("--app <name>", `Run tests for specific app: ${VALID_APPS.join(", ")}`)
    .option("--dry-run", "Preview what would run (exit code 10)")
    .action(
      async (
        subcommand: string | undefined,
        options: Record<string, unknown>,
        command: Command,
      ) => {
        const globalOptions = mergeGlobalOptions(options, command);
        const base = {
          dryRun: Boolean(options.dryRun),
          quiet: Boolean(globalOptions.quiet),
          verbose: Boolean(globalOptions.verbose),
          format: asOutputFormat(globalOptions.format),
        };

        if (subcommand === "e2e") {
          await testE2eCommand({ ...base, ui: Boolean(options.ui), ci: Boolean(options.ci) });
        } else if (subcommand === "size") {
          await testSizeCommand({ ...base, why: Boolean(options.why) });
        } else if (subcommand === "arch") {
          await testArchCommand(base);
        } else {
          await testCommand({
            ...base,
            watch: Boolean(options.watch),
            coverage: Boolean(options.coverage),
            app: typeof options.app === "string" ? options.app : undefined,
          });
        }
      },
    );

  testCmd
    .command("e2e")
    .description("Run end-to-end tests (Playwright)")
    .option("--ui", "Open interactive UI mode")
    .option("--ci", "Run in CI mode with strict options")
    .option("--dry-run", "Preview what would run (exit code 10)")
    .action(async (options: Record<string, unknown>, command: Command) => {
      const globalOptions = mergeGlobalOptions(options, command);
      await testE2eCommand({
        ui: Boolean(options.ui),
        ci: Boolean(options.ci),
        dryRun: Boolean(options.dryRun),
        quiet: Boolean(globalOptions.quiet),
        verbose: Boolean(globalOptions.verbose),
        format: asOutputFormat(globalOptions.format),
      });
    });

  testCmd
    .command("size")
    .description("Check bundle size (analyze largest assets)")
    .option("--why", "Show breakdown of largest bundle assets")
    .option("--dry-run", "Preview what would run (exit code 10)")
    .action(async (options: Record<string, unknown>, command: Command) => {
      const globalOptions = mergeGlobalOptions(options, command);
      await testSizeCommand({
        why: Boolean(options.why),
        dryRun: Boolean(options.dryRun),
        quiet: Boolean(globalOptions.quiet),
        verbose: Boolean(globalOptions.verbose),
        format: asOutputFormat(globalOptions.format),
      });
    });

  testCmd
    .command("arch")
    .description("Run architecture tests (verify design layer isolation)")
    .option("--dry-run", "Preview what would run (exit code 10)")
    .action(async (options: Record<string, unknown>, command: Command) => {
      const globalOptions = mergeGlobalOptions(options, command);
      await testArchCommand({
        dryRun: Boolean(options.dryRun),
        quiet: Boolean(globalOptions.quiet),
        verbose: Boolean(globalOptions.verbose),
        format: asOutputFormat(globalOptions.format),
      });
    });
};
