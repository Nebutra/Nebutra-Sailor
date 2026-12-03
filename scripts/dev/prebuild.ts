/**
 * JavaScript-only build of the workspace packages a preview app imports.
 *
 * Workspace packages export `dist/`, so an app cannot start until the packages
 * it imports are built. The full build (`pnpm build`, turbo) also emits type
 * declarations and type-checks every package — correct for CI and publishing,
 * and more than two minutes on a fresh clone, almost all of it declarations
 * (`@nebutra/ui` alone: 76 s with them, 5 s without). A dev server needs none
 * of that, so this builds only the packages the preview apps actually reach
 * from their dev entry points, in dependency order, with each package's own
 * build script rewritten per `&&` step:
 *
 *   tsup …          → tsup … --no-dts --no-clean  (JavaScript only; keep old .d.ts)
 *   tsc …           → tsc … --noCheck        (emit without type-checking)
 *   tsc --noEmit    → skipped                (a type-check, not a build)
 *   anything else   → unchanged              (style-dictionary, asset copies)
 *
 * A package is rebuilt only when its sources are newer than its last build,
 * so the second `pnpm dev` starts in seconds. Output lands in the same
 * `dist/` the full build writes; `pnpm build` and `pnpm typecheck` rebuild
 * through turbo as before and are unaffected.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface WorkspacePackage {
  name: string;
  dir: string;
  deps: string[];
  buildScript: string | undefined;
  devScript?: string | undefined;
}

const STAMP = ".sailor-dev-build";

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

/** Package directories from pnpm-workspace.yaml's `packages:` globs (dir/* and exact dirs). */
function workspaceDirs(root: string): string[] {
  const yaml = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
  const globs: string[] = [];
  let inPackages = false;
  for (const line of yaml.split("\n")) {
    if (/^packages:\s*$/.test(line)) {
      inPackages = true;
      continue;
    }
    if (inPackages) {
      const match = /^\s+-\s+["']?([^"'#]+?)["']?\s*$/.exec(line);
      if (match?.[1]) globs.push(match[1]);
      else if (/^\S/.test(line)) break;
    }
  }

  const expand = (pattern: string): string[] => {
    const parts = pattern.split("/");
    let dirs = [root];
    for (const part of parts) {
      const next: string[] = [];
      for (const dir of dirs) {
        if (part === "*") {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (entry.isDirectory() && !entry.name.startsWith(".")) {
              next.push(path.join(dir, entry.name));
            }
          }
        } else if (fs.existsSync(path.join(dir, part))) {
          next.push(path.join(dir, part));
        }
      }
      dirs = next;
    }
    return dirs;
  };

  return globs.flatMap(expand).filter((dir) => fs.existsSync(path.join(dir, "package.json")));
}

export function readWorkspace(root: string): Map<string, WorkspacePackage> {
  const packages = new Map<string, WorkspacePackage>();
  for (const dir of workspaceDirs(root)) {
    const pkg = readJson<{
      name?: string;
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    }>(path.join(dir, "package.json"));
    if (!pkg?.name) continue;
    // Runtime JavaScript builds only need `dependencies` and `peerDependencies`;
    // test/storybook `devDependencies` never load in the dev server runtime.
    const deps = Object.entries({
      ...pkg.peerDependencies,
      ...pkg.dependencies,
    })
      .filter(([, range]) => range.startsWith("workspace:"))
      .map(([name]) => name);
    packages.set(pkg.name, {
      name: pkg.name,
      dir,
      deps,
      buildScript: pkg.scripts?.build,
      devScript: pkg.scripts?.dev,
    });
  }
  return packages;
}

// ---------------------------------------------------------------------------
// Source-level reachability for preview apps
// ---------------------------------------------------------------------------

const SOURCE_EXTS = [
  "",
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".css",
  "/index.ts",
  "/index.tsx",
  "/index.js",
  "/index.mjs",
];

const TRACE_SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  ".turbo",
  ".next",
  "build",
  "coverage",
  "__tests__",
]);

