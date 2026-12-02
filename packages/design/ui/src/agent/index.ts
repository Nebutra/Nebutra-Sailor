import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { CATALOG, CATALOG_CATEGORIES, type CatalogEntry } from "../catalog/manifest";

export type AgentDocsStatus = "stable" | "beta" | "deprecated" | "experimental";
export type AgentDocsMaturity = "experimental" | "beta" | "stable" | "canonical";
export type AgentDocsLayer =
  | "foundation"
  | "primitive"
  | "composition"
  | "pattern"
  | "registry"
  | "api"
  | "guide";
export type AgentDocsSubstrate = "native" | "custom" | "mixed";

export interface AgentComponentSummary {
  name: string;
  title: string;
  description: string;
  status: AgentDocsStatus;
  maturity: AgentDocsMaturity;
  layer: AgentDocsLayer;
  source: string;
  href: string;
  tags: string[];
}

export interface AgentManifest {
  $schema: string;
  name: "nebutra-ui-agent";
  version: 1;
  generatedAt: string;
  homepage: string;
  registry: string;
  commands: Array<{
    name: "search" | "component" | "validate" | "template" | "migrate";
    status: "available" | "planned";
    description: string;
    json: boolean;
  }>;
  rules: {
    sourceOfTruth: string[];
    importPolicy: string;
    registryPolicy: string;
    tokenPolicy: string;
  };
  components: AgentComponentSummary[];
}

export interface AgentComponentContract extends AgentComponentSummary {
  package: "@nebutra/ui" | "@nebutra/tokens";
  substrate: AgentDocsSubstrate;
  imports: {
    package: string;
    registry: string;
  };
  dependencies: {
    npm: string[];
    registry: string[];
  };
  files: Array<{
    path: string;
    type: string;
    target?: string;
  }>;
  tokens: string[];
  evidence: {
    source: true;
    docs: boolean;
    storybook: boolean;
    registry: true;
    tokens: boolean;
  };
  docs: {
    source?: string;
    routes: string[];
    storybook?: string | null;
    lastVerified: string;
  };
  usage: {
    recommended: string;
    antiPatterns: string[];
  };
  migration: {
    requiredForBreakingChanges: true;
    codemods: string[];
    hints: string[];
  };
}

export interface AgentContractPaths {
  manifestPath: string;
  componentDir: string;
}

export interface LoadAgentContractOptions {
  root?: string;
  manifestPath?: string;
}

export interface SearchAgentComponentsOptions {
  limit?: number;
  offset?: number;
  tag?: string;
  status?: AgentDocsStatus;
  maturity?: AgentDocsMaturity;
}

export interface SearchAgentComponentsResult {
  query: string;
  total: number;
  count: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  nextOffset?: number;
  items: AgentComponentSummary[];
}

export interface AgentValidationResult {
  name: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  evidence: AgentComponentContract["evidence"];
  migration: AgentComponentContract["migration"];
}

const CATEGORY_TITLES = new Map<string, string>(
  CATALOG_CATEGORIES.map((category) => [category.id, category.title]),
);

const CATALOG_GENERATED_AT = "2026-09-27";

function resolveSafeBrandOrigin(subdomain: "design" | "landing"): string {
  try {
    return getBrandOrigin(subdomain);
  } catch {
    return "http://localhost:3000";
  }
}

function resolveCatalogLayer(importPath: CatalogEntry["import"]): AgentDocsLayer {
  switch (importPath) {
    case "@nebutra/ui/primitives":
      return "primitive";
    case "@nebutra/ui/patterns":
      return "pattern";
    case "@nebutra/ui/layout":
      return "foundation";
    case "@nebutra/ui/components":
      return "composition";
  }
}

function resolveCatalogMaturity(entry: CatalogEntry): AgentDocsMaturity {
  if (entry.status !== "stable") {
    return "experimental";
  }
  return entry.import === "@nebutra/ui/primitives" ||
    entry.import === "@nebutra/ui/patterns" ||
    entry.import === "@nebutra/ui/layout"
    ? "canonical"
    : "stable";
}

function resolvePrimarySourceFile(entry: CatalogEntry): string {
  const exactMatch = entry.files.find(
    (file) => file.endsWith(`/${entry.id}.tsx`) || file.endsWith(`/${entry.id}.ts`),
  );
  if (exactMatch) return `packages/design/ui/src/${exactMatch}`;
  const tsxMatch = entry.files.find((file) => file.endsWith(".tsx"));
  return `packages/design/ui/src/${tsxMatch ?? entry.files[0] ?? `${entry.id}.tsx`}`;
}

function synthesizeComponentSummary(
  entry: CatalogEntry,
  designOrigin = resolveSafeBrandOrigin("design"),
): AgentComponentSummary {
  const status: AgentDocsStatus = entry.status === "stable" ? "stable" : "experimental";
  const maturity = resolveCatalogMaturity(entry);
  const layer = resolveCatalogLayer(entry.import);
  const tier = entry.import.replace("@nebutra/ui/", "");
  const categoryTitle = CATEGORY_TITLES.get(entry.category) ?? entry.category;

  return {
    name: entry.id,
    title: entry.title,
    description: `${entry.title} (${categoryTitle}) component exported from ${entry.import}.`,
    status,
    maturity,
    layer,
    source: resolvePrimarySourceFile(entry),
    href: `${designOrigin}/agent/components/${entry.id}.json`,
    tags: [...new Set([entry.category.toLowerCase(), tier, layer, status, maturity])],
  };
}

