import fs from "node:fs";
import path from "node:path";

// applyGovernanceLints — wires the generalized, config-driven governance lints
// (shipped into the output under scripts/governance/ via cloneTemplate) into the
// scaffolded project's `pnpm lint` pipeline, feature-gated per lint.
//
// Two concerns, both feature-aware:
//   1. Write governance.config.json with scaffold-layout defaults — only the
//      sections for the lints that are actually enabled. Some lints ship with
//      shrink-only allowlists that mirror the current scaffold baseline.
//   2. Patch the cloned root package.json "lint" script to chain
//      `node scripts/governance/lint-*.mjs` for each enabled lint, preserving
//      the existing head of the chain (e.g. `biome check .`).
//
// Gating:
//   • no-raw-inputs   — gateFeature "always". The scaffold always ships the UI
//                       layer + apps/, so the rule always applies.
//   • repository-seam — gateFeature "database". A core-domain data-layer ratchet;
//                       meaningless when database=none.
//
// Design-system-specific lints (dark-overrides, spacing-opacity,
// arbitrary-breakpoints, phosphor-zone) are intentionally NOT shipped — they
// encode internal token-authoring invariants, not rules a downstream SaaS needs.

const RAW_INPUTS_CMD = "node scripts/governance/lint-no-raw-inputs.mjs";
const REPOSITORY_SEAM_CMD = "node scripts/governance/lint-repository-seam.mjs";
const BRAND_LITERALS_CMD = "node scripts/governance/lint-brand-literals.mjs";
const MICROCOPY_CMD = "node scripts/governance/lint-microcopy.mjs";

// All command fragments this util manages. Any inherited reference to one of
// these (or to the monorepo's own path-hardcoded scripts/lint-*.mjs, which are
// design-system-specific and not shipped to scaffolds) is rebuilt from scratch
// so the output's lint chain contains exactly the enabled, generalized lints.
// Regex also matches lint-microcopy so inherited monorepo references are pruned.
const MONOREPO_LINT_CMD_RE = /\bnode\s+scripts\/(governance\/)?lint-[\w-]+\.mjs/g;

// The monorepo's per-lint helper scripts reference scripts/lint-*.mjs at the
// repo root (NOT under governance/). Those .mjs files are removed from the
// scaffold by .templateignore, so any cloned package.json script that points at
// them is dangling and must be pruned — otherwise the scaffold ships broken
// `lint:no-dark-drift`, `lint:phosphor-zone`, … scripts.
const MONOREPO_ROOT_LINT_CMD_RE = /\bnode\s+scripts\/lint-[\w-]+\.mjs/;

// Scaffold-layout defaults for governance.config.json. These mirror the
// built-in DEFAULTS in scripts/governance/_config.mjs so the emitted file is an
// explicit, editable starting point — but contain NO monorepo-absolute paths.
export const RAW_INPUTS_DEFAULTS = {
  scanRoots: ["apps"],
  primitivesImport: "@nebutra/ui/primitives",
  // The scaffold ships docs-shell preview/demo components (e.g. the Fumadocs
  // skeleton under apps/sailor-docs/src/components/previews/) and Storybook
  // stories that intentionally render raw native form controls to demonstrate
  // browser behavior. These are documentation demos, not product UI, so they
  // are exempt — matching scripts/governance/_config.mjs.
  whitelist: [
    "/storybook/src/stories/",
    "/sailor-docs/src/components/previews/",
    "\\.test\\.tsx?$",
    "/__tests__/",
  ],
};

export const REPOSITORY_SEAM_DEFAULTS = {
  coreDomains: [
    "^packages/.*/(billing|license|metering|auth|audit|permissions|identity|tenant)/",
    "^backends/gateway/src/routes/(billing|ai|admin|legal|integrations|webhooks)/",
    "^apps/web/src/app/api/",
  ],
  seamPaths: ["^packages/platform/repositories/", "^packages/platform/db/"],
  dbAccessors: ["getTenantDb", "getSystemDb"],
  // SHRINK-ONLY ratchet baseline. The scaffold ships working core-domain code
  // (billing/license/audit/admin/webhook routes, team-invitation flows) that
  // currently accesses the DB client directly via the configured dbAccessors
  // rather than through a platform repository. These pre-existing bypasses are
  // the scaffold's starting baseline — the ratchet's job is to prevent NEW ones
  // and to flag any of these once they migrate. Mirrors the monorepo's own
  // repositorySeam baseline, filtered to the files that actually ship and still
  // bypass the seam.
  allowlist: [
    "apps/web/src/app/api/cofounder/room/[profileId]/form-team/route.ts",
    "apps/web/src/app/api/invitations/[invitationId]/accept/route.ts",
    "apps/web/src/app/api/onboarding/invite-members/route.ts",
    "apps/web/src/app/api/provider-keys/route.ts",
    "apps/web/src/app/api/startup-os/projects/[projectId]/runs/[runId]/execute/route.ts",
    "backends/gateway/src/routes/admin/index.ts",
    "backends/gateway/src/routes/ai/api-keys.ts",
    "backends/gateway/src/routes/ai/usage.ts",
    "backends/gateway/src/routes/billing/index.ts",
    "backends/gateway/src/routes/integrations/index.ts",
    "backends/gateway/src/routes/legal/consent.ts",
    "backends/gateway/src/routes/webhooks/stripe.ts",
    "packages/commerce/license/src/issue-license.ts",
    "packages/commerce/license/src/validate-license.ts",
    "packages/iam/audit/src/index.ts",
    "packages/iam/auth/src/plugins/passkey-plugin.ts",
  ] as string[],
};

