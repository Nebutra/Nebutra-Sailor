import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const AI_ROOT = join(ROOT, "packages", "ai");

type PackageStatus = "stable" | "foundation" | "wip" | "deprecated";

const ALLOWED_SURFACES = [
  "agent-runtime",
  "creative-surface",
  "execution-capability",
  "media-graph",
  "model-runtime",
  "product-orchestration",
  "provider-metadata",
  "support-contract",
  "tool-protocol",
] as const;

interface PackageJson {
  name?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  nebutra?: {
    featureId?: string;
    status?: PackageStatus;
    productionReady?: boolean;
    gaps?: string[];
    surface?: string;
  };
}

function readPackageJson(packageDir: string): PackageJson {
  return JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8")) as PackageJson;
}

function discoverAiPackages(): Array<{ dir: string; manifest: PackageJson }> {
  const trackedPackageJsonPaths = execFileSync(
    "git",
    ["ls-files", "--cached", "packages/ai/*/package.json"],
    { cwd: ROOT, encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .filter(Boolean);

  return trackedPackageJsonPaths
    .map((path) => join(ROOT, dirname(path)))
    .filter((dir) => existsSync(join(dir, "package.json")))
    .map((dir) => ({ dir, manifest: readPackageJson(dir) }))
    .filter(({ manifest }) => manifest.name?.startsWith("@nebutra/"));
}

function collectProductionSourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];

  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectProductionSourceFiles(path));
      continue;
    }
    if (!entry.isFile()) continue;
    if (!/\.(ts|tsx)$/.test(entry.name)) continue;
    if (/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) continue;
    if (entry.name.endsWith(".d.ts")) continue;
    files.push(path);
  }

  return files;
}