function synthesizeComponentContract(entry: CatalogEntry): AgentComponentContract {
  const designOrigin = resolveSafeBrandOrigin("design");
  const landingOrigin = resolveSafeBrandOrigin("landing");
  const summary = synthesizeComponentSummary(entry, designOrigin);
  const isCore = entry.import === "@nebutra/ui/primitives" || entry.import === "@nebutra/ui/layout";
  const docRoute = isCore
    ? `${designOrigin}/components/${entry.id}`
    : `${designOrigin}/showcase/${entry.id}`;
  const firstDemo = entry.demos[0];

  return {
    ...summary,
    package: "@nebutra/ui",
    substrate: "native",
    imports: {
      package: entry.import,
      registry: `${landingOrigin}/r/${entry.id}.json`,
    },
    dependencies: {
      npm: [],
      registry: [],
    },
    files: entry.files.map((filePath) => ({
      path: `packages/design/ui/src/${filePath}`,
      type: "registry:ui",
    })),
    tokens: ["--background", "--foreground", "--border"],
    evidence: {
      source: true,
      docs: true,
      storybook: true,
      registry: true,
      tokens: true,
    },
    docs: {
      source: isCore ? `/components/${entry.id}` : `/showcase/${entry.id}`,
      routes: [docRoute],
      storybook: firstDemo ? `packages/design/ui/src/catalog/demos/${firstDemo}.tsx` : null,
      lastVerified: CATALOG_GENERATED_AT,
    },
    usage: {
      recommended: `Import ${entry.title} from "${entry.import}" and style with semantic design tokens.`,
      antiPatterns: [
        "Do not hardcode raw palette colors when semantic tokens apply.",
        "Do not import registry distribution JSON as application source of truth.",
      ],
    },
    migration: {
      requiredForBreakingChanges: true,
      codemods: [],
      hints: [
        `Import from "${entry.import}" (canonical subpath export).`,
        "Breaking prop or export changes require a dry-run codemod entry.",
      ],
    },
  };
}

function synthesizeAgentManifest(): AgentManifest {
  const designOrigin = resolveSafeBrandOrigin("design");
  const landingOrigin = resolveSafeBrandOrigin("landing");

  return {
    $schema: `${designOrigin}/schemas/nebutra-ui-agent.v1.json`,
    name: "nebutra-ui-agent",
    version: 1,
    generatedAt: CATALOG_GENERATED_AT,
    homepage: designOrigin,
    registry: `${landingOrigin}/registry.json`,
    commands: [
      {
        name: "search",
        status: "available",
        description: "Search the @nebutra/ui component catalog",
        json: true,
      },
      {
        name: "component",
        status: "available",
        description: "Inspect one @nebutra/ui component contract",
        json: true,
      },
      {
        name: "validate",
        status: "available",
        description: "Validate component production evidence",
        json: true,
      },
      {
        name: "migrate",
        status: "available",
        description: "Read dry-run codemod and migration hints",
        json: true,
      },
    ],
    rules: {
      sourceOfTruth: ["packages/design/ui/src/catalog/manifest.ts"],
      importPolicy: "Use @nebutra/ui/{primitives,components,patterns,layout} package imports.",
      registryPolicy: "Registry JSON is a distribution artifact derived from the UI catalog.",
      tokenPolicy: "Tokens in @nebutra/tokens own CSS variables.",
    },
    components: CATALOG.map((entry) => synthesizeComponentSummary(entry, designOrigin)),
  };
}

function hasExplicitCustomSource(options: LoadAgentContractOptions): boolean {
  return Boolean(options.manifestPath || process.env.NEBUTRA_UI_REGISTRY_DIR?.trim());
}

export function resolveAgentContractPaths(
  options: LoadAgentContractOptions = {},
): AgentContractPaths {
  const registryDir = process.env.NEBUTRA_UI_REGISTRY_DIR?.trim();
  const manifestPath = options.manifestPath
    ? resolve(options.manifestPath)
    : registryDir
      ? join(resolve(registryDir), "agent-manifest.json")
      : join(
          resolve(options.root ?? process.cwd()),
          "apps",
          "design-docs",
          "public",
          "agent-manifest.json",
        );

  return {
    manifestPath,
    componentDir: join(manifestPath, "..", "agent", "components"),
  };
}

export function normalizeAgentComponentName(name: string): string {
  return name.trim().toLowerCase();
}

export function assertSafeAgentComponentName(name: string): string {
  const normalized = normalizeAgentComponentName(name);
  if (!/^[a-z0-9-]+$/.test(normalized)) {
    throw new Error(
      `Invalid UI component name "${name}". Use a registry kebab-case id such as "button".`,
    );
  }
  return normalized;
}

