import { stdin as processStdin } from "node:process";
import * as p from "@clack/prompts";
import type { Command } from "commander";
import pc from "picocolors";
import { resolveAccessToken } from "../utils/credentials-store";
import { ExitCode } from "../utils/exit-codes";
import { debug, output, status } from "../utils/output";

interface SecretsCommandOptions {
  dryRun?: boolean;
  yes?: boolean;
  format?: "json" | "plain" | "table";
  tenant?: string;
  unmask?: boolean;
  description?: string;
  value?: string;
  since?: string;
  limit?: number;
}

interface SecretMetadata {
  key: string;
  tenant: string;
  createdAt: string;
  updatedAt: string;
  description?: string;
  masked: boolean;
}

interface AuditEntry {
  timestamp: string;
  action: "read" | "write" | "rotate" | "delete";
  key: string;
  actor: string;
  success: boolean;
  message?: string;
}

interface VaultConnection {
  baseUrl: string;
  token: string;
}

const VAULT_SETUP_HINT =
  "For a hosted tenant vault, set NEBUTRA_API_URL and authenticate with `nebutra login`. For local project secrets, use `nebutra sync` or `.env.local`.";

/**
 * Read input from stdin (used for secret values)
 */
async function readStdinSecure(): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    processStdin.setEncoding("utf8");
    processStdin.on("readable", () => {
      let chunk: string | null;
      while ((chunk = processStdin.read()) !== null) {
        data += chunk;
      }
    });
    processStdin.on("end", () => {
      resolve(data.trim());
    });
    processStdin.on("error", reject);
  });
}

function emitDryRun(
  action: string,
  details: Record<string, unknown>,
  options: SecretsCommandOptions,
): never {
  const payload = {
    mode: "dry-run",
    action,
    ...(options.tenant ? { tenant: options.tenant } : {}),
    ...details,
  };
  if (options.format === "json") {
    output(payload, { format: "json" });
  } else {
    status(`[dry-run] Would execute secrets ${action}`, "info");
    for (const [k, v] of Object.entries(details)) {
      if (v !== undefined) {
        status(`  ${k}: ${String(v)}`, "info");
      }
    }
  }
  process.exit(ExitCode.DRY_RUN_OK);
}

async function requireVaultConnection(options: SecretsCommandOptions): Promise<VaultConnection> {
  const rawApiUrl = process.env.NEBUTRA_API_URL?.trim();
  if (!rawApiUrl) {
    const message = `Tenant vault API is not configured (NEBUTRA_API_URL is not set). ${VAULT_SETUP_HINT}`;
    if (options.format === "json") {
      output(
        {
          error: "Vault API not configured",
          message,
          exitCode: ExitCode.CONFIG_ERROR,
        },
        { format: "json" },
      );
    } else {
      status(message, "error");
    }
    process.exit(ExitCode.CONFIG_ERROR);
  }

  const resolved = await resolveAccessToken();
  if (!resolved || resolved.expired) {
    const reason = resolved?.expired ? "Access token has expired" : "Not logged in";
    const message = `${reason}. Run \`nebutra login\` to access the hosted tenant vault, or use \`nebutra sync\` / \`.env.local\` for local secrets.`;
    if (options.format === "json") {
      output(
        {
          error: reason,
          message,
          exitCode: ExitCode.PERMISSION_DENIED,
        },
        { format: "json" },
      );
    } else {
      status(message, "error");
    }
    process.exit(ExitCode.PERMISSION_DENIED);
  }

  return {
    baseUrl: rawApiUrl.replace(/\/+$/, ""),
    token: resolved.token,
  };
}