describe("AI package architecture governance", () => {
  const packages = discoverAiPackages();
  const byName = new Map(packages.map((entry) => [entry.manifest.name, entry]));

  it("has a package-wide AGENTS contract that names the canonical runtime and gateway boundaries", () => {
    const agentsPath = join(AI_ROOT, "AGENTS.md");
    expect(existsSync(agentsPath)).toBe(true);

    const contract = readFileSync(agentsPath, "utf8");
    expect(contract).toContain("@nebutra/agents");
    expect(contract).toContain("canonical model-execution runtime");
    expect(contract).toContain("@nebutra/ai-providers");
    expect(contract).toContain("metadata only");
    expect(contract).toContain("@nebutra/execution-policy");
    expect(contract).toContain("@nebutra/capability-kit");
    expect(contract).toContain("requireCapabilityTenant");
    expect(contract).toContain("@nebutra/tenant");
    expect(contract).toContain("runtime-local tenant admission");
    expect(contract).toContain("packages/ai/PACKAGE_MAP.md");
    expect(contract).toContain("Consolidation Rules");
  });

  it("requires every AI package to declare a unique featureId and governed surface", () => {
    const featureOwners = new Map<string, string>();
    const violations: string[] = [];

    for (const { manifest } of packages) {
      if (!manifest.name) continue;
      const featureId = manifest.nebutra?.featureId;
      const surface = manifest.nebutra?.surface;
      if (!featureId) {
        violations.push(`${manifest.name}: missing nebutra.featureId`);
      } else if (featureOwners.has(featureId)) {
        violations.push(`${manifest.name}: duplicate featureId ${featureId}`);
      } else {
        featureOwners.set(featureId, manifest.name);
      }

      if (!surface) {
        violations.push(`${manifest.name}: missing nebutra.surface`);
      } else if (!ALLOWED_SURFACES.includes(surface as (typeof ALLOWED_SURFACES)[number])) {
        violations.push(`${manifest.name}: invalid nebutra.surface ${surface}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps the human package map aligned with package manifests", () => {
    const packageMap = readFileSync(join(AI_ROOT, "PACKAGE_MAP.md"), "utf8");
    const missing = packages
      .map(({ manifest }) => manifest.name)
      .filter((name): name is string => Boolean(name))
      .filter((name) => !packageMap.includes(`\`${name}\``));

    for (const surface of ALLOWED_SURFACES) {
      expect(packageMap, `missing surface ${surface}`).toContain(`\`${surface}\``);
    }
    expect(missing).toEqual([]);
  });

  it("keeps AI SDK provider execution canonical in @nebutra/agents", () => {
    const agents = byName.get("@nebutra/agents")?.manifest;
    expect(agents?.dependencies?.ai ?? agents?.peerDependencies?.ai).toBeDefined();
    expect(agents?.dependencies?.["@ai-sdk/openai"]).toBeDefined();

    const aiProviders = byName.get("@nebutra/ai-providers")?.manifest;
    const aiProviderRuntimeDeps = {
      ...aiProviders?.dependencies,
      ...aiProviders?.peerDependencies,
    };
    expect(aiProviderRuntimeDeps.ai).toBeUndefined();
    expect(aiProviderRuntimeDeps["@ai-sdk/openai"]).toBeUndefined();
  });

  it("retires legacy local provider and mock capability packages from packages/ai", () => {
    const retired = [
      "@nebutra/llm-gateway",
      "@nebutra/provider-registry",
      "@nebutra/3d-pipeline",
      "@nebutra/audio-pipeline",
      "@nebutra/image-pipeline",
      "@nebutra/video-pipeline",
      "@nebutra/voice-realtime",
      "@nebutra/browser-control",
      "@nebutra/code-execution",
      "@nebutra/document-pipeline",
      "@nebutra/brand-genesis",
      "@nebutra/landing-builder",
      "@nebutra/outreach-engine",
      "@nebutra/support-deflector",
      "@nebutra/time-machine",
      "@nebutra/idea-plaza",
      "@nebutra/founder-cemetery",
      "@nebutra/cofounder-match",
      "@nebutra/play-marketplace",
    ];

    for (const pkgName of retired) {
      expect(byName.has(pkgName), pkgName).toBe(false);
    }

    const violations: string[] = [];
    for (const { manifest } of packages) {
      if (!manifest.name) continue;
      const deps = { ...manifest.dependencies, ...manifest.devDependencies };
      for (const retiredPkg of retired) {
        if (deps[retiredPkg]) {
          violations.push(`${manifest.name} -> ${retiredPkg}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps debug JSONL file IO out of AI package source", () => {
    const violations: string[] = [];

    for (const { dir, manifest } of packages) {
      for (const file of collectProductionSourceFiles(join(dir, "src"))) {
        const source = readFileSync(file, "utf8");
        const relative = file.replace(`${ROOT}/`, "");
        if (/function\s+(debugPath|appendDebug|readDebug)\b/.test(source)) {
          violations.push(`${manifest.name}: ${relative}: local debug helper function`);
        }
        if (/join\(\s*process\.cwd\(\)\s*,\s*["']\.nebutra["']\s*,\s*["']debug["']/.test(source)) {
          violations.push(`${manifest.name}: ${relative}: local .nebutra/debug path`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps command approval policy ownership in @nebutra/execution-policy", () => {
    const policy = byName.get("@nebutra/execution-policy");
    const runtime = byName.get("@nebutra/agent-runtime");
    expect(policy, "@nebutra/execution-policy").toBeDefined();
    expect(runtime, "@nebutra/agent-runtime").toBeDefined();
    if (!policy || !runtime) return;

    expect(policy.manifest.nebutra?.surface).toBe("support-contract");
    expect(runtime.manifest.dependencies?.["@nebutra/execution-policy"]).toBe("workspace:*");

    const policySource = readFileSync(join(policy.dir, "src", "index.ts"), "utf8");
    expect(policySource).toContain("DEFAULT_SHELL_APPROVAL_RULES");
    expect(policySource).toContain("shellApprovalRequired");

    const runtimeCompatSource = readFileSync(
      join(runtime.dir, "src", "permission-ruleset.ts"),
      "utf8",
    );
    expect(runtimeCompatSource.trim()).toBe('export * from "@nebutra/execution-policy";');
  });

  it("names the agent-runtime tool dispatcher RuntimeToolRegistry", () => {
    const agentRuntime = byName.get("@nebutra/agent-runtime");
    expect(agentRuntime, "@nebutra/agent-runtime").toBeDefined();
    if (!agentRuntime) return;

    const runtimeToolsSource = readFileSync(join(agentRuntime.dir, "src", "tools.ts"), "utf8");
    expect(runtimeToolsSource).toMatch(/export\s+class\s+RuntimeToolRegistry\b/);
    expect(runtimeToolsSource).toContain("RuntimeToolRegistry as ToolRegistry");
  });
});
