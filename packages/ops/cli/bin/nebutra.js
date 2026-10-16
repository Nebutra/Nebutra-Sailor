#!/usr/bin/env node
// Committed bin entry for `nebutra`.
//
// pnpm links bins before any lifecycle script or build runs, so package.json#bin
// must point at a file that exists in a fresh checkout — dist/ does not. This
// file exists at link time and hands off to the tsup output once it is built.
// Guarded by tests/architecture/workspace-bin-stubs.test.ts.
//
// Inside a Sailor workspace (a freshly scaffolded project, or this monorepo)
// an unbuilt CLI builds itself once, so `pnpm nebutra status` answers right
// after `create-sailor` instead of asking for a build step — without
// rebuilding the packages a running `pnpm dev` serves (see buildOnce). The
// build writes to stderr only: `--json` callers parse stdout. Anywhere else (a copied bin
// with no workspace around it) it exits 1 with the build hint.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const binDir = dirname(fileURLToPath(import.meta.url));
const entry = resolve(binDir, "../dist/index.js");

/** The nearest directory above the package that holds pnpm-workspace.yaml. */
function findWorkspaceRoot(from) {
  let dir = from;
  while (true) {
    if (existsSync(resolve(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

if (!existsSync(entry)) {
  const workspaceRoot = findWorkspaceRoot(resolve(binDir, "../.."));
  if (workspaceRoot && existsSync(resolve(workspaceRoot, "node_modules"))) {
    buildOnce(workspaceRoot);
  }
}

/**
 * Build the CLI once, without touching anything a running `pnpm dev` reads.
 *
 * The CLI's workspace dependencies are prepared the way `pnpm dev` prepares
 * them (scripts/dev/prebuild.ts): JavaScript only, without cleaning dist/, and
 * only when their sources are newer than their last build. A full
 * `pnpm --filter nebutra... build` rebuilt and wiped the dist/ of packages the
 * preview's Next server was serving, so `pnpm nebutra status` broke a running
 * `pnpm dev`. Then the CLI itself builds into its own dist/.
 */
function buildOnce(workspaceRoot) {
  process.stderr.write("nebutra: building the CLI once (first run)…\n");
  const out = { cwd: workspaceRoot, stdio: ["ignore", process.stderr, process.stderr] };
  const prebuild = resolve(workspaceRoot, "scripts/dev/prebuild.ts");
  const tsx = resolve(workspaceRoot, "node_modules/.bin/tsx");
  const pnpm = (args) =>
    spawnSync("pnpm", ["--config.verify-deps-before-run=false", ...args], {
      ...out,
      shell: process.platform === "win32",
    });
  if (existsSync(prebuild) && existsSync(tsx)) {
    const script = [
      `import(${JSON.stringify(pathToFileURL(prebuild).href)})`,
      // prebuild.ts is CommonJS-transpiled under tsx --eval: its names may sit on .default.
      "  .then((loaded) => {",
      "    const { prebuildWorkspacePackages, readWorkspace } = loaded.readWorkspace ? loaded : loaded.default;",
      `    const root = ${JSON.stringify(workspaceRoot)};`,
      "    return prebuildWorkspacePackages({ root, workspace: readWorkspace(root), apps: ['nebutra'], env: process.env });",
      "  })",
      "  .catch((error) => { console.error(error); process.exit(1); });",
    ].join("\n");
    const deps = spawnSync(tsx, ["--eval", script], out);
    if (deps.status !== 0) {
      process.stderr.write("nebutra: preparing the CLI's workspace packages failed (see above).\n");
      return;
    }
    pnpm(["--filter", "nebutra", "run", "build"]);
    return;
  }
  // No preview tooling (an older project): the full build of the CLI's graph.
  pnpm(["--filter", "nebutra...", "run", "build"]);
}

if (!existsSync(entry)) {
  process.stderr.write(
    [
      `nebutra: built entry not found at ${entry}`,
      "The package has not been built yet. Run `pnpm --filter nebutra build` and retry.",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

// dist/index.js only runs main() when process.argv[1] resolves to its own path
// (isEntrypoint), so make argv identical to a direct `node dist/index.js …`.
process.argv[1] = entry;
await import(pathToFileURL(entry).href);
