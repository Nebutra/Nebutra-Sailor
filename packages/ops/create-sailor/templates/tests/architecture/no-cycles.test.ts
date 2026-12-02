import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

interface WorkspaceManifest {
  name: string;
  relPath: string;
  kind: "app" | "backend" | "package";
  workspaceDeps: string[];
}

function readManifest(absPath: string, kind: WorkspaceManifest["kind"]): WorkspaceManifest | null {
  try {
    const raw = JSON.parse(fs.readFileSync(absPath, "utf8")) as {
      name?: string;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    if (!raw.name) return null;
    const allDeps = { ...raw.dependencies, ...raw.devDependencies };
    const workspaceDeps = Object.entries(allDeps)
      .filter(([, range]) => typeof range === "string" && range.startsWith("workspace:"))
      .map(([dep]) => dep);
    return {
      name: raw.name,
      relPath: path.relative(ROOT, absPath).split(path.sep).join("/"),
      kind,
      workspaceDeps,
    };
  } catch {
    return null;
  }
}

function discoverWorkspace(): WorkspaceManifest[] {
  const manifests: WorkspaceManifest[] = [];

  const scanOneLevel = (rootRel: string, kind: WorkspaceManifest["kind"]) => {
    const dir = path.join(ROOT, rootRel);
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === "node_modules") continue;
      const pkgPath = path.join(dir, entry.name, "package.json");
      if (fs.existsSync(pkgPath)) {
        const m = readManifest(pkgPath, kind);
        if (m) manifests.push(m);
      }
    }
  };

  scanOneLevel("apps", "app");
  scanOneLevel("backends", "backend");

  // Support both legacy packages/<name>/package.json and categorized packages/<category>/<name>/package.json
  const packagesDir = path.join(ROOT, "packages");
  if (fs.existsSync(packagesDir)) {
    for (const d1 of fs.readdirSync(packagesDir, { withFileTypes: true })) {
      if (!d1.isDirectory() || d1.name === "node_modules") continue;
      const d1Path = path.join(packagesDir, d1.name);
      const directPkg = path.join(d1Path, "package.json");
      if (fs.existsSync(directPkg)) {
        const m = readManifest(directPkg, "package");
        if (m) manifests.push(m);
        continue;
      }
      for (const d2 of fs.readdirSync(d1Path, { withFileTypes: true })) {
        if (!d2.isDirectory() || d2.name === "node_modules") continue;
        const nestedPkg = path.join(d1Path, d2.name, "package.json");
        if (fs.existsSync(nestedPkg)) {
          const m = readManifest(nestedPkg, "package");
          if (m) manifests.push(m);
        }
      }
    }
  }

  return manifests;
}

describe("architecture: package boundaries & acyclic workspace graph", () => {
  const manifests = discoverWorkspace();
  const byName = new Map(manifests.map((m) => [m.name, m]));

  it("apps do not depend on other apps", () => {
    const violations: string[] = [];
    for (const m of manifests) {
      if (m.kind !== "app") continue;
      for (const dep of m.workspaceDeps) {
        const target = byName.get(dep);
        if (target?.kind === "app") {
          violations.push(`${m.name} (${m.relPath}) -> ${target.name}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("packages do not depend on apps or backends", () => {
    const violations: string[] = [];
    for (const m of manifests) {
      if (m.kind !== "package") continue;
      for (const dep of m.workspaceDeps) {
        const target = byName.get(dep);
        if (target && (target.kind === "app" || target.kind === "backend")) {
          violations.push(`${m.name} (${m.relPath}) -> ${target.name}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("workspace package dependency graph has no cycles", () => {
    const state = new Map<string, "visiting" | "done">();
    const cycles: string[] = [];

    const visit = (name: string, stack: string[]) => {
      const current = state.get(name);
      if (current === "done") return;
      if (current === "visiting") {
        const idx = stack.indexOf(name);
        cycles.push([...stack.slice(idx), name].join(" -> "));
        return;
      }
      state.set(name, "visiting");
      const manifest = byName.get(name);
      for (const dep of manifest?.workspaceDeps ?? []) {
        if (byName.has(dep) && dep !== name) {
          visit(dep, [...stack, name]);
        }
      }
      state.set(name, "done");
    };

    for (const m of manifests) {
      if (m.kind === "package") visit(m.name, []);
    }
    expect(cycles).toEqual([]);
  });
});
