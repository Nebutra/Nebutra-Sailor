/**
 * Builds the plugin into dist/:
 *
 *   code.js        the main thread (src/code.ts), one IIFE for Figma's sandbox
 *   ui.html        the window: ui.html with its script, ui.css and the token
 *                  values it uses inlined (Figma loads one HTML string)
 *   manifest.json  pointing at the two, with the brand's design origin
 *
 * Import dist/manifest.json in Figma (Plugins > Development > Import plugin
 * from manifest). No watch mode: rebuild and run the plugin again.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { brandFacts, DEV_ORIGIN, pluginManifest } from "./manifest.mjs";
import { UI_TOKENS, uiTokenCss } from "./token-css.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const require = createRequire(import.meta.url);

function inject(html, marker, content) {
  if (!html.includes(marker)) throw new Error(`src/ui/ui.html has no ${marker}`);
  // A function, so `$&` and friends in minified code are not read as replacement patterns.
  return html.replace(marker, () => content);
}

const facts = await brandFacts();
const define = {
  __DESIGN_ORIGIN__: JSON.stringify(facts.designOrigin),
  __DEV_ORIGIN__: JSON.stringify(DEV_ORIGIN),
};

await mkdir(DIST, { recursive: true });

await build({
  entryPoints: [join(ROOT, "src/code.ts")],
  outfile: join(DIST, "code.js"),
  bundle: true,
  format: "iife",
  // Figma's main-thread sandbox; newer syntax is lowered.
  target: "es2017",
  define,
  legalComments: "none",
  logLevel: "warning",
});

const ui = await build({
  entryPoints: [join(ROOT, "src/ui/ui.ts")],
  bundle: true,
  format: "iife",
  target: "es2020",
  minify: true,
  write: false,
  define,
  legalComments: "none",
  logLevel: "warning",
});
const script = (ui.outputFiles[0]?.text ?? "").replace(/<\/script/giu, "<\\/script");
const tokens = uiTokenCss(
  await readFile(require.resolve("@nebutra/tokens/styles.css"), "utf8"),
  UI_TOKENS,
);
const css = await readFile(join(ROOT, "src/ui/ui.css"), "utf8");
let html = await readFile(join(ROOT, "src/ui/ui.html"), "utf8");
html = inject(html, "<!-- build:styles -->", `<style>\n${tokens}${css}</style>`);
html = inject(html, "<!-- build:script -->", `<script>${script}</script>`);
await writeFile(join(DIST, "ui.html"), html);

await writeFile(join(DIST, "manifest.json"), `${JSON.stringify(pluginManifest(facts), null, 2)}\n`);

for (const file of ["code.js", "ui.html", "manifest.json"]) {
  const size = (await readFile(join(DIST, file))).length;
  process.stdout.write(
    `${relative(process.cwd(), join(DIST, file))}  ${(size / 1024).toFixed(1)} kB\n`,
  );
}
