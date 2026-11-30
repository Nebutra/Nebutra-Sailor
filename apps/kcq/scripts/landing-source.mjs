/**
 * Build-time reads of the pinned KCQ chart source for the public pages. Nothing here is typed by
 * hand: tokens, preset palettes and the proof-strip facts all come from the checkout that
 * chart-source.json pins, so a number on /home is only ever what that commit contains.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const DEFAULT_PRESET = "pro";
export const PRESET_ORDER = ["pro", "exchange", "terminal", "zen", "quant"];
export const MODES = ["light", "dark"];

const TOKEN_DIR = "packages/core/design-tokens/css";

/** `--name: value;` pairs of the first block whose selector matches. */
export function readVars(css, selector = ":root") {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  if (!block) throw new Error(`No ${selector} block in token CSS`);
  const vars = new Map();
  for (const match of block[1].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    vars.set(match[1], match[2].trim());
  }
  return vars;
}

/**
 * Indicator, drawing-tool and legacy groups only the chart canvas reads (it resolves them from its
 * own theme objects); the page ships the interface, candle and foundation groups.
 */
const CANVAS_ONLY =
  /^--klc-(?:color-(?:ma|boll|macd|rsi|cci|kdj|mom|wmsr|kst|expma|ene|ichimoku|fib|gmma|pivot|structure|zones|volume-price|palette|heatmap|footprint|volume-profile|avwap|mtf|time-share|alert|agent|reference-line|tag-bg|label|last-price-label|selection|tooltip|performance|volume)-|spacing-|typography-|motion-duration-|motion-easing-)/;

function declarations(vars) {
  return [...vars]
    .filter(([name]) => !CANVAS_ONLY.test(name))
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n");
}

function tokenFile(source, name) {
  const path = resolve(source, TOKEN_DIR, name);
  if (!existsSync(path)) {
    throw new Error(`KCQ tokens missing: ${path}. Pin a chart commit with design tokens v2.`);
  }
  return readFileSync(path, "utf8");
}

/**
 * One stylesheet: the generated foundation, then the default preset per mode. `data-theme` is set
 * before first paint by the theme-init script; without JS the system preference still applies.
 */
export function buildTokensCss(source, preset = DEFAULT_PRESET) {
  const foundation = tokenFile(source, "foundation.css");
  const light = readVars(tokenFile(source, `theme.${preset}.light.css`));
  const dark = readVars(tokenFile(source, `theme.${preset}.dark.css`));
  const lightMode = readVars(foundation, "[data-theme='light']");
  const darkMode = readVars(foundation, "[data-theme='dark']");
  return [
    `/* Generated from ${TOKEN_DIR} (preset ${preset}) by apps/kcq/scripts/landing-source.mjs. */`,
    foundation.replace(/^\/\*.*\*\/\n/, ""),
    `:root,\n[data-theme='light'] {\n  color-scheme: light;\n${declarations(light)}\n}`,
    `[data-theme='dark'] {\n  color-scheme: dark;\n${declarations(dark)}\n}`,
    `:root:not([data-theme]) {\n${declarations(lightMode)}\n}`,
    `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n    color-scheme: dark;\n${declarations(
      new Map([...dark, ...darkMode]),
    ).replace(/^/gm, "  ")}\n  }\n}`,
    "",
  ].join("\n");
}

const PREVIEW_KEYS = {
  background: "--klc-color-chart-background",
  surface: "--klc-color-ui-surface",
  grid: "--klc-color-grid-major",
  axis: "--klc-color-axis-text",
  text: "--klc-color-ui-text",
  muted: "--klc-color-ui-muted",
  border: "--klc-color-ui-border",
  up: "--klc-color-candle-up-body",
  down: "--klc-color-candle-down-body",
};

/** The colours a preset preview needs, per preset and mode, straight from the generated CSS. */
export function readPresetPalettes(source) {
  const foundation = tokenFile(source, "foundation.css");
  const accent = readVars(foundation).get("--klc-brand-accent");
  const palettes = {};
  for (const preset of PRESET_ORDER) {
    palettes[preset] = {};
    for (const mode of MODES) {
      const vars = readVars(tokenFile(source, `theme.${preset}.${mode}.css`));
      const palette = { accent };
      for (const [key, name] of Object.entries(PREVIEW_KEYS)) {
        const value = vars.get(name);
        if (!value) throw new Error(`theme.${preset}.${mode}.css lacks ${name}`);
        palette[key] = value;
      }
      palettes[preset][mode] = palette;
    }
  }
  return palettes;
}

/**
 * Proof-strip facts. Each carries the file it was counted from, so the page links the reader to
 * the exact line of evidence at the pinned commit.
 */
export async function readFacts(source, pin) {
  const core = resolve(source, "packages/core");
  const load = (path) => import(pathToFileURL(resolve(core, "dist", path)).href);
  const [{ CHART_TOOL_METADATA: tools }, { AGENT_DRAWING_KINDS: drawingKinds }] = await Promise.all(
    [load("features/agent/tools/index.js"), load("engine/drawing/index.js")],
  );
  if (!tools.length) throw new Error("No tools in the pinned chart catalog");

  const hostFile = "packages/core/src/rendering/render/rendererHost.ts";
  const agentFile = "packages/core/src/features/agent/tools/impl/catalog.ts";
  const backendUnion = readFileSync(resolve(source, hostFile), "utf8").match(
    /export type RendererBackend = ([^\n]+)/,
  );
  const backends = backendUnion
    ? [...backendUnion[1].matchAll(/'([a-z0-9]+)'/g)].map((m) => m[1])
    : [];
  if (backends.length === 0) throw new Error(`RendererBackend union not found in ${hostFile}`);

  const bindings = [
    ["Vue", "packages/vue/package.json"],
    ["React", "packages/react/package.json"],
    ["Angular", "packages/angular/package.json"],
    ["Web Component", "packages/web-component/package.json"],
  ].filter(([, file]) => existsSync(resolve(source, file)));

  const presets = readdirSync(resolve(source, TOKEN_DIR)).filter((f) =>
    /^theme\.[a-z]+\.dark\.css$/.test(f),
  );
  const corePackage = JSON.parse(readFileSync(resolve(core, "package.json"), "utf8"));
  const rootPackage = JSON.parse(readFileSync(resolve(source, "package.json"), "utf8"));
  const blob = (file) => `${pin.repository.replace(/\.git$/, "")}/blob/${pin.commit}/${file}`;

  return {
    commit: pin.commit,
    repository: pin.repository.replace(/\.git$/, ""),
    upstream: pin.upstreamRepository.replace(/\.git$/, ""),
    version: corePackage.version,
    license: rootPackage.license ?? corePackage.license,
    tools: {
      count: tools.length,
      names: tools.map((t) => t.name),
      /** The documented safety classification corresponds to the runtime effect. */
      safety: Object.fromEntries(
        tools.map((t) => [t.name, t.effect === "read" ? "read-only" : "destructive"]),
      ),
      href: blob(agentFile),
    },
    backends: { names: backends, href: blob(hostFile) },
    drawingKinds: {
      count: drawingKinds.length,
      href: blob("packages/core/src/engine/drawing/model/impl/drawingKindSpecs.ts"),
    },
    bindings: { names: bindings.map(([name]) => name), href: blob("README.md") },
    presets: { count: presets.length, href: blob(TOKEN_DIR) },
    license_href: blob("LICENSE"),
  };
}