const IMPORT_PATTERN =
  /(?:^|[;\n])\s*import\s+["']([^"']+)["']|(?:^|[;\n])\s*(?:import|export)\s+(type\s+)?[^;]*?\sfrom\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|require\s*\(\s*["']([^"']+)["']\s*\)|@import\s+["']([^"']+)["']/g;

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function packageScopeName(specifier: string): string | null {
  if (!specifier.startsWith("@")) return null;
  const parts = specifier.split("/");
  return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : null;
}

function resolveLocalModule(appDir: string, fromFile: string, specifier: string): string | null {
  const withoutJs = specifier.replace(/\.(js|mjs|cjs|jsx)$/, "");
  let base: string;
  if (withoutJs.startsWith("@/")) {
    base = path.join(appDir, "src", withoutJs.slice(2));
  } else if (withoutJs.startsWith(".")) {
    base = path.resolve(path.dirname(fromFile), withoutJs);
  } else {
    return null;
  }

  for (const ext of SOURCE_EXTS) {
    const candidate = base + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function readViteAliases(appDir: string): Record<string, string> {
  const viteConfig = path.join(appDir, "vite.config.ts");
  if (!fs.existsSync(viteConfig)) return {};
  const text = stripComments(fs.readFileSync(viteConfig, "utf8"));
  const aliases: Record<string, string> = {};
  const aliasRe = /["']([^"']+)["']\s*:\s*path\.resolve\(\s*__dirname\s*,\s*["']([^"']+)["']\s*\)/g;
  for (const match of text.matchAll(aliasRe)) {
    const key = match[1];
    const target = match[2];
    if (!key || !target || key === "@") continue;
    const resolved = path.resolve(appDir, target);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      aliases[key] = resolved;
    }
  }
  return aliases;
}

function collectNonTestSourceFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (TRACE_SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectNonTestSourceFiles(full, acc);
    } else if (
      /\.(ts|tsx|js|mjs|cjs|css)$/.test(entry.name) &&
      !/\.(test|spec|stories)\./.test(entry.name)
    ) {
      acc.push(full);
    }
  }
  return acc;
}

/**
 * Traces workspace packages actually reached at runtime from a set of app entry
 * files, skipping pure `import type` references and stripped/unused modules.
 */
function traceReachableWorkspaceDeps(
  appDir: string,
  entries: string[],
  workspace: Map<string, WorkspacePackage>,
  aliases: Record<string, string> = {},
): string[] {
  const visited = new Set<string>();
  const direct = new Set<string>();

  const visit = (file: string) => {
    if (visited.has(file)) return;
    visited.add(file);

    let raw: string;
    try {
      raw = fs.readFileSync(file, "utf8");
    } catch {
      return;
    }

    const text = stripComments(raw);
    IMPORT_PATTERN.lastIndex = 0;
    for (const match of text.matchAll(IMPORT_PATTERN)) {
      const sideEffect = match[1];
      const isTypeOnly = Boolean(match[2]);
      const spec = sideEffect ?? match[3] ?? match[4] ?? match[5] ?? match[6];
      if (!spec || (!sideEffect && isTypeOnly)) continue;

      const aliasedFile = aliases[spec];
      if (aliasedFile) {
        visit(aliasedFile);
        continue;
      }

      const pkgName = packageScopeName(spec);
      if (pkgName && workspace.has(pkgName)) {
        direct.add(pkgName);
        continue;
      }

      const local = resolveLocalModule(appDir, file, spec);
      if (local) visit(local);
    }
  };

  for (const entry of entries) {
    if (fs.existsSync(entry) && fs.statSync(entry).isFile()) {
      visit(entry);
    }
  }

  return [...direct];
}

/**
 * Returns the direct workspace dependencies a preview app actually imports when
 * running its `dev` server.
 *
 * `apps/web/package.json` still lists legacy Next.js / demo workspace packages
 * (`@nebutra/cinema`, `@nebutra/reel`, `@nebutra/atelier-canvas`,
 * `@nebutra/startup-os`, `@nebutra/gateway`, …) that the Vite product app never
 * imports — and in a scaffolded template, stripped product routes leave unused
 * manifest entries behind in the lockfile-pinned manifests. Tracing from the
 * real dev server entry cuts cold-start prebuilds without modifying manifests
 * or drifting `pnpm-lock.yaml`.
 */
