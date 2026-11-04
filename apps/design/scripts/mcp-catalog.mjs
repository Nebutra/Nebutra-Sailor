#!/usr/bin/env node
/**
 * The MCP server's build-time snapshot.
 *
 * `src/lib/mcp/catalog.ts` assembles everything the /mcp tools answer with
 * from the modules the site renders. Part of that reads the repo at a depth a
 * standalone server does not have — the component API is the TypeScript
 * checker run over the ui source and its dependencies' type declarations — so
 * production does not build it per request. It reads this snapshot instead,
 * written here in `prebuild` from the same function `next dev` calls live.
 *
 * The module graph is TypeScript with the app's `@/` alias and workspace
 * packages that export source, so it is loaded through Vite's SSR loader (the
 * runtime vitest uses for the same files) rather than plain node. Output is
 * deterministic, so the file changes only when the content does.
 *
 * Usage:
 *   node apps/design/scripts/mcp-catalog.mjs                  # print JSON
 *   node apps/design/scripts/mcp-catalog.mjs --write <path>   # path from repo root
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = resolve(APP, "../..");

const server = await createServer({
  configFile: false,
  root: APP,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  resolve: { alias: { "@": join(APP, "src") } },
  ssr: { noExternal: [/^@nebutra\//u] },
});

let catalog;
try {
  const mod = await server.ssrLoadModule(join(APP, "src/lib/mcp/catalog.ts"));
  catalog = mod.buildCatalog();
} finally {
  await server.close();
}

const json = `${JSON.stringify(catalog)}\n`;
const flag = process.argv.indexOf("--write");
if (flag === -1) {
  process.stdout.write(json);
} else {
  const target = process.argv[flag + 1];
  if (!target) {
    process.stderr.write("mcp-catalog: --write needs a path (relative to the repo root)\n");
    process.exit(2);
  }
  const path = resolve(ROOT, target);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, json);
  process.stdout.write(
    `mcp-catalog: ${catalog.components.length} components, ${catalog.patterns.length} patterns, ${catalog.languages.entries.length} languages, ${catalog.icons.entries.length} icons, ${Math.round(json.length / 1024)} KiB -> ${target}\n`,
  );
}
