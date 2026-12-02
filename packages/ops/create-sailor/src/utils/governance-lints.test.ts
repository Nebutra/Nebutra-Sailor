import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  applyGovernanceLints,
  BRAND_LITERALS_BASELINE_ALLOWLIST,
  BRAND_LITERALS_DEFAULTS,
  filterBrandLiteralBaseline,
  MICROCOPY_DEFAULTS,
  RAW_INPUTS_DEFAULTS,
  REPOSITORY_SEAM_DEFAULTS,
} from "./governance-lints";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../../../..");

// Wiring tests for applyGovernanceLints — proves the scaffold step:
//   (a) always wires no-raw-inputs into the output's lint chain,
//   (b) always wires repository-seam (every scaffold has Postgres + Prisma),
//   (b2) always wires microcopy lint,
//   (c) writes governance.config.json with only the enabled sections (seeded
//       shrink-only ratchet baselines for the current scaffold),
//   (c2) microcopyRules section present with empty bannedPatterns + allowlist,
//   (d) strips inherited monorepo path-hardcoded lint commands while preserving
//       the biome head,
//   (e) filters @brand-exempt and comment-only files out of brandLiterals.allowlist,
//   (f) has zero stale or deleted baseline entries against the live monorepo.

function writePkg(dir: string, lint: string) {
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ name: "scaffold", scripts: { lint } }, null, 2) + "\n",
  );
}

function writeFile(dir: string, relPath: string, contents: string) {
  const fullPath = path.join(dir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, contents);
}

function readPkgLint(dir: string): string {
  return JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).scripts.lint;
}

function readGovernance(dir: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(dir, "governance.config.json"), "utf8"));
}