// Microcopy ratchet defaults. Always-on — scaffolded projects enforce the
// seven-prohibition rule from day one. The bannedPatterns array is intentionally
// EMPTY: a fresh scaffold has no Nebutra-specific Chinese copy rules baked in.
// Project operators add their own patterns to governance.config.json. The
// allowlist is also empty — no pre-existing microcopy debt on a clean scaffold.
export const MICROCOPY_DEFAULTS = {
  scanRoots: ["apps/web/src"],
  excludePaths: [
    "/api/",
    "\\.test\\.tsx?$",
    "/__tests__/",
    "/storybook/src/stories/",
    "/sailor-docs/",
  ],
  // Project-specific banned copy patterns go here (array of { pattern, label }).
  // See scripts/governance/lint-microcopy.mjs for the mechanically-lintable
  // subset (禁七/禁四/禁一 partial + emoji/exclamation). Human-review patterns
  // (禁二/禁三/禁五/禁六 + §6.5 IP red lines) must NOT be added as mechanical rules.
  bannedPatterns: [] as { pattern: string; label: string }[],
  // SHRINK-ONLY ratchet. Fresh scaffolds start with ZERO microcopy debt.
  allowlist: [] as string[],
};

// Brand-literal ratchet defaults. Always-on — scaffolded projects enforce
// single-source brand identity from day one. The allowlist mirrors the current
// shipped scaffold baseline and is shrink-only: existing raw literals migrate
// on-touch, while new files fail immediately. Operators who add brand identity
// to their apps must import from the brand package rather than hardcoding
// strings.
export const BRAND_LITERALS_DEFAULTS = {
  governedPaths: [
    "apps",
    "packages/commerce",
    "packages/integrations",
    "packages/platform",
    "packages/ops",
    "packages/iam",
    "backends/gateway",
  ],
  allowExpressions: [
    "Nebutra",
    "云毓智能",
    "云毓",
    "nebutra\\.(com|ai|io|dev|app|net|org|co|cn|xyz)\\b",
    "#0033FE",
    "#0BF1C3",
  ],
  knownExemptPatterns: [
    "\\.stories\\.tsx?$",
    "/__tests__/",
    "\\.test\\.tsx?$",
    "/previews/",
    "^packages/design/brand/",
    "^packages/design/tokens/",
    "^packages/design/design-tokens/",
  ],
  allowlist: [] as string[],
};

