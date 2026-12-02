import fs, { lstatSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Command } from "commander";
import pc from "picocolors";
import { delegate, findMonorepoRootOrExit } from "../utils/delegate";
import { ExitCode } from "../utils/exit-codes";
import { logger } from "../utils/logger";

interface I18nCommandOptions {
  dryRun?: boolean;
  format?: string;
  interactive?: boolean;
}

interface ValidationResult {
  locale: string;
  totalKeys: number;
  missingKeys: string[];
  extraKeys: string[];
  coverage: number;
}

interface StatusResult {
  locale: string;
  coverage: number;
  totalKeys: number;
  translatedKeys: number;
  missingKeys: number;
}

/**
 * Find all message directories in the monorepo
 */
function findMessageDirectories(): Map<string, string> {
  const dirs = new Map<string, string>();
  const root = findMonorepoRootOrExit();
  const appsDir = path.join(root, "apps");

  if (fs.existsSync(appsDir)) {
    try {
      const appFolders = readdirSync(appsDir);

      for (const app of appFolders) {
        const appPath = path.join(appsDir, app);
        for (const relMessages of ["messages", path.join("src", "messages")]) {
          const messagesPath = path.join(appPath, relMessages);
          if (fs.existsSync(messagesPath) && lstatSync(messagesPath).isDirectory()) {
            dirs.set(app, messagesPath);
            break;
          }
        }
      }
    } catch (error) {
      logger.debug(
        `Error scanning apps directory: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  if (dirs.size === 0) {
    for (const relMessages of ["messages", path.join("src", "messages")]) {
      const rootMessages = path.join(root, relMessages);
      if (fs.existsSync(rootMessages) && lstatSync(rootMessages).isDirectory()) {
        dirs.set(path.basename(root), rootMessages);
        break;
      }
    }
  }

  return dirs;
}

export function getNestedLocaleValue(obj: Record<string, unknown>, dotPath: string): unknown {
  return dotPath.split(".").reduce<unknown>((current, segment) => {
    if (
      current !== null &&
      typeof current === "object" &&
      !Array.isArray(current) &&
      segment in (current as Record<string, unknown>)
    ) {
      return (current as Record<string, unknown>)[segment];
    }
    return undefined;
  }, obj);
}

/**
 * Parse a locale JSON file and extract all keys (flattened)
 */
function extractKeys(obj: Record<string, unknown>, prefix = ""): Set<string> {
  const keys = new Set<string>();

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      const nestedKeys = extractKeys(value as Record<string, unknown>, fullKey);
      for (const k of nestedKeys) {
        keys.add(k);
      }
    } else {
      keys.add(fullKey);
    }
  }

  return keys;
}

/**
 * Load a locale JSON file
 */
function loadLocaleFile(filePath: string): Record<string, unknown> | null {
  try {
    const content = readFileSync(filePath, "utf-8");
    return JSON.parse(content) as Record<string, unknown>;
  } catch (error) {
    logger.debug(
      `Failed to parse ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
}

/**
 * Handle 'nebutra i18n sync' command
 */
async function handleI18nSync(options: I18nCommandOptions) {
  const isJson = options.format === "json";
  if (!isJson) {
    logger.info("Syncing language files across the project...");
  }

  const root = findMonorepoRootOrExit();
  const scriptPath = path.join(root, "scripts", "i18n-sync.mjs");
  if (!options.dryRun && !fs.existsSync(scriptPath)) {
    logger.error(`Missing sync script at ${scriptPath}.`);
    process.exit(ExitCode.NOT_FOUND);
  }

  const syncResult = await delegate({
    command: "node",
    args: ["scripts/i18n-sync.mjs"],
    cwd: root,
    dryRun: options.dryRun,
    interactive: isJson ? false : (options.interactive ?? true),
    label: "Sync language files",
  });

  if (syncResult.exitCode !== 0) {
    if (!isJson) {
      logger.error(syncResult.stderr || "Failed to sync language files");
    } else {
      console.log(
        JSON.stringify(
          {
            command: "i18n:sync",
            exitCode: syncResult.exitCode,
            success: false,
            ...(syncResult.stderr && { stderr: syncResult.stderr }),
          },
          null,
          2,
        ),
      );
    }
    process.exit(syncResult.exitCode);
  }

  if (isJson) {
    console.log(
      JSON.stringify(
        {
          command: "i18n:sync",
          exitCode: 0,
          success: true,
          ...(options.dryRun ? { dryRun: true } : {}),
          ...(syncResult.stdout && { stdout: syncResult.stdout }),
        },
        null,
        2,
      ),
    );
  } else if (!options.dryRun) {
    if (syncResult.stdout) {
      console.log(syncResult.stdout);
    }
    logger.success("Language files synced successfully");
  }
}

/**
 * Handle 'nebutra i18n validate' command
 */
async function handleI18nValidate(options: I18nCommandOptions) {
  const isJson = options.format === "json";
  if (!isJson) {
    logger.info("Validating translation files...");
  }

  const root = findMonorepoRootOrExit();
  const verifyScript = path.join(root, "scripts", "verify-i18n-keys.mjs");
  if (fs.existsSync(verifyScript)) {
    const verifyResult = await delegate({
      command: "node",
      args: ["scripts/verify-i18n-keys.mjs"],
      cwd: root,
      dryRun: options.dryRun,
      interactive: isJson ? false : (options.interactive ?? true),
      label: "Verify i18n keys",
    });

    if (isJson) {
      console.log(
        JSON.stringify(
          {
            command: "i18n:validate",
            exitCode: verifyResult.exitCode,
            success: verifyResult.exitCode === 0,
            ...(verifyResult.stdout && { stdout: verifyResult.stdout }),
            ...(verifyResult.stderr && { stderr: verifyResult.stderr }),
          },
          null,
          2,
        ),
      );
    } else {
      if (verifyResult.stdout) {
        console.log(verifyResult.stdout);
      }
      if (verifyResult.exitCode === 0) {
        logger.success("All translation files passed key verification");
      } else if (verifyResult.stderr) {
        console.error(verifyResult.stderr);
      }
    }

    if (verifyResult.exitCode !== 0) {
      process.exit(verifyResult.exitCode);
    }
    return;
  }

  const messagesDirs = findMessageDirectories();

  if (messagesDirs.size === 0) {
    logger.warn("No message directories found in the project");
    process.exit(ExitCode.NOT_FOUND);
  }

  const results: Map<string, ValidationResult[]> = new Map();
  let hasErrors = false;

  for (const [app, messagesPath] of messagesDirs) {
    const appResults: ValidationResult[] = [];

    try {
      const localeFiles = readdirSync(messagesPath).filter((f) => f.endsWith(".json"));

      if (localeFiles.length === 0) {
        continue;
      }

      // Load reference locale (en.json) as baseline
      const referencePath = path.join(messagesPath, "en.json");
      const referenceData = loadLocaleFile(referencePath);

      if (!referenceData) {
        logger.warn(`Could not load reference locale en.json from ${app}`);
        continue;
      }

      const referenceKeys = extractKeys(referenceData);

      // Compare all other locales against reference
      for (const localeFile of localeFiles) {
        if (localeFile === "en.json") continue;

        const locale = localeFile.replace(".json", "");
        const localePath = path.join(messagesPath, localeFile);
        const localeData = loadLocaleFile(localePath);

        if (!localeData) {
          logger.debug(`Could not parse ${localeFile}`);
          continue;
        }

        const localeKeys = extractKeys(localeData);
        const missingKeys = Array.from(referenceKeys).filter((k) => !localeKeys.has(k));
        const extraKeys = Array.from(localeKeys).filter((k) => !referenceKeys.has(k));
        const coverage =
          referenceKeys.size > 0
            ? ((referenceKeys.size - missingKeys.length) / referenceKeys.size) * 100
            : 100;

        if (missingKeys.length > 0 || extraKeys.length > 0) {
          hasErrors = true;
        }

        appResults.push({
          locale,
          totalKeys: referenceKeys.size,
          missingKeys,
          extraKeys,
          coverage: Math.round(coverage * 100) / 100,
        });
      }

      if (appResults.length > 0) {
        results.set(app, appResults);
      }
    } catch (error) {
      logger.debug(
        `Error validating ${app}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  if (options.format === "json") {
    const output = {
      command: "i18n:validate",
      success: !hasErrors,
      results: Array.from(results.entries()).reduce(
        (acc, [app, appResults]) => {
          acc[app] = appResults;
          return acc;
        },
        {} as Record<string, ValidationResult[]>,
      ),
    };
    console.log(JSON.stringify(output, null, 2));
  } else {
    // Pretty-print validation results
    for (const [app, appResults] of results) {
      logger.info(`${pc.bold(app)}:`);

      for (const result of appResults) {
        const coverageColor =
          result.coverage >= 100 ? pc.green : result.coverage >= 80 ? pc.yellow : pc.red;
        const coverageStr = coverageColor(`${result.coverage}%`);

        logger.info(
          `  ${pc.cyan(result.locale.padEnd(5))} ${coverageStr.padEnd(20)} [${result.totalKeys} keys]`,
        );

        if (result.missingKeys.length > 0) {
          logger.warn(
            `    Missing: ${result.missingKeys.slice(0, 5).join(", ")}${result.missingKeys.length > 5 ? ` (+ ${result.missingKeys.length - 5} more)` : ""}`,
          );
        }

        if (result.extraKeys.length > 0) {
          logger.warn(
            `    Extra: ${result.extraKeys.slice(0, 5).join(", ")}${result.extraKeys.length > 5 ? ` (+ ${result.extraKeys.length - 5} more)` : ""}`,
          );
        }
      }
    }
  }

  if (hasErrors) {
    process.exit(ExitCode.CONFLICT);
  }
}

/**
 * Handle 'nebutra i18n add <locale>' command
 */
async function handleI18nAdd(locale: string, options: I18nCommandOptions) {
  // Validate locale format (should be 2-letter or xx-YY format)
  if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(locale)) {
    logger.error(`Invalid locale format: ${locale}. Use 'en', 'es', 'zh-CN', etc.`);
    process.exit(ExitCode.INVALID_ARGS);
  }

  const messagesDirs = findMessageDirectories();

  if (messagesDirs.size === 0) {
    logger.error("No message directories found in the project");
    process.exit(ExitCode.NOT_FOUND);
  }

  const createdLocales: Array<{ app: string; path: string }> = [];
  let hasErrors = false;

  for (const [app, messagesPath] of messagesDirs) {
    const newLocalePath = path.join(messagesPath, `${locale}.json`);

    // Check if locale already exists
    if (fs.existsSync(newLocalePath)) {
      logger.warn(`Locale ${locale} already exists in ${app}`);
      continue;
    }

    try {
      // Load reference (en.json) as template
      const referencePath = path.join(messagesPath, "en.json");
      const referenceData = loadLocaleFile(referencePath);

      if (!referenceData) {
        logger.warn(`Could not load reference en.json from ${app}, skipping...`);
        continue;
      }

      // Create a copy with empty string values to indicate missing translations
      const newLocaleData = JSON.parse(JSON.stringify(referenceData)) as Record<string, unknown>;

      // Recursively set all string values to empty
      function emptyValues(obj: Record<string, unknown>): void {
        for (const key in obj) {
          if (typeof obj[key] === "string") {
            obj[key] = "";
          } else if (typeof obj[key] === "object" && obj[key] !== null) {
            emptyValues(obj[key] as Record<string, unknown>);
          }
        }
      }

      emptyValues(newLocaleData);

      if (!options.dryRun) {
        writeFileSync(newLocalePath, JSON.stringify(newLocaleData, null, 2) + "\n");
        createdLocales.push({ app, path: newLocalePath });
        logger.success(`Created ${locale} locale in ${app}`);
      } else {
        logger.info(`Would create ${locale} locale in ${app}`);
      }
    } catch (error) {
      logger.error(
        `Failed to create locale in ${app}: ${error instanceof Error ? error.message : String(error)}`,
      );
      hasErrors = true;
    }
  }

  if (options.format === "json") {
    console.log(
      JSON.stringify(
        {
          command: "i18n:add",
          locale,
          dryRun: options.dryRun || false,
          created: createdLocales,
          success: !hasErrors,
        },
        null,
        2,
      ),
    );
  } else if (!options.dryRun) {
    logger.success(`Locale '${locale}' added to ${createdLocales.length} app(s)`);
  }

  if (hasErrors) {
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Handle 'nebutra i18n status' command
 */
async function handleI18nStatus(options: I18nCommandOptions) {
  logger.info("Checking translation coverage...");

  const messagesDirs = findMessageDirectories();

  if (messagesDirs.size === 0) {
    logger.warn("No message directories found in the project");
    process.exit(ExitCode.NOT_FOUND);
  }

  const results: Map<string, StatusResult[]> = new Map();
  let totalCoverage = 0;
  let appCount = 0;

  for (const [app, messagesPath] of messagesDirs) {
    const appResults: StatusResult[] = [];

    try {
      const localeFiles = readdirSync(messagesPath).filter((f) => f.endsWith(".json"));

      if (localeFiles.length === 0) {
        continue;
      }

      // Load reference locale
      const referencePath = path.join(messagesPath, "en.json");
      const referenceData = loadLocaleFile(referencePath);

      if (!referenceData) {
        logger.debug(`Could not load reference locale from ${app}`);
        continue;
      }

      const referenceKeys = extractKeys(referenceData);

      for (const localeFile of localeFiles) {
        const locale = localeFile.replace(".json", "");
        const localePath = path.join(messagesPath, localeFile);
        const localeData = loadLocaleFile(localePath);

        if (!localeData) {
          continue;
        }

        const translatedKeys = Array.from(referenceKeys).filter((k) => {
          // Count as translated if key exists at nested dot-path and value is non-empty
          const value = getNestedLocaleValue(localeData, k);
          return value !== undefined && value !== null && value !== "";
        }).length;

        const missingKeys = referenceKeys.size - translatedKeys;
        const coverage = referenceKeys.size > 0 ? (translatedKeys / referenceKeys.size) * 100 : 0;

        appResults.push({
          locale,
          coverage: Math.round(coverage * 100) / 100,
          totalKeys: referenceKeys.size,
          translatedKeys,
          missingKeys,
        });
      }

      if (appResults.length > 0) {
        results.set(app, appResults);
        appCount++;
        totalCoverage += appResults.reduce((sum, r) => sum + r.coverage, 0) / appResults.length;
      }
    } catch (error) {
      logger.debug(
        `Error checking status for ${app}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  if (options.format === "json") {
    const output = {
      command: "i18n:status",
      averageCoverage: appCount > 0 ? Math.round((totalCoverage / appCount) * 100) / 100 : 0,
      results: Array.from(results.entries()).reduce(
        (acc, [app, appResults]) => {
          acc[app] = appResults;
          return acc;
        },
        {} as Record<string, StatusResult[]>,
      ),
    };
    console.log(JSON.stringify(output, null, 2));
  } else {
    // Pretty-print status
    for (const [app, appResults] of results) {
      logger.info(`${pc.bold(app)}:`);

      for (const result of appResults) {
        let coverageBar = "";
        const barLength = 20;
        const filledLength = Math.round((result.coverage / 100) * barLength);
        coverageBar = "█".repeat(filledLength) + "░".repeat(barLength - filledLength);

        const coverageColor =
          result.coverage >= 100 ? pc.green : result.coverage >= 80 ? pc.yellow : pc.red;
        const coverageStr = coverageColor(`${result.coverage.toFixed(1)}%`);

        logger.info(`  ${pc.cyan(result.locale.padEnd(5))} [${coverageBar}] ${coverageStr}`);
        logger.info(
          `    ${result.translatedKeys}/${result.totalKeys} keys (${result.missingKeys} missing)`,
        );
      }
    }

    if (appCount > 0) {
      const avgCoverage = totalCoverage / appCount;
      const avgColor = avgCoverage >= 100 ? pc.green : avgCoverage >= 80 ? pc.yellow : pc.red;
      logger.info(`\nAverage coverage: ${avgColor(avgCoverage.toFixed(1) + "%")}`);
    }
  }
}

/**
 * Register the i18n command group
 */
export function registerI18nCommand(program: Command) {
  const i18n = program.command("i18n").description("Manage internationalization and translations");

  // nebutra i18n sync
  i18n
    .command("sync")
    .description("Synchronize language translations across the project")
    .option("--dry-run", "Preview changes without executing")
    .option("--format <type>", "Output format: json or plain")
    .action(async (options, command: Command) => {
      // `--format` is also a global root-program option, so a user-supplied
      // value binds there, not to this subcommand's local option — read it
      // via `command.optsWithGlobals()`, not `options.optsWithGlobals?.()`
      // (which is always undefined; `options` is a plain object).
      const globalOptions = command.optsWithGlobals?.() || options;
      await handleI18nSync({
        dryRun: options.dryRun || false,
        format: options.format || globalOptions.format,
        interactive: globalOptions.yes !== true,
      });
    });

  // nebutra i18n validate
  i18n
    .command("validate")
    .description("Validate all locale files for missing or extra keys")
    .option("--format <type>", "Output format: json or plain")
    .action(async (options, command: Command) => {
      const globalOptions = command.optsWithGlobals?.() || options;
      await handleI18nValidate({
        format: options.format || globalOptions.format,
        interactive: globalOptions.yes !== true,
      });
    });

  // nebutra i18n add
  i18n
    .command("add <locale>")
    .description("Add a new locale with template files (e.g. 'en', 'es', 'zh-CN')")
    .option("--dry-run", "Preview what would be created without writing files")
    .option("--format <type>", "Output format: json or plain")
    .action(async (locale: string, options, command: Command) => {
      const globalOptions = command.optsWithGlobals?.() || options;
      await handleI18nAdd(locale, {
        dryRun: options.dryRun || false,
        format: options.format || globalOptions.format,
        interactive: globalOptions.yes !== true,
      });
    });

  // nebutra i18n status
  i18n
    .command("status")
    .description("Show translation coverage per locale and app")
    .option("--format <type>", "Output format: json or plain")
    .action(async (options, command: Command) => {
      const globalOptions = command.optsWithGlobals?.() || options;
      await handleI18nStatus({
        format: options.format || globalOptions.format,
        interactive: globalOptions.yes !== true,
      });
    });
}