function directRuntimeDepsForApp(
  pkg: WorkspacePackage,
  workspace: Map<string, WorkspacePackage>,
): string[] {
  const devScript = pkg.devScript ?? "";
  let traced: string[] = [];

  if (/\bvite\b/.test(devScript)) {
    const mainEntry = path.join(pkg.dir, "src/main.tsx");
    if (fs.existsSync(mainEntry)) {
      traced = traceReachableWorkspaceDeps(
        pkg.dir,
        [mainEntry],
        workspace,
        readViteAliases(pkg.dir),
      );
    }
  } else if (/\bsrc\/node\.ts\b/.test(devScript)) {
    const nodeEntry = path.join(pkg.dir, "src/node.ts");
    if (fs.existsSync(nodeEntry)) {
      traced = traceReachableWorkspaceDeps(pkg.dir, [nodeEntry], workspace);
    }
  } else if (/\bnext\s+dev\b/.test(devScript)) {
    const entries = [
      path.join(pkg.dir, "next.config.ts"),
      path.join(pkg.dir, "next.config.mjs"),
      ...collectNonTestSourceFiles(path.join(pkg.dir, "src")),
    ];
    if (entries.length > 0) {
      traced = traceReachableWorkspaceDeps(pkg.dir, entries, workspace);
    }
  }

  // Fallback to manifest deps when no known dev entry matched (e.g. unit fixtures).
  return traced.length > 0 ? traced : pkg.deps;
}

/** Every workspace package the preview apps actually reach at runtime (not the apps themselves). */
export function packagesToBuild(
  workspace: Map<string, WorkspacePackage>,
  apps: string[],
): WorkspacePackage[] {
  const needed = new Set<string>();
  const visit = (name: string) => {
    for (const dep of workspace.get(name)?.deps ?? []) {
      if (needed.has(dep) || !workspace.has(dep)) continue;
      needed.add(dep);
      visit(dep);
    }
  };

  for (const app of apps) {
    const pkg = workspace.get(app);
    if (!pkg) continue;
    for (const dep of directRuntimeDepsForApp(pkg, workspace)) {
      if (needed.has(dep) || !workspace.has(dep)) continue;
      needed.add(dep);
      visit(dep);
    }
  }

  for (const app of apps) needed.delete(app);
  return [...needed].flatMap((name) => workspace.get(name) ?? []);
}

/** Rewrite one build script into its JavaScript-only form; null when nothing needs to run. */
export function fastBuildCommand(script: string | undefined): string | null {
  if (!script?.trim()) return null;
  const steps = script
    .split("&&")
    .map((step) => step.trim())
    .flatMap((step) => {
      const words = step.split(/\s+/);
      const bin = words.find((word) => !/^[A-Z_][A-Z0-9_]*=/.test(word));
      if (bin === "tsc") {
        if (words.includes("--noEmit")) return [];
        return [`${step} --noCheck`];
      }
      // --no-clean keeps the declarations a full build left in dist/, so an
      // editor still has types for a package the preview rebuilt.
      if (bin === "tsup") return [`${step} --no-dts --no-clean`];
      return [step];
    });
  return steps.length > 0 ? steps.join(" && ") : null;
}

const SKIP_DIRS = new Set(["node_modules", "dist", ".turbo", ".next", "build", "coverage"]);

function newestMtime(dir: string, cutoff: number): number {
  let newest = 0;
  const walk = (current: string) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else {
        const mtime = fs.statSync(full).mtimeMs;
        if (mtime > newest) newest = mtime;
      }
      if (newest > cutoff) return;
    }
  };
  walk(dir);
  return newest;
}

/**
 * Where a package's last dev build is recorded. Not in dist/: some packages
 * build elsewhere (design-tokens → build/, tokens → styles.css), and a stamp
 * inside a directory the build cleans would vanish with it.
 */
function stampPath(pkg: WorkspacePackage): string {
  return path.join(pkg.dir, "node_modules", ".cache", STAMP);
}

