import fs from "node:fs/promises";
import path from "node:path";
import * as p from "@clack/prompts";
import type { Command } from "commander";
import pc from "picocolors";
import { emitLicenseCliEvent } from "../utils/analytics-emit";
import { getConfigDir as resolveConfigDir } from "../utils/config-dir";
import { ExitCode } from "../utils/exit-codes";
import { logger } from "../utils/logger";

// Configurable base URL: falls back to production landing origin.
// Override with NEBUTRA_LICENSE_API_URL for self-hosted / local dev.
const LICENSE_API_BASE = process.env.NEBUTRA_LICENSE_API_URL ?? "https://nebutra.com";

async function getConfigDir() {
  const configDir = resolveConfigDir();
  try {
    await fs.mkdir(configDir, { recursive: true });
  } catch (_e) {
    // ignore
  }
  return configDir;
}

const KNOWN_TIERS = ["FREE", "STARTER", "PRO", "TEAM", "BUSINESS", "ENTERPRISE"] as const;
const KNOWN_TYPES = ["STANDARD", "SUBSCRIPTION", "PERPETUAL", "TRIAL", "INTERNAL"] as const;

function canonicalizeLabel<const T extends readonly string[]>(
  raw: string | undefined,
  allowed: T,
): T[number] | "CUSTOM" | "UNKNOWN" {
  if (!raw) return "UNKNOWN";
  const upper = raw.trim().toUpperCase();
  const matched = allowed.find((item) => item === upper);
  return matched ?? "CUSTOM";
}

/**
 * Validates the license key against the Nebutra API before writing it locally.
 * Returns tier info on success, throws on failure.
 */
async function validateKeyRemotely(key: string): Promise<{ tier: string; type: string }> {
  const url = `${LICENSE_API_BASE}/api/license/validate?key=${encodeURIComponent(key)}`;
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch (_err) {
    throw new Error(
      `Could not reach the Nebutra license server (${LICENSE_API_BASE}). ` +
        `Check your internet connection or set NEBUTRA_LICENSE_API_URL.`,
    );
  }

  if (res.status === 404) {
    throw new Error("License key not found. Please check the key and try again.");
  }
  if (res.status === 410) {
    throw new Error("License key has expired. Please renew your license at nebutra.com.");
  }
  if (!res.ok) {
    throw new Error(`License validation failed (HTTP ${res.status}). Please try again later.`);
  }

  const data = (await res.json()) as { valid?: boolean; tier?: string; type?: string };
  if (!data.valid) {
    throw new Error("License key is not valid. Please check the key and try again.");
  }

  return {
    tier: canonicalizeLabel(data.tier, KNOWN_TIERS),
    type: canonicalizeLabel(data.type, KNOWN_TYPES),
  };
}

/**
 * Map a caught error to a stable analytics `error_code`. Keeps emissions
 * high-signal without leaking raw error messages (which may contain keys/URLs).
 */
function resolveErrorCode(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/Invalid license key format/i.test(message)) return "invalid_format";
  if (/license server/i.test(message)) return "network_error";
  if (/not found/i.test(message)) return "not_found";
  if (/expired/i.test(message)) return "expired";
  if (/not valid/i.test(message)) return "invalid_key";
  if (/HTTP \d+/i.test(message)) return "http_error";
  return "unknown";
}

export async function activateLicenseCommand(key: string, options: Record<string, unknown>) {
  const isJson = options.format === "json" || process.env.NEBUTRA_OUTPUT_FORMAT === "json";
  const isQuiet = options.quiet === true || isJson;
  if (!isQuiet) p.intro(pc.bgCyan(pc.black(" Nebutra License Activation ")));

  // Fire-and-forget — analytics for attempt is emitted before any network I/O.
  emitLicenseCliEvent({ action: "activate_attempted" });

  try {
    if (key.length < 10) {
      throw new Error("Invalid license key format.");
    }

    // Validate against the server before persisting locally
    if (!isQuiet) p.log.step("Validating license key with Nebutra...");
    const { tier, type } = await validateKeyRemotely(key);

    const configDir = await getConfigDir();
    const licensePath = path.join(configDir, "license.json");
    const activatedAt = new Date().toISOString();

    await fs.writeFile(
      licensePath,
      JSON.stringify({ licenseKey: key, tier, type, activatedAt }, null, 2),
      "utf-8",
    );

    if (isJson) {
      process.stdout.write(
        `${JSON.stringify(
          { command: "license activate", success: true, tier, type, activatedAt, licensePath },
          null,
          2,
        )}\n`,
      );
    } else if (!isQuiet) {
      p.log.success(pc.green(`${tier} license activated and saved to ${licensePath}`));
      p.outro(
        pc.cyan(
          "Recorded locally. Sailor scaffolds are Apache-2.0 — this doesn't unlock CLI features; " +
            "paid tiers are support and hosting, see nebutra.com/pricing.",
        ),
      );
    }

    emitLicenseCliEvent({ action: "activated", tier, type });
  } catch (error) {
    const errorCode = resolveErrorCode(error);
    emitLicenseCliEvent({
      action: "failed",
      error_code: errorCode,
    });

    if (isJson) {
      process.stdout.write(
        `${JSON.stringify(
          {
            command: "license activate",
            success: false,
            code: errorCode,
            error: error instanceof Error ? error.message : String(error),
          },
          null,
          2,
        )}\n`,
      );
    } else if (!isQuiet) {
      p.log.error(pc.red("Activation failed"));
      logger.error(error instanceof Error ? error.message : String(error));
      p.outro("Please check your key and try again.");
    }
    process.exit(ExitCode.ERROR);
  }
}