// Candidate shrink-only baseline synced with root governance.config.json
// brandLiterals.allowlist. The final generated allowlist is filtered against
// the actual scaffold output via filterBrandLiteralBaseline() (matching
// scripts/governance/lint-brand-literals.mjs) so stripped, migrated,
// comment-only, or @brand-exempt files are never written as stale debt.
export const BRAND_LITERALS_BASELINE_ALLOWLIST = [
  "apps/admin/src/lib/auth.ts",
  "apps/forge/src/app/api/docs/route.ts",
  "apps/forge/src/components/base64-runner.tsx",
  "apps/forge/src/components/catalog-runners.tsx",
  "apps/forge/src/components/codec-mode-runner.tsx",
  "apps/forge/src/components/json-format-runner.tsx",
  "apps/forge/src/components/md-to-pdf-runner.tsx",
  "apps/forge/src/components/p0-runners.tsx",
  "apps/forge/src/components/site-footer.tsx",
  "apps/forge/src/components/tool-workspace.tsx",
  "apps/forge/src/components/word-count-runner.tsx",
  "apps/idp/src/lib/oidc.ts",
  "apps/landing/src/app/[lang]/(marketing)/about/innovation/page.tsx",
  "apps/landing/src/app/[lang]/(marketing)/careers/page.tsx",
  "apps/landing/src/app/[lang]/(marketing)/changelog/[version]/page.tsx",
  "apps/landing/src/app/[lang]/(marketing)/features/[name]/page.tsx",
  "apps/landing/src/app/[lang]/(marketing)/get-license/LicenseWizard.tsx",
  "apps/landing/src/app/[lang]/(marketing)/ideas/page.tsx",
  "apps/landing/src/app/api/og/route.ts",
  "apps/landing/src/components/landing/features/glyphs/status-glyph.tsx",
  "apps/landing/src/components/landing/features/glyphs/tts-glyph.tsx",
  "apps/landing/src/lib/constants/playbook-data.ts",
  "apps/landing/src/lib/constants/resources-data.ts",
  "apps/landing/src/lib/constants/solutions-data.ts",
  "apps/landing/src/lib/seo/route-registry.ts",
  "apps/landing/src/nebutra/studio/studio-workbench.tsx",
  "apps/mail-preview/src/app/layout.tsx",
  "apps/sailor-docs/src/app/[lang]/[[...slug]]/page.tsx",
  "apps/sailor-docs/src/app/[lang]/layout.tsx",
  "apps/sailor-docs/src/app/og/docs/[...slug]/route.tsx",
  "apps/web/src/app/api/admin/access-invites/route.ts",
  "apps/web/src/app/api/blog/comments/route.ts",
  "apps/web/src/app/api/blog/reactions/route.ts",
  "apps/web/src/app/api/organizations/[orgId]/members/route.ts",
  "apps/web/src/components/api-keys/create-api-key-dialog.tsx",
  "apps/web/src/components/auth/desktop-auth-complete-handoff.tsx",
  "apps/web/src/components/settings/security/security-capabilities.ts",
  "backends/gateway/src/agents/default-agents.ts",
  "backends/gateway/src/app.ts",
  "backends/gateway/src/routes/ai/gateway.ts",
  "packages/commerce/contracts/src/identity.ts",
  "packages/commerce/legal/src/components/CookieBanner.tsx",
  "packages/commerce/marketing/src/config/index.ts",
  "packages/iam/auth/src/providers/better-auth.ts",
  "packages/iam/auth/src/providers/better-auth/feishu-oauth.ts",
  "packages/iam/auth/src/providers/better-auth/trusted-origins.ts",
  "packages/iam/auth/src/utils/auth-center.ts",
  "packages/iam/identity/src/adapters/nebutra.ts",
  "packages/iam/identity/src/index.ts",
  "packages/iam/identity/src/registry.ts",
  "packages/iam/oauth/src/index.ts",
  "packages/iam/oauth/src/provider.ts",
  "packages/integrations/email/src/index.ts",
  "packages/integrations/notifications/src/catalog.ts",
  "packages/integrations/notifications/src/runtime.ts",
  "packages/integrations/storage/src/r2.ts",
  "packages/ops/cli/src/commands/ai.ts",
  "packages/ops/cli/src/commands/brand.ts",
  "packages/ops/cli/src/commands/completions.ts",
  "packages/ops/cli/src/commands/generate.ts",
  "packages/ops/cli/src/commands/init.ts",
  "packages/ops/cli/src/commands/license.ts",
  "packages/ops/cli/src/commands/link.ts",
  "packages/ops/cli/src/commands/logout.ts",
  "packages/ops/cli/src/commands/mcp-server.ts",
  "packages/ops/cli/src/commands/metadata.ts",
  "packages/ops/cli/src/commands/theme.ts",
  "packages/ops/cli/src/commands/ui.ts",
  "packages/ops/cli/src/index.ts",
  "packages/ops/cli/src/utils/analytics-emit.ts",
  "packages/ops/cli/src/utils/nebutra-versions.ts",
  "packages/ops/create-sailor/src/steps/cli-setup.ts",
  "packages/ops/create-sailor/src/steps/scaffold.ts",
  "packages/ops/create-sailor/src/ui/banner.ts",
  "packages/ops/create-sailor/src/utils/config.ts",
  "packages/ops/create-sailor/src/utils/first-run.ts",
  "packages/ops/create-sailor/src/utils/git.ts",
  "packages/ops/create-sailor/src/utils/governance-lints.ts",
  "packages/ops/create-sailor/src/utils/license-emit.ts",
  "packages/ops/create-sailor/src/utils/nebutra-versions.ts",
  "packages/ops/create-sailor/src/utils/welcome.ts",
  "packages/ops/preset/src/config-loader.ts",
  "packages/ops/preset/src/config.ts",
  "packages/ops/preset/src/index.ts",
  "packages/ops/preset/src/nebutra-package-versions.ts",
  "packages/platform/router-supply/src/resolve.ts",
] as const;