describe("applyGovernanceLints (scaffold wiring)", () => {
  let dir: string | undefined;

  afterEach(() => {
    if (dir) {
      fs.rmSync(dir, { force: true, recursive: true });
      dir = undefined;
    }
  });

  it("(a)+(b) wires raw-inputs, repository-seam, brand-literals, and microcopy ", async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "gov-wire-db-"));
    writePkg(dir, "biome check .");

    const result = await applyGovernanceLints(dir);

    expect(result.lints).toEqual([
      "node scripts/governance/lint-no-raw-inputs.mjs",
      "node scripts/governance/lint-repository-seam.mjs",
      "node scripts/governance/lint-brand-literals.mjs",
      "node scripts/governance/lint-microcopy.mjs",
    ]);
    const lint = readPkgLint(dir);
    expect(lint).toBe(
      "biome check . && node scripts/governance/lint-no-raw-inputs.mjs && node scripts/governance/lint-repository-seam.mjs && node scripts/governance/lint-brand-literals.mjs && node scripts/governance/lint-microcopy.mjs",
    );
  });

  it("(c)+(c2) writes governance.config.json with enabled sections + seeded ratchet baselines", async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "gov-wire-cfg-"));
    writePkg(dir, "biome check .");
    writeFile(
      dir,
      "apps/web/src/app/api/admin/access-invites/route.ts",
      `export const title = "Nebutra";\n`,
    );
    writeFile(
      dir,
      "apps/web/src/components/api-keys/create-api-key-dialog.tsx",
      `export const title = "Product API";\n`,
    );

    await applyGovernanceLints(dir);
    const cfg = readGovernance(dir) as {
      rawInputs?: { whitelist?: unknown };
      repositorySeam?: { allowlist?: unknown[] };
      brandLiterals?: { allowlist?: unknown[]; governedPaths?: string[] };
      microcopyRules?: { bannedPatterns?: unknown[]; allowlist?: unknown[]; scanRoots?: string[] };
    };

    expect(cfg.rawInputs).toBeDefined();
    expect(cfg.repositorySeam).toBeDefined();
    expect(cfg.brandLiterals).toBeDefined();

    // The scaffold ships working core-domain code that bypasses the seam, so the
    // shrink-only ratchet baseline is the seeded set of those shipped files (NOT
    // empty — an empty baseline would make a clean scaffold fail its own lint).
    const seamAllowlist = cfg.repositorySeam?.allowlist as string[];
    expect(Array.isArray(seamAllowlist)).toBe(true);
    expect(seamAllowlist.length).toBeGreaterThan(0);
    // No monorepo-absolute paths leak in — entries are project-root-relative.
    for (const entry of seamAllowlist) {
      expect(entry).not.toMatch(/^\/|Nebutra-Sailor|node_modules/);
    }
    // Representative shipped core-domain bypasses are present.
    expect(seamAllowlist).toContain("backends/gateway/src/routes/billing/index.ts");
    expect(seamAllowlist).toContain("packages/commerce/license/src/issue-license.ts");

    // Brand-literals ships a shrink-only baseline for current scaffold literals.
    const brandAllowlist = cfg.brandLiterals?.allowlist as string[];
    expect(Array.isArray(brandAllowlist)).toBe(true);
    expect(brandAllowlist.length).toBeGreaterThan(0);
    expect(brandAllowlist).toContain("apps/web/src/app/api/admin/access-invites/route.ts");
    expect(brandAllowlist).not.toContain(
      "apps/web/src/components/api-keys/create-api-key-dialog.tsx",
    );
    for (const entry of brandAllowlist) {
      expect(entry).not.toMatch(/^\/|Nebutra-Sailor|node_modules/);
    }
    // Governed paths are present.
    expect(cfg.brandLiterals?.governedPaths).toContain("apps");

    // (c2) microcopyRules is always present with empty debt baseline.
    expect(cfg.microcopyRules).toBeDefined();
    const microBannedPatterns = cfg.microcopyRules?.bannedPatterns as unknown[];
    expect(Array.isArray(microBannedPatterns)).toBe(true);
    expect(microBannedPatterns).toHaveLength(0);
    const microAllowlist = cfg.microcopyRules?.allowlist as string[];
    expect(Array.isArray(microAllowlist)).toBe(true);
    expect(microAllowlist).toHaveLength(0);
    // Default scan root matches the authenticated product surface.
    expect(cfg.microcopyRules?.scanRoots).toContain("apps/web/src");
  });

  it("(c) always writes repositorySeam, brandLiterals and microcopyRules", async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "gov-wire-cfg-nodb-"));
    writePkg(dir, "biome check .");
    writeFile(dir, "packages/integrations/email/src/index.ts", `export const brand = "Nebutra";\n`);

    await applyGovernanceLints(dir);
    const cfg = readGovernance(dir) as {
      rawInputs?: unknown;
      repositorySeam?: unknown;
      brandLiterals?: { allowlist?: unknown[] };
      microcopyRules?: { bannedPatterns?: unknown[]; allowlist?: unknown[] };
    };

    expect(cfg.rawInputs).toBeDefined();
    expect(cfg.repositorySeam).toBeDefined();
    // Brand-literals is always present.
    expect(cfg.brandLiterals).toBeDefined();
    expect((cfg.brandLiterals?.allowlist as string[]).length).toBeGreaterThan(0);
    expect(cfg.brandLiterals?.allowlist).toContain("packages/integrations/email/src/index.ts");
    // microcopyRules is always present — feature-independent.
    expect(cfg.microcopyRules).toBeDefined();
    expect((cfg.microcopyRules?.bannedPatterns as unknown[]).length).toBe(0);
    expect((cfg.microcopyRules?.allowlist as string[]).length).toBe(0);
  });

  it("(d) strips inherited monorepo path-hardcoded lint commands, preserves biome head", async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "gov-wire-strip-"));
    // Simulate the cloned monorepo root lint chain (also includes lint-microcopy).
    writePkg(
      dir,
      "biome check . && node scripts/lint-no-raw-inputs.mjs && node scripts/lint-no-dark-overrides.mjs && node scripts/lint-repository-seam.mjs && node scripts/lint-microcopy.mjs",
    );

    await applyGovernanceLints(dir);

    expect(readPkgLint(dir)).toBe(
      "biome check . && node scripts/governance/lint-no-raw-inputs.mjs && node scripts/governance/lint-repository-seam.mjs && node scripts/governance/lint-brand-literals.mjs && node scripts/governance/lint-microcopy.mjs",
    );
  });

  it("(d2) falls back to `biome check .` head when the lint script is missing", async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "gov-wire-nolint-"));
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({ name: "scaffold", scripts: {} }, null, 2) + "\n",
    );

    await applyGovernanceLints(dir);

    expect(readPkgLint(dir)).toBe(
      "biome check . && node scripts/governance/lint-no-raw-inputs.mjs && node scripts/governance/lint-repository-seam.mjs && node scripts/governance/lint-brand-literals.mjs && node scripts/governance/lint-microcopy.mjs",
    );
  });

  it("(e) filterBrandLiteralBaseline skips @brand-exempt and comment-only files", () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "gov-wire-filter-"));
    const sampleDomain = ["nebutra", "com"].join(".");
    // 1. Exempt via // @brand-exempt
    writeFile(
      dir,
      "apps/idp/src/lib/oidc.ts",
      `// @brand-exempt: protocol issuer\nexport const issuer = "https://${sampleDomain}";\n`,
    );
    // 2. Mentions Nebutra / domain only inside comments
    writeFile(
      dir,
      "apps/mail-preview/src/app/layout.tsx",
      `/**\n * Preview shell for Nebutra transactional emails (https://${sampleDomain}).\n */\n// Single-line Nebutra note\nexport const title = "Mail Preview";\n`,
    );
    // 3. Real code-line brand literal
    writeFile(
      dir,
      "packages/integrations/email/src/index.ts",
      `export const sender = "Nebutra <noreply@${sampleDomain}>";\n`,
    );

    const filtered = filterBrandLiteralBaseline(dir);
    expect(filtered).not.toContain("apps/idp/src/lib/oidc.ts");
    expect(filtered).not.toContain("apps/mail-preview/src/app/layout.tsx");
    expect(filtered).toContain("packages/integrations/email/src/index.ts");
  });

  it("(f) live monorepo parity — zero deleted or stale entries across baselines", () => {
    const rootGov = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "governance.config.json"), "utf8"),
    ) as {
      brandLiterals: { allowlist: string[] };
      microcopyRules: { excludePaths: string[] };
    };

    // No stale design-docs references in defaults
    expect(RAW_INPUTS_DEFAULTS.whitelist).not.toContain("/design-docs/src/components/previews/");
    expect(MICROCOPY_DEFAULTS.excludePaths).toEqual(rootGov.microcopyRules.excludePaths);
    expect(BRAND_LITERALS_DEFAULTS.governedPaths).toContain("backends/gateway");

    // Brand-literals baseline matches root governance.config.json and has 0 stale entries
    expect([...BRAND_LITERALS_BASELINE_ALLOWLIST]).toEqual(rootGov.brandLiterals.allowlist);
    for (const relPath of BRAND_LITERALS_BASELINE_ALLOWLIST) {
      expect(fs.existsSync(path.join(REPO_ROOT, relPath)), `${relPath} must exist`).toBe(true);
    }
    expect(filterBrandLiteralBaseline(REPO_ROOT)).toEqual([...BRAND_LITERALS_BASELINE_ALLOWLIST]);

    // Repository-seam baseline has 0 deleted or migrated entries
    expect(REPOSITORY_SEAM_DEFAULTS.allowlist).not.toContain(
      "backends/gateway/src/routes/webhooks/clerk.ts",
    );
    expect(REPOSITORY_SEAM_DEFAULTS.allowlist).not.toContain(
      "packages/commerce/billing/src/credits/service.ts",
    );
    expect(REPOSITORY_SEAM_DEFAULTS.allowlist).not.toContain(
      "packages/commerce/billing/src/usage/ledger.ts",
    );
    for (const relPath of REPOSITORY_SEAM_DEFAULTS.allowlist) {
      expect(fs.existsSync(path.join(REPO_ROOT, relPath)), `${relPath} must exist`).toBe(true);
    }
  });
});