export async function statusLicenseCommand(options: Record<string, unknown>) {
  const isJson = options.format === "json" || process.env.NEBUTRA_OUTPUT_FORMAT === "json";
  const isQuiet = options.quiet === true || isJson;
  if (!isQuiet) p.intro(pc.bgCyan(pc.black(" Nebutra License Status ")));

  try {
    const configDir = await getConfigDir();
    const licensePath = path.join(configDir, "license.json");

    const content = await fs.readFile(licensePath, "utf-8");
    const data = JSON.parse(content);

    if (data.licenseKey) {
      if (isJson) {
        process.stdout.write(
          `${JSON.stringify(
            {
              active: true,
              keyPrefix: `${(data.licenseKey as string).substring(0, 8)}...`,
              tier: data.tier ?? null,
              type: data.type ?? null,
              activatedAt: data.activatedAt ?? null,
            },
            null,
            2,
          )}\n`,
        );
      } else if (!isQuiet) {
        p.log.success(pc.green("License is active!"));
        p.log.info(`Key:       ${(data.licenseKey as string).substring(0, 8)}...`);
        if (data.tier) p.log.info(`Tier:      ${pc.bold(data.tier as string)}`);
        if (data.type) p.log.info(`Type:      ${data.type as string}`);
        p.log.info(`Activated: ${new Date(data.activatedAt as string).toLocaleString()}`);
        p.log.message(
          pc.dim(
            "Note: this record is informational. Sailor scaffolds are Apache-2.0 and the " +
              "CLI has no premium features gated behind a license key.",
          ),
        );
        p.outro(pc.cyan("See nebutra.com/pricing for paid support and hosting tiers."));
      }
    } else {
      throw new Error("License key not found in config.");
    }
  } catch (_error) {
    if (isJson) {
      process.stdout.write(`${JSON.stringify({ active: false }, null, 2)}\n`);
    } else if (!isQuiet) {
      p.log.warn(pc.yellow("No active license found locally."));
      p.log.message(
        pc.dim(
          "This is expected — Sailor scaffolds are Apache-2.0 and nothing in the CLI is " +
            "gated behind a license. `nebutra license activate <key>` only records a key for " +
            "support/billing purposes.",
        ),
      );
      p.outro("");
    }
    process.exit(ExitCode.NOT_FOUND);
  }
}

export function registerLicenseCommand(program: Command): void {
  const licenseCmd = program
    .command("license")
    .description(
      "Record a Nebutra support/billing license key locally (Sailor scaffolds are Apache-2.0 — nothing in the CLI is gated by this)",
    );

  licenseCmd
    .command("activate <key>")
    .description(
      "Validate and record a license key locally (support/billing record, not a feature unlock)",
    )
    .option("--quiet", "Suppress output")
    .action(async (key: string, options: Record<string, unknown>, command: Command) => {
      const globalOptions = command?.optsWithGlobals ? command.optsWithGlobals() : options;
      await activateLicenseCommand(key, { ...globalOptions, ...options });
    });

  licenseCmd
    .command("status")
    .description("Check the locally configured license status")
    .option("--quiet", "Suppress output")
    .action(async (options: Record<string, unknown>, command: Command) => {
      const globalOptions = command?.optsWithGlobals ? command.optsWithGlobals() : options;
      await statusLicenseCommand({ ...globalOptions, ...options });
    });
}
