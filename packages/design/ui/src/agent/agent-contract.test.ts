import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { afterEach, describe, expect, it } from "vitest";
import {
  type AgentComponentContract,
  type AgentManifest,
  loadAgentComponentContract,
  loadAgentManifest,
  searchAgentComponents,
  validateAgentComponent,
} from ".";

const designOrigin = getBrandOrigin("design");
const landingOrigin = getBrandOrigin("landing");

const button: AgentComponentContract = {
  name: "button",
  title: "Button",
  description: "Primary action primitive",
  status: "stable",
  maturity: "canonical",
  layer: "primitive",
  source: "packages/design/ui/src/primitives/button.tsx",
  href: `${designOrigin}/agent/components/button.json`,
  tags: ["business", "canonical", "native", "primitive", "stable", "tokens"],
  package: "@nebutra/ui",
  substrate: "native",
  imports: {
    package: "@nebutra/ui/primitives",
    registry: `${landingOrigin}/r/button.json`,
  },
  dependencies: { npm: ["class-variance-authority"], registry: [] },
  files: [{ path: "components/ui/button.tsx", type: "registry:ui" }],
  tokens: ["--neutral-1"],
  evidence: {
    source: true,
    docs: true,
    storybook: true,
    registry: true,
    tokens: true,
  },
  docs: {
    source: "/en/docs/components/button",
    routes: [`${designOrigin}/components/button`],
    storybook: "packages/design/ui/src/primitives/button.stories.tsx",
    lastVerified: "2026-05-21",
  },
  usage: {
    recommended: "Use package imports inside Nebutra apps.",
    antiPatterns: ["Do not import registry JSON as source of truth."],
  },
  migration: {
    requiredForBreakingChanges: true,
    codemods: [],
    hints: ["Breaking renames require a dry-run codemod entry."],
  },
};

const manifest: AgentManifest = {
  $schema: `${designOrigin}/schemas/nebutra-ui-agent.v1.json`,
  name: "nebutra-ui-agent",
  version: 1,
  generatedAt: "2026-07-06",
  homepage: designOrigin,
  registry: `${landingOrigin}/registry.json`,
  commands: [],
  rules: {
    sourceOfTruth: [],
    importPolicy: "Use package imports.",
    registryPolicy: "Registry is distribution.",
    tokenPolicy: "Tokens own CSS variables.",
  },
  components: [button],
};

describe("@nebutra/ui/agent", () => {
  const tempDirs: string[] = [];
  const originalRegistryDir = process.env.NEBUTRA_UI_REGISTRY_DIR;

  afterEach(() => {
    if (originalRegistryDir === undefined) {
      delete process.env.NEBUTRA_UI_REGISTRY_DIR;
    } else {
      process.env.NEBUTRA_UI_REGISTRY_DIR = originalRegistryDir;
    }
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("searches components with ranked pagination metadata", () => {
    const result = searchAgentComponents(manifest, "button", { limit: 1 });

    expect(result).toMatchObject({
      query: "button",
      total: 1,
      count: 1,
      hasMore: false,
    });
    expect(result.items[0]?.name).toBe("button");
  });

  it("validates canonical production evidence", () => {
    expect(validateAgentComponent(button)).toMatchObject({
      name: "button",
      valid: true,
      errors: [],
    });
  });

  it("fails canonical components without Storybook evidence", () => {
    const invalid = {
      ...button,
      evidence: { ...button.evidence, storybook: false },
      docs: {
        source: button.docs.source,
        routes: button.docs.routes,
        lastVerified: button.docs.lastVerified,
      },
    };

    expect(validateAgentComponent(invalid)).toMatchObject({
      valid: false,
      errors: ["Stable/canonical components must have Storybook evidence."],
    });
  });

  it("synthesizes manifest and valid component contracts from built-in CATALOG when no JSON file exists", () => {
    const emptyRoot = mkdtempSync(join(tmpdir(), "nebutra-ui-catalog-"));
    tempDirs.push(emptyRoot);

    const catalogManifest = loadAgentManifest({ root: emptyRoot });
    expect(catalogManifest.name).toBe("nebutra-ui-agent");
    expect(catalogManifest.homepage).toBe(designOrigin);
    expect(catalogManifest.components.length).toBeGreaterThan(20);

    const buttonContract = loadAgentComponentContract("button", { root: emptyRoot });
    expect(buttonContract.name).toBe("button");
    expect(buttonContract.title).toBe("Button");
    expect(buttonContract.imports.package).toBe("@nebutra/ui/primitives");
    expect(buttonContract.imports.registry).toBe(`${landingOrigin}/r/button.json`);
    expect(buttonContract.docs.routes).toContain(`${designOrigin}/components/button`);
    expect(validateAgentComponent(buttonContract)).toMatchObject({
      name: "button",
      valid: true,
      errors: [],
    });

    for (const summary of catalogManifest.components) {
      const contract = loadAgentComponentContract(summary.name, { root: emptyRoot });
      expect(validateAgentComponent(contract).valid).toBe(true);
    }
  });

  it("preserves custom manifestPath and NEBUTRA_UI_REGISTRY_DIR overrides", () => {
    const customDir = mkdtempSync(join(tmpdir(), "nebutra-ui-custom-"));
    tempDirs.push(customDir);
    const manifestPath = join(customDir, "agent-manifest.json");
    const componentDir = join(customDir, "agent", "components");
    mkdirSync(componentDir, { recursive: true });
    writeFileSync(manifestPath, JSON.stringify(manifest));
    writeFileSync(join(componentDir, "button.json"), JSON.stringify(button));

    expect(loadAgentManifest({ manifestPath }).components).toHaveLength(1);
    expect(loadAgentComponentContract("button", { manifestPath }).description).toBe(
      "Primary action primitive",
    );

    process.env.NEBUTRA_UI_REGISTRY_DIR = customDir;
    expect(loadAgentManifest().components).toHaveLength(1);
    expect(loadAgentComponentContract("button").description).toBe("Primary action primitive");
  });
});
