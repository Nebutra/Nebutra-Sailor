#!/usr/bin/env node
/**
 * Renders every Open in StackBlitz candidate on the published packages, for
 * the second half of the gate (see `src/lib/stackblitz-examples.ts`).
 *
 * A snippet whose names all resolve can still throw in a fresh app: a part of
 * a compound component shown on its own has no root to read context from.
 * Only running it says so. This script builds each candidate's project with
 * the same `stackblitzProject` the page posts, installs the template once into
 * a scratch directory, starts that project's own Vite dev server, and opens
 * each example in system Chrome. A project passes when it renders something
 * and logs no error, no warning, and no failed request. The hashes of the
 * passing projects are what the page checks; any edit to a snippet, the
 * template or the versions changes the hash and hides the button until this
 * runs again.
 *
 * The scratch directory holds an npm install of the published packages and
 * their dependencies (over a gigabyte); keep it outside the repo and reuse it.
 * Run after `stackblitz-published.mjs`, and commit the JSON it writes:
 *   node apps/design/scripts/stackblitz-render.mjs <scratch-dir>                 # print JSON
 *   node apps/design/scripts/stackblitz-render.mjs <scratch-dir> --write <path>  # path from repo root
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { format } from "node:util";
import { chromium } from "playwright";
import { createServer } from "vite";

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = resolve(APP, "../..");

const scratch =
  process.argv[2] && !process.argv[2].startsWith("--") ? resolve(process.argv[2]) : null;
if (!scratch) {
  process.stderr.write("stackblitz-render: pass a scratch directory outside the repo\n");
  process.exit(2);
}
if (scratch.startsWith(`${ROOT}/`)) {
  process.stderr.write("stackblitz-render: the scratch directory must be outside the repo\n");
  process.exit(2);
}

// The page's modules are TypeScript with the app's alias, so they load through
// Vite's SSR loader the way mcp-catalog.mjs loads the catalog.
const loader = await createServer({
  configFile: false,
  root: APP,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  resolve: { alias: { "@": join(APP, "src") } },
  ssr: { noExternal: [/^@nebutra\//u] },
});

let versions;
let projects;
try {
  const { COMPONENTS } = await loader.ssrLoadModule(join(APP, "src/lib/components/registry.ts"));
  const { PUBLISHED, stackblitzCandidates } = await loader.ssrLoadModule(
    join(APP, "src/lib/stackblitz-examples.ts"),
  );
  const { publishedVersions } = await loader.ssrLoadModule(join(APP, "src/lib/stackblitz-gate.ts"));
  const { stackblitzProject } = await loader.ssrLoadModule(join(APP, "src/lib/stackblitz.ts"));
  versions = publishedVersions(PUBLISHED);
  projects = COMPONENTS.flatMap((entry) => stackblitzCandidates(entry).candidates).map(
    (candidate) => ({
      key: candidate.key,
      hash: candidate.hash,
      files: stackblitzProject({ ...candidate.input, versions }).files,
    }),
  );
} finally {
  await loader.close();
}
if (projects.length === 0) {
  process.stderr.write("stackblitz-render: no example passes the static gate\n");
  process.exit(1);
}

// Between examples only the app, the page title and the package name change.
// The rest is written once, and the check refuses to run if that ever stops
// being true, since the server would then be serving another project.
const PER_EXAMPLE = new Set(["src/App.tsx", "index.html", "package.json"]);
const [first] = projects;
for (const project of projects) {
  for (const [path, content] of Object.entries(project.files)) {
    if (!PER_EXAMPLE.has(path) && first.files[path] !== content) {
      throw new Error(`stackblitz-render: ${project.key} has its own ${path}`);
    }
  }
  const { name: _name, ...manifest } = JSON.parse(project.files["package.json"]);
  const { name: _first, ...firstManifest } = JSON.parse(first.files["package.json"]);
  if (JSON.stringify(manifest) !== JSON.stringify(firstManifest)) {
    throw new Error(`stackblitz-render: ${project.key} installs other packages`);
  }
}

const write = (files, paths) => {
  for (const path of paths) {
    mkdirSync(dirname(join(scratch, path)), { recursive: true });
    writeFileSync(join(scratch, path), files[path]);
  }
};
mkdirSync(scratch, { recursive: true });
write(first.files, Object.keys(first.files));
execFileSync("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], {
  cwd: scratch,
  stdio: ["ignore", "inherit", "inherit"],
});

// The project's own Vite, with the project's own config.
const viteManifest = JSON.parse(
  readFileSync(join(scratch, "node_modules/vite/package.json"), "utf8"),
);
const viteEntry = viteManifest.exports["."].import ?? viteManifest.exports["."];
const projectVite = await import(pathToFileURL(join(scratch, "node_modules/vite", viteEntry)).href);
const server = await projectVite.createServer({
  root: scratch,
  configFile: join(scratch, "vite.config.ts"),
  logLevel: "error",
  server: { port: 0, strictPort: false },
});
await server.listen();
const origin = server.resolvedUrls.local[0].replace(/\/$/u, "");
const browser = await chromium.launch({ channel: "chrome" });

const examples = {};
const failed = {};
try {
  for (const project of projects) {
    write(project.files, ["src/App.tsx", "index.html"]);
    // Drop every cached transform so the page cannot be served the last app.
    server.moduleGraph.invalidateAll();
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
    const problems = [];
    const pending = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() !== "error" && message.type() !== "warning") return;
      // React logs a format string and its arguments; fill them in.
      pending.push(
        Promise.all(message.args().map((arg) => arg.jsonValue().catch(() => String(arg))))
          .then((args) => (args.length > 0 ? format(...args) : message.text()))
          .catch(() => message.text())
          .then((text) => problems.push(text)),
      );
    });
    page.on("response", (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    await page.goto(`${origin}/`, { waitUntil: "networkidle", timeout: 180000 });
    await page.waitForTimeout(500);
    const rendered = await page.evaluate(
      () => (document.querySelector("main")?.childElementCount ?? 0) > 0,
    );
    await Promise.all(pending);
    if (!rendered) problems.push("rendered nothing");
    if (problems.length === 0) examples[project.key] = project.hash;
    else failed[project.key] = problems[0].split("\n")[0].trim().slice(0, 200);
    process.stderr.write(`${problems.length === 0 ? "ok  " : "fail"} ${project.key}\n`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}

const sorted = (record) =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
const json = `${JSON.stringify(
  {
    checked: new Date().toISOString().slice(0, 10),
    versions,
    examples: sorted(examples),
    failed: sorted(failed),
  },
  null,
  2,
)}\n`;

const flag = process.argv.indexOf("--write");
if (flag === -1) {
  process.stdout.write(json);
} else {
  const path = process.argv[flag + 1];
  if (!path) {
    process.stderr.write("stackblitz-render: --write needs a path (relative to the repo root)\n");
    process.exit(2);
  }
  writeFileSync(resolve(ROOT, path), json);
  // The repo's JSON is Biome-formatted; match it so a re-run diffs on content only.
  execFileSync(join(ROOT, "node_modules/.bin/biome"), ["format", "--write", resolve(ROOT, path)], {
    stdio: "ignore",
  });
  process.stdout.write(
    `stackblitz-render: ${Object.keys(examples).length} rendered, ${Object.keys(failed).length} failed -> ${path}\n`,
  );
}