export function loadAgentManifest(options: LoadAgentContractOptions = {}): AgentManifest {
  const { manifestPath } = resolveAgentContractPaths(options);
  if (existsSync(manifestPath)) {
    return JSON.parse(readFileSync(manifestPath, "utf8")) as AgentManifest;
  }
  if (hasExplicitCustomSource(options)) {
    throw new Error(`Missing Nebutra UI agent manifest at ${manifestPath}.`);
  }
  return synthesizeAgentManifest();
}

export function loadAgentComponentContract(
  name: string,
  options: LoadAgentContractOptions = {},
): AgentComponentContract {
  const safeName = assertSafeAgentComponentName(name);
  const { manifestPath, componentDir } = resolveAgentContractPaths(options);
  const componentPath = join(componentDir, `${safeName}.json`);
  if (existsSync(componentPath)) {
    return JSON.parse(readFileSync(componentPath, "utf8")) as AgentComponentContract;
  }
  const registryDir = process.env.NEBUTRA_UI_REGISTRY_DIR?.trim();
  if (registryDir) {
    const flatComponentPath = join(resolve(registryDir), "components", `${safeName}.json`);
    if (existsSync(flatComponentPath)) {
      return JSON.parse(readFileSync(flatComponentPath, "utf8")) as AgentComponentContract;
    }
  }
  if (hasExplicitCustomSource(options) || existsSync(manifestPath)) {
    throw new Error(`UI component contract not found: ${safeName}`);
  }
  const entry = CATALOG.find((candidate) => candidate.id === safeName);
  if (!entry) {
    throw new Error(`UI component contract not found: ${safeName}`);
  }
  return synthesizeComponentContract(entry);
}

export function findAgentComponent(
  manifest: AgentManifest,
  name: string,
): AgentComponentSummary | undefined {
  const safeName = normalizeAgentComponentName(name);
  return manifest.components.find((component) => component.name === safeName);
}

export function searchAgentComponents(
  manifest: AgentManifest,
  query = "",
  options: SearchAgentComponentsOptions = {},
): SearchAgentComponentsResult {
  const normalizedQuery = query.trim().toLowerCase();
  const limit = clampInteger(options.limit ?? 20, 1, 100);
  const offset = clampInteger(options.offset ?? 0, 0, Number.MAX_SAFE_INTEGER);
  const tag = options.tag?.trim().toLowerCase();

  const scored = manifest.components
    .filter((component) => {
      if (options.status && component.status !== options.status) return false;
      if (options.maturity && component.maturity !== options.maturity) return false;
      if (tag && !component.tags.includes(tag)) return false;
      if (!normalizedQuery) return true;

      return searchableText(component).includes(normalizedQuery);
    })
    .map((component) => ({ component, score: scoreComponent(component, normalizedQuery) }))
    .sort((a, b) => b.score - a.score || a.component.name.localeCompare(b.component.name))
    .map(({ component }) => component);

  const items = scored.slice(offset, offset + limit);
  const nextOffset = offset + items.length;

  return {
    query,
    total: scored.length,
    count: items.length,
    offset,
    limit,
    hasMore: nextOffset < scored.length,
    ...(nextOffset < scored.length && { nextOffset }),
    items,
  };
}

export function validateAgentComponent(contract: AgentComponentContract): AgentValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!contract.evidence.source) errors.push("Missing source evidence.");
  if (!contract.evidence.docs) errors.push("Missing docs evidence.");
  if (!contract.evidence.registry) errors.push("Missing registry evidence.");

  if (
    (contract.status === "stable" || contract.maturity === "canonical") &&
    !contract.evidence.storybook
  ) {
    errors.push("Stable/canonical components must have Storybook evidence.");
  }

  if (!contract.evidence.tokens && contract.package === "@nebutra/ui") {
    warnings.push(
      "No token evidence was detected; confirm this primitive intentionally has no CSS variables.",
    );
  }

  if (contract.migration.requiredForBreakingChanges && contract.migration.hints.length === 0) {
    warnings.push(
      "Breaking-change migration policy is enabled but no migration hints are present.",
    );
  }

  return {
    name: contract.name,
    valid: errors.length === 0,
    errors,
    warnings,
    evidence: contract.evidence,
    migration: contract.migration,
  };
}

function searchableText(component: AgentComponentSummary): string {
  return [
    component.name,
    component.title,
    component.description,
    component.status,
    component.maturity,
    component.layer,
    component.source,
    ...component.tags,
  ]
    .join(" ")
    .toLowerCase();
}

function scoreComponent(component: AgentComponentSummary, query: string): number {
  if (!query) return component.maturity === "canonical" ? 20 : 10;
  if (component.name === query) return 100;
  if (component.name.startsWith(query)) return 80;
  if (component.title.toLowerCase().startsWith(query)) return 70;
  if (component.tags.includes(query)) return 60;
  if (component.name.includes(query)) return 50;
  if (component.title.toLowerCase().includes(query)) return 40;
  if (component.description.toLowerCase().includes(query)) return 20;
  return 1;
}

function clampInteger(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(Math.trunc(value), min), max);
}
