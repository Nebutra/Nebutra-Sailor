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

/**
 * Calibrated TradingView Electric Blue brand signal tokens (WCAG 2.2 AA verified on Pro light & dark):
 * - accent `#2962FF` (4.90:1 on #FFFFFF, 3.70:1 on #151619, 4.90:1 white ink on #2962FF)
 * - accentTextLight `#1E53E5` (6.21:1 on #FFFFFF)
 * - accentTextDark `#5B8CFF` (5.66:1 on #151619)
 */
export const BRAND_SIGNAL_TOKENS = {
  accent: "#2962FF",
  accentTextLight: "#1E53E5",
  accentTextDark: "#5B8CFF",
};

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
  const foundation = tokenFile(source, "foundation.css")
    .replace(/(--klc-brand-accent\s*:\s*)[^;]+;/, `$1${BRAND_SIGNAL_TOKENS.accent};`)
    .replace(
      /(\[data-theme='light'\]\s*\{[^}]*--klc-brand-accent-text\s*:\s*)[^;]+;/s,
      `$1${BRAND_SIGNAL_TOKENS.accentTextLight};`,
    )
    .replace(
      /(\[data-theme='dark'\]\s*\{[^}]*--klc-brand-accent-text\s*:\s*)[^;]+;/s,
      `$1${BRAND_SIGNAL_TOKENS.accentTextDark};`,
    );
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

const BOOT_ROOT_TOKENS = [
  "--klc-brand-accent",
  "--klc-radius-sm",
  "--klc-radius-md",
  "--klc-radius-lg",
  "--klc-motion-ease-out",
  "--klc-motion-dur-fast",
  "--klc-motion-dur-base",
  "--klc-motion-loader-delay",
];

const BOOT_MODE_TOKENS = [
  "--klc-color-ui-background",
  "--klc-color-ui-surface",
  "--klc-color-ui-card",
  "--klc-color-ui-control-background",
  "--klc-color-ui-hover",
  "--klc-color-ui-border",
  "--klc-color-ui-border-strong",
  "--klc-color-ui-text",
  "--klc-color-ui-text-soft",
  "--klc-color-ui-muted",
  "--klc-color-ui-accent",
  "--klc-color-ui-accent-strong",
  "--klc-color-ui-focus",
  "--klc-color-ui-on-accent",
  "--klc-color-ui-danger",
  "--klc-color-ui-danger-background",
  "--klc-color-ui-danger-border",
  "--klc-color-ui-danger-text",
  "--klc-color-grid-major",
];

const BOOT_ELEVATION_TOKENS = ["--klc-elevation-1", "--klc-elevation-2", "--klc-brand-accent-text"];

function pickDeclarations(vars, names, indent = "  ") {
  return names
    .map((name) => {
      const value = vars.get(name);
      if (!value) throw new Error(`KCQ boot token missing: ${name}`);
      return `${indent}${name}: ${value};`;
    })
    .join("\n");
}

/**
 * Critical inline CSS for index.html: resolves the pinned Pro light/dark UI tokens and workstation
 * shell geometry before any JS or external stylesheet arrives, eliminating white-flash FOUC.
 */