/** Built after its sources last changed — by this script, or (dist/) by the full build. */
function isFresh(pkg: WorkspacePackage): boolean {
  const stamp = stampPath(pkg);
  const dist = path.join(pkg.dir, "dist");
  let builtAt: number;
  if (fs.existsSync(stamp)) builtAt = fs.statSync(stamp).mtimeMs;
  else if (fs.existsSync(dist)) builtAt = fs.statSync(dist).mtimeMs;
  else return false;
  return newestMtime(pkg.dir, builtAt) <= builtAt;
}

function markBuilt(pkg: WorkspacePackage): void {
  const stamp = stampPath(pkg);
  fs.mkdirSync(path.dirname(stamp), { recursive: true });
  fs.writeFileSync(stamp, "");
}

function run(command: string, cwd: string, env: NodeJS.ProcessEnv, root: string) {
  const binPath = [path.join(cwd, "node_modules", ".bin"), path.join(root, "node_modules", ".bin")];
  return new Promise<{ code: number; output: string }>((resolve) => {
    const child = spawn(command, {
      cwd,
      shell: true,
      env: { ...env, PATH: [...binPath, env.PATH ?? ""].join(path.delimiter) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.on("close", (code) => resolve({ code: code ?? 1, output }));
  });
}

export async function prebuildWorkspacePackages(options: {
  root: string;
  workspace: Map<string, WorkspacePackage>;
  apps: string[];
  env: NodeJS.ProcessEnv;
}): Promise<void> {
  const { root, workspace, apps, env } = options;
  const packages = packagesToBuild(workspace, apps);
  const inGraph = new Set(packages.map((pkg) => pkg.name));
  const started = Date.now();
  let built = 0;
  let skipped = 0;
  // A package whose dependency was rebuilt is rebuilt too: tsup bundles, so a
  // stale copy of the dependency could be inside its output.
  const rebuilt = new Set<string>();

  process.stdout.write(`\n  Preparing ${packages.length} workspace packages (JavaScript only)…\n`);
  const limit = Math.max(2, os.cpus().length - 1);

  const buildOne = async (pkg: WorkspacePackage): Promise<void> => {
    const command = fastBuildCommand(pkg.buildScript);
    const depRebuilt = pkg.deps.some((dep) => rebuilt.has(dep));
    if (!command || (!depRebuilt && isFresh(pkg))) {
      skipped++;
      return;
    }
    const t0 = Date.now();
    const { code, output } = await run(command, pkg.dir, env, root);
    if (code !== 0) {
      process.stderr.write(`\n${output}\n`);
      throw new Error(
        `${pkg.name} failed to build (${command}). Run \`pnpm --filter ${pkg.name} build\` to see the full error.`,
      );
    }
    markBuilt(pkg);
    rebuilt.add(pkg.name);
    built++;
    process.stdout.write(`    built ${pkg.name} (${((Date.now() - t0) / 1000).toFixed(1)}s)\n`);
  };

  // Each package starts the moment its own dependencies are done, up to
  // `limit` at once — no waiting for a whole "level" to finish.
  const done = new Set<string>();
  const running = new Map<string, Promise<void>>();
  let pending = [...packages];
  while (pending.length > 0 || running.size > 0) {
    const ready = pending.filter((pkg) =>
      pkg.deps.every((dep) => !inGraph.has(dep) || done.has(dep)),
    );
    for (const pkg of ready) {
      if (running.size >= limit) break;
      pending = pending.filter((other) => other !== pkg);
      running.set(
        pkg.name,
        buildOne(pkg).then(() => {
          done.add(pkg.name);
          running.delete(pkg.name);
        }),
      );
    }
    if (running.size === 0) {
      // A dependency cycle: build the rest in any order rather than hang.
      const [next] = pending;
      if (!next) break;
      pending = pending.slice(1);
      await buildOne(next);
      done.add(next.name);
      continue;
    }
    await Promise.race(running.values());
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  process.stdout.write(`  Packages ready: ${built} built, ${skipped} up to date (${seconds}s)\n`);
}