export interface GovernanceLintsResult {
  /** Lint command fragments appended to the package.json "lint" script. */
  lints: string[];
  /** Whether governance.config.json was written. */
  configWritten: boolean;
}

/**
 * Rebuild a package.json "lint" script's chain.
 *
 * Strips any inherited `node scripts/(governance/)?lint-*.mjs` references — the
 * cloned template carries the monorepo's own path-hardcoded, design-system-
 * specific lint commands, which do not belong in a scaffold — then re-appends
 * exactly the enabled generalized governance commands. The non-lint head of the
 * chain (e.g. `biome check .`) is preserved.
 */
function rebuildLintScript(existing: string | undefined, lints: string[]): string {
  const stripped = (existing ?? "")
    .replace(MONOREPO_LINT_CMD_RE, "")
    // collapse the now-dangling ` && ` joiners left by the removals.
    .split("&&")
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join(" && ");

  const head = stripped.length > 0 ? stripped : "biome check .";
  return [head, ...lints].join(" && ");
}

/**
 * Filter candidate baseline entries using the exact same rules as
 * `scripts/governance/lint-brand-literals.mjs`:
 *   - Honor `knownExemptPatterns`
 *   - Honor top-level `@brand-exempt` file-header escape hatch
 *   - Ignore comment lines (`//`, `*`, `/*`) before matching literal patterns
 */
export function filterBrandLiteralBaseline(targetDir: string): string[] {
  const literalRe = new RegExp(BRAND_LITERALS_DEFAULTS.allowExpressions.join("|"));
  const commentRe = /^\s*(\/\/|\*|\/\*)/;
  const exemptRes = BRAND_LITERALS_DEFAULTS.knownExemptPatterns.map((p) => new RegExp(p));
  return BRAND_LITERALS_BASELINE_ALLOWLIST.filter((relPath) => {
    if (exemptRes.some((re) => re.test(relPath))) return false;
    try {
      const src = fs.readFileSync(path.join(targetDir, relPath), "utf8");
      if (/\/\/\s*@brand-exempt/.test(src)) return false;
      return src.split("\n").some((line) => !commentRe.test(line) && literalRe.test(line));
    } catch {
      return false;
    }
  });
}

export async function applyGovernanceLints(targetDir: string): Promise<GovernanceLintsResult> {
  // -- 1. lints — every scaffold ships Postgres + Prisma, so the repository
  // seam is always governed alongside inputs, brand literals and microcopy --
  const lints: string[] = [RAW_INPUTS_CMD, REPOSITORY_SEAM_CMD, BRAND_LITERALS_CMD, MICROCOPY_CMD];

  // -- 2. write governance.config.json with only enabled sections --
  const brandLiterals = {
    ...BRAND_LITERALS_DEFAULTS,
    allowlist: filterBrandLiteralBaseline(targetDir),
  };
  const governanceConfig: Record<string, unknown> = {
    rawInputs: RAW_INPUTS_DEFAULTS,
    brandLiterals,
    microcopyRules: MICROCOPY_DEFAULTS,
    repositorySeam: REPOSITORY_SEAM_DEFAULTS,
  };

  const configPath = path.join(targetDir, "governance.config.json");
  fs.writeFileSync(configPath, JSON.stringify(governanceConfig, null, 2) + "\n");

  // -- 3. patch the cloned root package.json "lint" script --
  const pkgPath = path.join(targetDir, "package.json");
  // Read-then-act (no existsSync check) avoids a check-then-use file race.
  let pkgRaw: string | undefined;
  try {
    pkgRaw = fs.readFileSync(pkgPath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if (pkgRaw !== undefined) {
    const pkg = JSON.parse(pkgRaw);
    pkg.scripts = pkg.scripts ?? {};

    // Drop dangling per-lint helper scripts inherited from the monorepo
    // (lint:no-dark-drift, lint:phosphor-zone, …). They invoke the repo-root
    // scripts/lint-*.mjs files, which .templateignore removes from the scaffold,
    // so they would error on run. The main `lint` key is rebuilt below.
    for (const [key, value] of Object.entries(pkg.scripts)) {
      if (key === "lint") continue;
      if (typeof value === "string" && MONOREPO_ROOT_LINT_CMD_RE.test(value)) {
        delete pkg.scripts[key];
      }
    }

    pkg.scripts.lint = rebuildLintScript(pkg.scripts.lint, lints);
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
  }

  return { lints, configWritten: true };
}