async function vaultRequest<T>(
  conn: VaultConnection,
  path: string,
  options: SecretsCommandOptions,
  init: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    authorization: `Bearer ${conn.token}`,
    "content-type": "application/json",
    ...(options.tenant ? { "x-tenant-id": options.tenant } : {}),
  };

  let res: Response;
  try {
    res = await fetch(`${conn.baseUrl}/api/v1/vault${path}`, {
      ...init,
      headers: {
        ...headers,
        ...(init.headers as Record<string, string> | undefined),
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    status(
      `Could not reach tenant vault at ${conn.baseUrl}: ${error instanceof Error ? error.message : String(error)}`,
      "error",
    );
    process.exit(ExitCode.ERROR);
  }

  if (res.status === 401 || res.status === 403) {
    status("Vault authentication rejected. Run `nebutra login` to refresh credentials.", "error");
    process.exit(ExitCode.PERMISSION_DENIED);
  }

  if (res.status === 404) {
    status(`Requested secret or vault endpoint not found (${path}).`, "error");
    process.exit(ExitCode.NOT_FOUND);
  }

  if (!res.ok) {
    status(`Vault API returned HTTP ${res.status}.`, "error");
    process.exit(ExitCode.ERROR);
  }

  return (await res.json()) as T;
}

/**
 * `nebutra secrets list` — List encrypted secrets (metadata only)
 */
async function handleList(options: SecretsCommandOptions): Promise<void> {
  if (options.dryRun) {
    emitDryRun("list", { endpoint: "/api/v1/vault/secrets" }, options);
  }

  const conn = await requireVaultConnection(options);
  if (options.format !== "json") {
    status("Fetching secret metadata...", "info");
  }

  const data = await vaultRequest<{ secrets: SecretMetadata[] }>(conn, "/secrets", options);
  const secrets = data.secrets ?? [];

  if (options.format === "json") {
    output(secrets, { format: "json" });
  } else if (secrets.length === 0) {
    status("No secrets stored in tenant vault.", "info");
  } else {
    for (const secret of secrets) {
      const desc = secret.description ? ` — ${secret.description}` : "";
      status(`${pc.cyan(secret.key)}${pc.gray(desc)}`, "info");
      status(`  Updated: ${secret.updatedAt}`, "info");
    }
  }
}

/**
 * `nebutra secrets set <key>` — Encrypt and store a secret
 */
async function handleSet(key: string, options: SecretsCommandOptions): Promise<void> {
  if (!key) {
    status("Secret key is required: nebutra secrets set <key>", "error");
    process.exit(ExitCode.INVALID_ARGS);
  }

  if (options.value !== undefined && options.value.trim().length === 0) {
    status("Secret value cannot be empty", "error");
    process.exit(ExitCode.INVALID_ARGS);
  }

  if (options.value && options.format !== "json") {
    status("WARNING: Using --value flag exposes secret in shell history. Prefer stdin.", "warn");
  }

  if (options.dryRun) {
    emitDryRun(
      "set",
      {
        key,
        ...(options.description ? { description: options.description } : {}),
        endpoint: `/api/v1/vault/secrets/${encodeURIComponent(key)}`,
      },
      options,
    );
  }

  const conn = await requireVaultConnection(options);

  let value: string;
  if (options.value) {
    value = options.value;
  } else {
    status("Enter secret value (will not echo). Press Ctrl+D when done:", "info");
    try {
      value = await readStdinSecure();
    } catch (_error) {
      status("Failed to read secret from stdin", "error");
      process.exit(ExitCode.ERROR);
    }
  }

  if (!value) {
    status("Secret value cannot be empty", "error");
    process.exit(ExitCode.INVALID_ARGS);
  }

  await vaultRequest<unknown>(conn, `/secrets/${encodeURIComponent(key)}`, options, {
    method: "PUT",
    body: JSON.stringify({
      value,
      ...(options.description ? { description: options.description } : {}),
    }),
  });

  if (options.format === "json") {
    output(
      {
        key,
        ...(options.tenant ? { tenant: options.tenant } : {}),
        stored: true,
      },
      { format: "json" },
    );
  } else {
    status(`Secret ${pc.cyan(key)} encrypted and stored in tenant vault`, "success");
  }
}

/**
 * `nebutra secrets get <key>` — Decrypt and output a secret
 */
async function handleGet(key: string, options: SecretsCommandOptions): Promise<void> {
  if (!key) {
    status("Secret key is required: nebutra secrets get <key>", "error");
    process.exit(ExitCode.INVALID_ARGS);
  }

  if (options.dryRun) {
    emitDryRun(
      "get",
      {
        key,
        unmask: Boolean(options.unmask),
        endpoint: `/api/v1/vault/secrets/${encodeURIComponent(key)}`,
      },
      options,
    );
  }

  const conn = await requireVaultConnection(options);
  const query = options.unmask ? "?unmask=true" : "";
  const data = await vaultRequest<{
    key: string;
    tenant?: string;
    value?: string;
    encrypted?: boolean;
  }>(conn, `/secrets/${encodeURIComponent(key)}${query}`, options);

  const displayValue = options.unmask ? (data.value ?? "") : "***masked***";
  if (!options.unmask && options.format !== "json") {
    status(`Secret value is ${pc.yellow("masked")}. Use --unmask to display.`, "warn");
  }

  const payload = {
    key: data.key ?? key,
    ...(data.tenant || options.tenant ? { tenant: data.tenant ?? options.tenant } : {}),
    value: displayValue,
    encrypted: data.encrypted ?? true,
  };

  if (options.format === "json") {
    output(payload, { format: "json" });
  } else {
    status(`${pc.cyan(payload.key)}: ${displayValue}`, "info");
  }
}

/**
 * `nebutra secrets rotate <key>` — Re-encrypt with new key material
 */
async function handleRotate(key: string, options: SecretsCommandOptions): Promise<void> {
  if (!key) {
    status("Secret key is required: nebutra secrets rotate <key>", "error");
    process.exit(ExitCode.INVALID_ARGS);
  }

  if (options.dryRun) {
    emitDryRun(
      "rotate",
      {
        key,
        endpoint: `/api/v1/vault/secrets/${encodeURIComponent(key)}/rotate`,
      },
      options,
    );
  }

  const isInteractive = process.stdin.isTTY === true && process.stdout.isTTY === true;

  if (!options.yes && !isInteractive) {
    status("Key rotation requires --yes confirmation", "error");
    process.exit(ExitCode.INVALID_ARGS);
  }

  const conn = await requireVaultConnection(options);

  if (!options.yes && isInteractive) {
    const confirmed = await p.confirm({
      message: `Rotate encryption key for ${pc.cyan(key)}? This will re-encrypt with new key material.`,
      initialValue: false,
    });

    if (p.isCancel(confirmed) || !confirmed) {
      status("Rotation cancelled", "warn");
      process.exit(ExitCode.CANCELLED);
    }
  }

  const result = await vaultRequest<{ key?: string; keyVersion?: string }>(
    conn,
    `/secrets/${encodeURIComponent(key)}/rotate`,
    options,
    { method: "POST" },
  );

  if (options.format === "json") {
    output(
      { key: result.key ?? key, rotated: true, keyVersion: result.keyVersion },
      { format: "json" },
    );
  } else {
    status(`Encryption key for ${pc.cyan(key)} rotated`, "success");
    if (result.keyVersion) {
      status(`New key version: ${pc.dim(result.keyVersion)}`, "info");
    }
  }
}

/**
 * `nebutra secrets audit` — Secret access audit log
 */
async function handleAudit(options: SecretsCommandOptions): Promise<void> {
  const limit = Number.isFinite(Number(options.limit)) ? Number(options.limit) : 50;

  if (options.dryRun) {
    emitDryRun(
      "audit",
      {
        limit,
        ...(options.since ? { since: options.since } : {}),
        endpoint: "/api/v1/vault/audit",
      },
      options,
    );
  }

  const conn = await requireVaultConnection(options);
  const params = new URLSearchParams({ limit: String(limit) });
  if (options.since) params.set("since", options.since);

  const data = await vaultRequest<{ entries: AuditEntry[] }>(
    conn,
    `/audit?${params.toString()}`,
    options,
  );
  const entries = data.entries ?? [];

  if (options.format === "json") {
    output(entries, { format: "json" });
  } else if (entries.length === 0) {
    status("No audit log entries found.", "info");
  } else {
    status("Secret Access Audit Log", "info");
    for (const entry of entries) {
      const icon = entry.success ? pc.green("✓") : pc.red("✖");
      status(
        `${icon} ${entry.timestamp} ${pc.cyan(entry.action)} ${entry.key}`,
        entry.success ? "success" : "error",
      );
      status(`  Actor: ${entry.actor}${entry.message ? ` — ${entry.message}` : ""}`, "info");
    }
  }
}

/**
 * `nebutra secrets verify` — Verify vault configuration
 */
async function handleVerify(options: SecretsCommandOptions): Promise<void> {
  if (options.dryRun) {
    emitDryRun("verify", { endpoint: "/api/v1/vault/health" }, options);
  }

  const rawApiUrl = process.env.NEBUTRA_API_URL?.trim();
  const resolved = await resolveAccessToken();
  const validToken = resolved && !resolved.expired ? resolved.token : null;

  if (!rawApiUrl || !validToken) {
    const checks = [
      {
        name: "NEBUTRA_API_URL",
        healthy: Boolean(rawApiUrl),
        message: rawApiUrl
          ? `Configured (${rawApiUrl})`
          : "Not set — set NEBUTRA_API_URL for hosted tenant vault or use `nebutra sync` / `.env.local` locally",
      },
      {
        name: "Auth Session",
        healthy: Boolean(validToken),
        message: validToken
          ? `Authenticated (${resolved?.source})`
          : "Not logged in — run `nebutra login` for hosted tenant vault",
      },
    ];

    if (options.format === "json") {
      output({ healthy: false, checks, hint: VAULT_SETUP_HINT }, { format: "json" });
    } else {
      status("Vault Configuration Check", "info");
      for (const check of checks) {
        const icon = check.healthy ? pc.green("✓") : pc.red("✖");
        status(`${icon} ${check.name}: ${check.message}`, check.healthy ? "success" : "error");
      }
      status(VAULT_SETUP_HINT, "info");
    }

    process.exit(!rawApiUrl ? ExitCode.CONFIG_ERROR : ExitCode.PERMISSION_DENIED);
  }

  const conn: VaultConnection = {
    baseUrl: rawApiUrl.replace(/\/+$/, ""),
    token: validToken,
  };
  const health = await vaultRequest<{
    healthy: boolean;
    checks?: Array<{ name: string; healthy: boolean; message: string }>;
  }>(conn, "/health", options);

  if (options.format === "json") {
    output(health, { format: "json" });
  } else {
    status("Vault Configuration Check", "info");
    for (const check of health.checks ?? []) {
      const icon = check.healthy ? pc.green("✓") : pc.red("✖");
      status(`${icon} ${check.name}: ${check.message}`, check.healthy ? "success" : "error");
    }
    status(
      `Overall: ${health.healthy ? pc.green("HEALTHY") : pc.red("UNHEALTHY")}`,
      health.healthy ? "success" : "error",
    );
  }

  if (!health.healthy) {
    process.exit(ExitCode.CONFIG_ERROR);
  }
}

/**
 * Register the `secrets` command group
 * Usage: nebutra secrets <subcommand> [args]
 */
export function registerSecretsCommand(program: Command): void {
  const secretsCommand = program
    .command("secrets <verb> [args...]")
    .description("Manage encrypted secrets via @nebutra/vault (AWS KMS + HKDF envelope encryption)")
    .option("--dry-run", "Show what would be run without executing")
    .option("--yes", "Skip confirmations")
    .option("--format <type>", "Output format: json, plain, table", "plain")
    .option("--tenant <id>", "Tenant ID for multi-tenant access")
    .option("--unmask", "Unmask secret values (required to view)")
    .option("--description <text>", "Description for secret")
    .option("--value <text>", "Secret value (prefer stdin for security)")
    .option("--since <date>", "Audit log start date (ISO 8601)")
    .option("--limit <n>", "Maximum audit log entries (default: 50)")
    .action(
      async (verb: string, args: string[], options: SecretsCommandOptions, command: Command) => {
        // `--format` is also a global root-program option, so a user-supplied
        // value binds there, not to this subcommand's local option — read it
        // via `command.optsWithGlobals()`, not `options.optsWithGlobals?.()`
        // (which is always undefined; `options` is a plain object).
        const globalOptions = command.optsWithGlobals?.() as SecretsCommandOptions | undefined;
        const mergedOptions: SecretsCommandOptions = {
          dryRun: options.dryRun || globalOptions?.dryRun,
          yes: options.yes || globalOptions?.yes,
          format: (globalOptions?.format || options.format) as "json" | "plain" | "table",
          tenant: options.tenant || globalOptions?.tenant,
          unmask: options.unmask || false,
          description: options.description,
          value: options.value,
          since: options.since,
          limit: options.limit !== undefined ? Number(options.limit) : 50,
        };

        try {
          switch (verb) {
            case "list":
              await handleList(mergedOptions);
              break;

            case "set":
              if (args.length === 0) {
                status("set requires a secret key: nebutra secrets set <key>", "error");
                process.exit(ExitCode.INVALID_ARGS);
              }
              await handleSet(args[0], mergedOptions);
              break;

            case "get":
              if (args.length === 0) {
                status("get requires a secret key: nebutra secrets get <key>", "error");
                process.exit(ExitCode.INVALID_ARGS);
              }
              await handleGet(args[0], mergedOptions);
              break;

            case "rotate":
              if (args.length === 0) {
                status("rotate requires a secret key: nebutra secrets rotate <key>", "error");
                process.exit(ExitCode.INVALID_ARGS);
              }
              await handleRotate(args[0], mergedOptions);
              break;

            case "audit":
              await handleAudit(mergedOptions);
              break;

            case "verify":
              await handleVerify(mergedOptions);
              break;

            default:
              status(
                `Unknown secrets subcommand: ${verb}. Valid commands: list, set, get, rotate, audit, verify`,
                "error",
              );
              process.exit(ExitCode.ERROR);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          status(`Secrets command failed: ${message}`, "error");
          debug("Full error", { error });
          process.exit(ExitCode.ERROR);
        }
      },
    );

  // Add help text
  secretsCommand.addHelpText(
    "after",
    `
Examples:
  nebutra secrets list                           List all secrets (metadata only)
  nebutra secrets list --tenant org_456          List secrets for specific tenant
  nebutra secrets set openai_key                 Set secret via stdin (recommended)
  nebutra secrets set openai_key --value abc123  Set secret via flag (less secure)
  nebutra secrets get openai_key --unmask        Get secret unmasked value
  nebutra secrets get openai_key                 Get secret (masked by default)
  nebutra secrets rotate openai_key --yes        Rotate encryption key
  nebutra secrets audit                          Show access audit log
  nebutra secrets audit --limit 20               Show last 20 audit entries
  nebutra secrets verify                         Verify vault configuration (KMS, backend)

Secret Storage:
  Uses @nebutra/vault with envelope encryption
  - Master key: AWS KMS or local HKDF
  - Encryption: AES-256-GCM
  - Storage: PostgreSQL (encrypted at rest)

Flags:
  --dry-run                   Show what would be run without executing
  --yes                       Skip confirmations (for rotate, etc)
  --format <type>             Output format: json, plain, table (default: plain)
  --tenant <id>               Tenant ID (for multi-tenant setups)
  --unmask                    Show actual secret value (set requires confirmation)
  --description <text>        Add description to secret
  --value <text>              Secret value (INSECURE — prefer stdin via pipe)
  --since <date>              Audit log start date (ISO 8601)
  --limit <n>                 Audit log entry limit (default: 50)

Security Notes:
  - Use stdin (pipe) for secrets: echo "secret" | nebutra secrets set key
  - Never use --value in production (visible in shell history)
  - Always use --unmask when viewing secrets in scripts
  - Audit log tracks all access and modifications
    `,
  );
}