export function buildBootStyleCss(source, preset = DEFAULT_PRESET) {
  const foundation = tokenFile(source, "foundation.css");
  const rootVars = new Map([
    ...readVars(foundation),
    ["--klc-brand-accent", BRAND_SIGNAL_TOKENS.accent],
  ]);
  const lightVars = new Map([
    ...readVars(tokenFile(source, `theme.${preset}.light.css`)),
    ...readVars(foundation, "[data-theme='light']"),
    ["--klc-brand-accent-text", BRAND_SIGNAL_TOKENS.accentTextLight],
  ]);
  const darkVars = new Map([
    ...readVars(tokenFile(source, `theme.${preset}.dark.css`)),
    ...readVars(foundation, "[data-theme='dark']"),
    ["--klc-brand-accent-text", BRAND_SIGNAL_TOKENS.accentTextDark],
  ]);
  const modeTokens = [...BOOT_MODE_TOKENS, ...BOOT_ELEVATION_TOKENS];
  return [
    `:root {\n${pickDeclarations(rootVars, BOOT_ROOT_TOKENS)}\n}`,
    `:root, [data-theme='light'] {\n  color-scheme: light;\n${pickDeclarations(lightVars, modeTokens)}\n}`,
    `[data-theme='dark'] {\n  color-scheme: dark;\n${pickDeclarations(darkVars, modeTokens)}\n}`,
    `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n    color-scheme: dark;\n${pickDeclarations(darkVars, modeTokens, "    ")}\n  }\n}`,
    `html, body, #app { margin: 0; width: 100%; height: 100%; }`,
    `body { background: var(--klc-color-ui-background); color: var(--klc-color-ui-text); font-family: "KCQ Geist", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; -webkit-font-smoothing: antialiased; }`,
    `.boot-shell { height: 100dvh; display: flex; flex-direction: column; background: var(--klc-color-ui-background); color: var(--klc-color-ui-text); overflow: hidden; user-select: none; }`,
    `.boot-bar { height: 40px; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 10px; background: var(--klc-color-ui-surface); border-bottom: 1px solid var(--klc-color-ui-border); box-sizing: border-box; }`,
    `[data-kcq-route='profile'] .boot-bar { height: 48px; }`,
    `.boot-bar-group { display: flex; align-items: center; gap: 10px; }`,
    `[data-kcq-route='profile'] .boot-bar-group { display: none; }`,
    `.boot-bone { display: inline-block; flex: none; height: 10px; border-radius: 3px; background: color-mix(in oklab, var(--klc-color-ui-text) 6%, transparent); }`,
    `.boot-bone--avatar { width: 20px; height: 20px; border-radius: 9999px; }`,
    `.boot-bone--w36 { width: 36px; }`,
    `.boot-bone--w44 { width: 44px; }`,
    `.boot-bone--w48 { width: 48px; }`,
    `.boot-bone--w56 { width: 56px; }`,
    `.boot-bone--icon { width: 14px; height: 14px; border-radius: 4px; }`,
    `.boot-bone--tool { width: 15px; height: 15px; border-radius: 4px; }`,
    `.boot-divider { width: 1px; height: 14px; background: var(--klc-color-ui-border); }`,
    `.boot-body { flex: 1; min-height: 0; display: flex; }`,
    `.boot-rail { width: 52px; flex: none; display: flex; flex-direction: column; align-items: center; gap: 13px; padding: 12px 0; background: var(--klc-color-ui-surface); border-right: 1px solid var(--klc-color-ui-border); box-sizing: border-box; }`,
    `.boot-rail-rule { width: 18px; height: 1px; background: var(--klc-color-ui-border); }`,
    `.boot-axis { width: 58px; flex: none; border-left: 1px solid var(--klc-color-ui-border); box-sizing: border-box; }`,
    `[data-kcq-route='profile'] .boot-rail, [data-kcq-route='profile'] .boot-axis { display: none; }`,
    `@media (max-width: 768px), (max-height: 640px) { .boot-rail { width: 50px; } }`,
    `@media (max-width: 640px) { .boot-hide-sm, .boot-axis { display: none; } }`,
    `@media (max-width: 420px) { .boot-rail { display: none; } }`,
    `.boot-stage { position: relative; flex: 1; min-width: 0; overflow: hidden; }`,
    `.boot-center { position: absolute; top: 45%; left: 50%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; opacity: 0; animation: kcq-boot-in var(--klc-motion-dur-base, 200ms) var(--klc-motion-ease-out, cubic-bezier(0.23, 1, 0.32, 1)) 120ms forwards; }`,
    `.kcq-matrix { width: 42px; height: 42px; display: block; overflow: visible; }`,
    `.kcq-matrix-ground { fill: color-mix(in oklab, var(--klc-color-ui-text) 11%, transparent); }`,
    `.kcq-matrix-band { fill: color-mix(in oklab, var(--klc-color-ui-text) 20%, var(--klc-color-ui-background)); animation: kcq-matrix-wave 1.55s cubic-bezier(0.4, 0, 0.2, 1) infinite; animation-delay: calc(var(--band, 0) * 95ms); }`,
    `.boot-status { margin: 0; white-space: nowrap; font-size: 13px; line-height: 18px; font-weight: 500; letter-spacing: 0.005em; color: var(--klc-color-ui-muted); }`,
    `.kcq-label-shimmer { color: transparent; background: linear-gradient(90deg, var(--klc-color-ui-muted) 0%, var(--klc-color-ui-muted) 38%, var(--klc-color-ui-text) 50%, var(--klc-color-ui-muted) 62%, var(--klc-color-ui-muted) 100%) 0 0 / 260% 100%; -webkit-background-clip: text; background-clip: text; animation: kcq-label-shimmer 1.75s linear infinite; }`,
    `@keyframes kcq-boot-in { from { opacity: 0; } to { opacity: 1; } }`,
    `@keyframes kcq-matrix-wave { 0%, 100% { fill: color-mix(in oklab, var(--klc-color-ui-text) 20%, var(--klc-color-ui-background)); } 32%, 56% { fill: var(--klc-brand-accent); } }`,
    `@keyframes kcq-label-shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }`,
    `@media (prefers-reduced-motion: reduce) { .boot-center { opacity: 1; animation: none; } .kcq-matrix-band { animation: none; fill: var(--klc-brand-accent); } .kcq-label-shimmer { animation: none; background: none; color: var(--klc-color-ui-muted); } }`,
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
  const workbench = JSON.parse(readFileSync(resolve(source, "packages/vue/package.json"), "utf8"));
  if (!workbench.version) throw new Error("Missing KCQ workbench version");
  // 根目录许可不能代表含脚本运行时的 Vue 发布包。
  if (!corePackage.license || !workbench.license) throw new Error("Missing KCQ package license");
  const blob = (file) => `${pin.repository.replace(/\.git$/, "")}/blob/${pin.commit}/${file}`;

  return {
    commit: pin.commit,
    repository: pin.repository.replace(/\.git$/, ""),
    upstream: pin.upstreamRepository.replace(/\.git$/, ""),
    version: workbench.version,
    license: corePackage.license,
    workbench: {
      name: workbench.name,
      license: workbench.license,
      vue: workbench.peerDependencies.vue,
      node: workbench.engines.node,
      href: blob("packages/vue/LICENSE"),
    },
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
