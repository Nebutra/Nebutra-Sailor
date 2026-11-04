/**
 * The token model every export format serializes.
 *
 * One design language, both colour modes, one entry per CSS custom property.
 * It is assembled from the sources the runtime itself is assembled from, in the
 * same order, so an exported value is the value a page renders:
 *
 *   1. dtcg      `@nebutra/design-tokens` core → semantic → themes/<mode>, merged
 *                leaf-by-leaf, derived (border tier, spring) and named by the
 *                same functions the Style Dictionary build runs. Injected by the
 *                caller, so this package does not depend on design-tokens.
 *   2. layers    stylesheet blocks applied on top, in order — `styles.css`
 *                variables the DTCG source does not carry (fill-only), the
 *                `recipe.css` defaults, then the language's emitted skin.
 *
 * A layer's light block also applies in dark unless its dark block restates the
 * variable. That is what the cascade does: a skin's `html[data-brand]` light
 * selector out-specifies the base `.dark`, and `recipe.css` wins by order.
 *
 * Values stay CSS text. An alias is kept as an alias (`{a.b}` in the DTCG
 * source, `var(--x)` or `hsl(var(--x))` in a stylesheet) so every serializer can
 * write a reference instead of a copy.
 */

import {
  exactVar,
  functionCall,
  isHslChannels,
  looksLikeColor,
  parseColor,
  parseCubicBezier,
  parseDimension,
  parseDuration,
  parseFontFamily,
  parseFontWeight,
  parseNumber,
  parseShadow,
  splitTopLevel,
  substituteVars,
} from "./token-values";

export type TokenMode = "light" | "dark";
export const TOKEN_MODES: readonly TokenMode[] = ["light", "dark"];

/** Where a value came from. */
export type TokenOrigin = "dtcg" | "styles" | "recipe" | "language";

export type ModelTokenType =
  | "color"
  | "dimension"
  | "duration"
  | "number"
  | "fontFamily"
  | "fontWeight"
  | "cubicBezier"
  | "shadow"
  | "gradient"
  | "string";

export type ModelValue =
  /** Another token, by CSS variable name (no `--`). `css` is how it is written. */
  { kind: "alias"; target: string; css: string } | { kind: "literal"; css: string };

export interface ModelToken {
  /** Dotted path, unique in the model: `scale.neutral.1`. */
  name: string;
  path: string[];
  /** CSS custom property without `--`. */
  cssVar: string;
  type: ModelTokenType;
  /** `hsl-channels`: the variable holds `H S% L%` and is read as `hsl(var(--x))`. */
  format?: "hsl-channels";
  description?: string;
  values: Record<TokenMode, ModelValue>;
  origins: Record<TokenMode, TokenOrigin>;
}

export interface TokenModel {
  language: { id: string; name: string };
  defaultMode: TokenMode;
  tokens: ModelToken[];
}

/** A block of declarations per mode, names without `--`. */
export interface CssLayer {
  origin: Exclude<TokenOrigin, "dtcg">;
  /** Only declare variables nothing below has declared. */
  fillOnly?: boolean;
  light: Record<string, string>;
  dark: Record<string, string>;
}

export type TokenTree = { [key: string]: unknown };

export interface BuildTokenModelInput {
  language: { id: string; name: string };
  defaultMode?: TokenMode;
  /** The DTCG files, as the build merges them. */
  sources: { core: TokenTree; semantic: TokenTree; light: TokenTree; dark: TokenTree };
  /** `pathToCssVarName` from `@nebutra/design-tokens/scripts/css-var-name.mjs`. */
  cssVarName: (token: { path: string[] }) => string | null;
  /** Build preprocessors run on each merged mode tree (`deriveBorderTier`, `deriveSpring`). */
  derive?: ReadonlyArray<(tree: TokenTree) => unknown>;
  layers?: ReadonlyArray<CssLayer>;
}

// ─── stylesheet layers ───────────────────────────────────────────────────────

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//gu, "");
}

function topLevelBlocks(css: string): { selector: string; body: string }[] {
  const source = stripComments(css);
  const blocks: { selector: string; body: string }[] = [];
  let depth = 0;
  let selectorStart = 0;
  let bodyStart = 0;
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    if (c === "{") {
      if (depth === 0) bodyStart = i + 1;
      depth += 1;
    } else if (c === "}") {
      depth -= 1;
      if (depth === 0) {
        blocks.push({
          selector: source.slice(selectorStart, bodyStart - 1).trim(),
          body: source.slice(bodyStart, i),
        });
        selectorStart = i + 1;
      }
    } else if (c === ";" && depth === 0) {
      selectorStart = i + 1;
    }
  }
  return blocks;
}

/** `--name: value;` pairs of one block body, values whitespace-collapsed. */
export function declarations(body: string): [string, string][] {
  const out: [string, string][] = [];
  let depth = 0;
  let start = 0;
  const source = stripComments(body);
  for (let i = 0; i <= source.length; i += 1) {
    const c = source[i];
    if (c === "(") depth += 1;
    else if (c === ")") depth -= 1;
    if (i === source.length || (c === ";" && depth === 0)) {
      const statement = source.slice(start, i).trim();
      start = i + 1;
      const match = /^--([\w-]+)\s*:([\s\S]*)$/u.exec(statement);
      if (!match?.[1]) continue;
      const value = (match[2] ?? "")
        .replace(/\s+/gu, " ")
        .replace(/\(\s+/gu, "(")
        .replace(/\s+\)/gu, ")")
        .trim();
      out.push([match[1], value]);
    }
  }
  return out;
}

function selectorModes(selector: string): { light: boolean; dark: boolean } {
  let light = false;
  let dark = false;
  for (const item of splitTopLevel(selector, ",")) {
    const unwrapped = item.replace(/^:where\((.*)\)$/u, "$1").trim();
    if (/\.dark\b/u.test(unwrapped)) dark = true;
    else if (/^(?::root|html)(?:\[[^\]]*\])*$/u.test(unwrapped)) light = true;
  }
  return { light, dark };
}

/**
 * The custom properties a stylesheet declares at document level, per mode:
 * top-level rules on `:root` / `html` (light) and `.dark` (dark), including the
 * `:where()` and `[data-brand]` forms. At-rules and component rules are ignored.
 */
export function readModeBlocks(css: string): {
  light: Record<string, string>;
  dark: Record<string, string>;
} {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const { selector, body } of topLevelBlocks(css)) {
    if (selector.startsWith("@")) continue;
    const modes = selectorModes(selector);
    for (const [name, value] of declarations(body)) {
      if (modes.light) light[name] = value;
      if (modes.dark) dark[name] = value;
    }
  }
  return { light, dark };
}

export function cssLayer(
  origin: CssLayer["origin"],
  css: string,
  options: { fillOnly?: boolean } = {},
): CssLayer {
  return { origin, ...readModeBlocks(css), ...(options.fillOnly ? { fillOnly: true } : {}) };
}

/** A layer from `TOKEN_VALUES`-shaped data: `{ "--x": { light, dark? } }`. */
export function valuesLayer(
  origin: CssLayer["origin"],
  values: Record<string, { light?: string; dark?: string }>,
  options: { fillOnly?: boolean } = {},
): CssLayer {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const [raw, entry] of Object.entries(values)) {
    const name = raw.replace(/^--/u, "");
    if (entry.light !== undefined) light[name] = entry.light;
    if (entry.dark !== undefined) dark[name] = entry.dark;
  }
  return { origin, light, dark, ...(options.fillOnly ? { fillOnly: true } : {}) };
}

// ─── DTCG merge / walk ───────────────────────────────────────────────────────

interface Leaf {
  $value: unknown;
  $type?: string;
  $description?: string;
}

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isLeaf(node: unknown): node is Leaf {
  return typeof node === "object" && node !== null && "$value" in node;
}

/** Later wins; a leaf is replaced whole, never field-merged (as the build does). */
function mergeInto(target: TokenTree, patch: TokenTree): TokenTree {
  for (const [key, value] of Object.entries(patch)) {
    if (UNSAFE_KEYS.has(key) || (key.startsWith("$") && key !== "$type")) continue;
    const existing = target[key];
    if (isLeaf(value) || typeof value !== "object" || value === null) {
      target[key] = structuredClone(value);
    } else if (existing && typeof existing === "object" && !isLeaf(existing)) {
      mergeInto(existing as TokenTree, value as TokenTree);
    } else {
      target[key] = structuredClone(value);
    }
  }
  return target;
}

function* walk(
  node: TokenTree,
  path: string[] = [],
  inheritedType?: string,
): Generator<{ path: string[]; leaf: Leaf; type: string | undefined }> {
  const groupType = typeof node.$type === "string" ? node.$type : inheritedType;
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith("$")) continue;
    if (isLeaf(child)) {
      yield { path: [...path, key], leaf: child, type: child.$type ?? groupType };
    } else if (child && typeof child === "object") {
      yield* walk(child as TokenTree, [...path, key], groupType);
    }
  }
}

const ALIAS_RE = /^\{([^{}]+)\}$/u;

function leafAt(tree: TokenTree, dotted: string): Leaf | null {
  let node: unknown = tree;
  for (const segment of dotted.split(".")) {
    if (typeof node !== "object" || node === null) return null;
    node = (node as TokenTree)[segment];
  }
  return isLeaf(node) ? node : null;
}

function quoteFamily(name: string): string {
  return /^[a-z-]+$/iu.test(name) ? name : `"${name.replace(/"/gu, '\\"')}"`;
}

/** A DTCG `$value` written as CSS. */
function valueToCss(value: unknown, type: string | undefined): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) {
    if (type === "cubicBezier" && value.length === 4) return `cubic-bezier(${value.join(", ")})`;
    if (type === "fontFamily") return value.map((name) => quoteFamily(String(name))).join(", ");
    return null;
  }
  if (value && typeof value === "object" && "value" in value && "unit" in value) {
    const { value: amount, unit } = value as { value: unknown; unit: unknown };
    return `${String(amount)}${String(unit)}`;
  }
  return null;
}

// ─── building ────────────────────────────────────────────────────────────────

interface RawValue {
  css: string;
  origin: TokenOrigin;
  /** Set for a DTCG `{a.b}` alias whose target is the variable's owner. */
  aliasTo?: string;
}

interface RawEntry {
  cssVar: string;
  path?: string[];
  dtcgType?: string | undefined;
  description?: string | undefined;
  values: Partial<Record<TokenMode, RawValue>>;
}

function collectDtcg(input: BuildTokenModelInput, raw: Map<string, RawEntry>): void {
  const { sources, cssVarName } = input;
  for (const mode of TOKEN_MODES) {
    const merged: TokenTree = {};
    for (const tree of [sources.core, sources.semantic, sources[mode]]) mergeInto(merged, tree);
    for (const derive of input.derive ?? []) derive(merged);

    // The last declaration of a variable name wins, as in the build.
    const owner = new Map<string, string>();
    for (const { path } of walk(merged)) {
      const cssVar = cssVarName({ path });
      if (cssVar) owner.set(cssVar, path.join("."));
    }

    for (const { path, leaf, type } of walk(merged)) {
      const dotted = path.join(".");
      const cssVar = cssVarName({ path });
      if (!cssVar || owner.get(cssVar) !== dotted) continue;

      let value: RawValue | null = null;
      const authored = typeof leaf.$value === "string" ? leaf.$value.trim() : null;
      const alias = authored ? ALIAS_RE.exec(authored) : null;
      if (alias?.[1]) {
        const target = alias[1];
        const targetVar = cssVarName({ path: target.split(".") });
        if (targetVar && owner.get(targetVar) === target && leafAt(merged, target)) {
          value = { css: `var(--${targetVar})`, origin: "dtcg", aliasTo: targetVar };
        } else {
          // A build-only primitive (`color.white`) or a shadowed name: inline it.
          let current: unknown = leaf.$value;
          const seen = new Set<string>();
          while (typeof current === "string" && ALIAS_RE.test(current.trim())) {
            const next = ALIAS_RE.exec(current.trim())?.[1] ?? "";
            if (seen.has(next)) break;
            seen.add(next);
            const hop = leafAt(merged, next);
            if (!hop) break;
            current = hop.$value;
          }
          const css = valueToCss(current, type);
          if (css !== null && !ALIAS_RE.test(css.trim())) value = { css, origin: "dtcg" };
        }
      } else {
        const css = valueToCss(leaf.$value, type);
        if (css !== null) value = { css, origin: "dtcg" };
      }
      if (!value) continue;

      const entry = raw.get(cssVar) ?? { cssVar, values: {} };
      entry.path ??= path;
      entry.dtcgType ??= type;
      entry.description ??= leaf.$description;
      entry.values[mode] = value;
      raw.set(cssVar, entry);
    }
  }
}

function applyLayers(layers: ReadonlyArray<CssLayer>, raw: Map<string, RawEntry>): void {
  for (const layer of layers) {
    const names = new Set([...Object.keys(layer.light), ...Object.keys(layer.dark)]);
    const declaredBelow = new Set([...names].filter((name) => raw.has(name)));
    for (const name of names) {
      if (layer.fillOnly && declaredBelow.has(name)) continue;
      for (const mode of TOKEN_MODES) {
        const css = mode === "dark" ? (layer.dark[name] ?? layer.light[name]) : layer.light[name];
        if (css === undefined) continue;
        const entry = raw.get(name) ?? { cssVar: name, values: {} };
        entry.values[mode] = { css, origin: layer.origin };
        raw.set(name, entry);
      }
    }
  }
}

/** Resolves raw entries to var()-free CSS text, per mode, with cycle protection. */
function rawResolver(raw: Map<string, RawEntry>) {
  const cache = new Map<string, string | null>();
  const resolving = new Set<string>();
  const resolve = (name: string, mode: TokenMode): string | null => {
    const key = `${mode}:${name}`;
    if (cache.has(key)) return cache.get(key) ?? null;
    const value = raw.get(name)?.values[mode];
    if (!value || resolving.has(key)) return null;
    resolving.add(key);
    const result = substituteVars(value.css, (n) => resolve(n, mode) ?? undefined);
    resolving.delete(key);
    cache.set(key, result);
    return result;
  };
  return resolve;
}

const TAILWIND_LIKE_SHADOW = /(^|-)(shadow|elevation|ring|focus-ring)(-|$)/u;

/** The type a resolved value reads as. `hint` is the DTCG `$type` when there is one. */
function inferType(
  cssVar: string,
  path: string[] | undefined,
  hint: string | undefined,
  resolved: (string | null)[],
): ModelTokenType {
  const values = resolved.filter((value): value is string => value !== null);
  const all = (test: (value: string) => boolean) => values.length > 0 && values.every(test);
  switch (hint) {
    case "color":
    case "dimension":
    case "duration":
    case "number":
    case "fontFamily":
    case "fontWeight":
    case "cubicBezier":
    case "shadow":
    case "gradient":
      return hint;
    default:
      break;
  }
  if (values.length === 0) return looksLikeColor(cssVar) ? "color" : "string";
  if (all((value) => /^(repeating-)?(linear|radial|conic)-gradient\(/u.test(value)))
    return "gradient";
  if (all(looksLikeColor)) return "color";
  if (
    (path?.[0] === "fontWeight" || /(^|-)font-weight(-|$)/u.test(cssVar)) &&
    all((v) => parseFontWeight(v) !== null)
  ) {
    return "fontWeight";
  }
  if (all((value) => parseDimension(value) !== null)) return "dimension";
  if (all((value) => parseDuration(value) !== null)) return "duration";
  if (/(^|-)ease(-|$)/u.test(cssVar) && all((value) => parseCubicBezier(value) !== null)) {
    return "cubicBezier";
  }
  if (TAILWIND_LIKE_SHADOW.test(cssVar) && all((value) => parseShadow(value) !== null))
    return "shadow";
  if (
    (path?.[0] === "fontFamily" || /^font-(?!weight|size|feature)/u.test(cssVar)) &&
    all((v) => parseFontFamily(v) !== null)
  ) {
    return "fontFamily";
  }
  if (all((value) => parseNumber(value) !== null)) return "number";
  return "string";
}

/** `var(--x)` (any fallback) or `hsl(var(--x))` naming a declared token. */
function detectAlias(
  css: string,
  has: (name: string) => boolean,
  isChannels: (name: string) => boolean,
): string | null {
  const direct = exactVar(css);
  if (direct && has(direct.name)) return direct.name;
  const call = functionCall(css.trim());
  if (call && (call.name === "hsl" || call.name === "hsla")) {
    const inner = exactVar(call.body);
    if (inner && !inner.fallback && has(inner.name) && isChannels(inner.name)) return inner.name;
  }
  return null;
}

/** `role-canvas-fg` → `["role", "canvas-fg"]`. */
function pathForVar(cssVar: string): string[] {
  const dash = cssVar.indexOf("-");
  return dash <= 0 ? [cssVar] : [cssVar.slice(0, dash), cssVar.slice(dash + 1)];
}

/** Every token name unique, and no name both a leaf and a group. */
function assignPaths(entries: RawEntry[]): Map<string, string[]> {
  const leaves = new Set<string>();
  const groups = new Set<string>();
  const assigned = new Map<string, string[]>();
  const fits = (path: string[]) => {
    const name = path.join(".");
    if (leaves.has(name) || groups.has(name)) return false;
    for (let i = 1; i < path.length; i += 1)
      if (leaves.has(path.slice(0, i).join("."))) return false;
    return true;
  };
  const take = (cssVar: string, path: string[]) => {
    assigned.set(cssVar, path);
    leaves.add(path.join("."));
    for (let i = 1; i < path.length; i += 1) groups.add(path.slice(0, i).join("."));
  };
  // DTCG paths first: they come from a valid tree and keep their names.
  const ordered = [...entries.filter((e) => e.path), ...entries.filter((e) => !e.path)];
  for (const entry of ordered) {
    const candidates = [
      entry.path ?? pathForVar(entry.cssVar),
      [entry.cssVar],
      ["css", entry.cssVar],
    ];
    const path = candidates.find(fits) ?? ["css", `${entry.cssVar}-${assigned.size}`];
    take(entry.cssVar, path);
  }
  return assigned;
}

export function buildTokenModel(input: BuildTokenModelInput): TokenModel {
  const raw = new Map<string, RawEntry>();
  collectDtcg(input, raw);
  applyLayers(input.layers ?? [], raw);

  // A variable only one mode declares is unset in the other; the runtime never
  // does this today, and exporting half a token would invent the other half.
  const entries = [...raw.values()].filter((entry) => entry.values.light && entry.values.dark);
  const resolve = rawResolver(raw);

  const channels = new Set(
    entries
      .filter((entry) =>
        TOKEN_MODES.every((mode) => {
          const value = resolve(entry.cssVar, mode);
          return value !== null && isHslChannels(value);
        }),
      )
      .map((entry) => entry.cssVar),
  );
  const declared = new Set(entries.map((entry) => entry.cssVar));
  const paths = assignPaths(entries);

  const tokens = entries.map((entry): ModelToken => {
    const values = {} as Record<TokenMode, ModelValue>;
    const origins = {} as Record<TokenMode, TokenOrigin>;
    for (const mode of TOKEN_MODES) {
      const value = entry.values[mode] as RawValue;
      const target =
        value.aliasTo ??
        detectAlias(
          value.css,
          (name) => declared.has(name) && name !== entry.cssVar,
          (name) => channels.has(name),
        );
      values[mode] =
        target && declared.has(target)
          ? { kind: "alias", target, css: value.css }
          : { kind: "literal", css: value.css };
      origins[mode] = value.origin;
    }
    const resolved = TOKEN_MODES.map((mode) => resolve(entry.cssVar, mode));
    const isChannels = channels.has(entry.cssVar);
    const path = paths.get(entry.cssVar) ?? [entry.cssVar];
    return {
      name: path.join("."),
      path,
      cssVar: entry.cssVar,
      type: isChannels ? "color" : inferType(entry.cssVar, entry.path, entry.dtcgType, resolved),
      ...(isChannels ? { format: "hsl-channels" as const } : {}),
      ...(entry.description ? { description: entry.description } : {}),
      values,
      origins,
    };
  });

  // An alias takes its target's type when its own source said nothing better.
  const byVar = new Map(tokens.map((token) => [token.cssVar, token]));
  for (const token of tokens) {
    if (token.type !== "string") continue;
    const target =
      token.values.light.kind === "alias" ? byVar.get(token.values.light.target) : undefined;
    if (target && target.type !== "string") token.type = target.type;
  }

  return {
    language: input.language,
    defaultMode: input.defaultMode ?? "light",
    tokens,
  };
}

// ─── reading the model ───────────────────────────────────────────────────────

export interface TokenModelIndex {
  byVar: Map<string, ModelToken>;
  byName: Map<string, ModelToken>;
  /** var()-free CSS of a token in a mode, or null when a reference cannot resolve. */
  resolve(cssVar: string, mode: TokenMode): string | null;
  /**
   * True when the token is the same in both modes: identical CSS text, and any
   * token it references is itself mode-invariant.
   */
  invariant(cssVar: string): boolean;
}

const INDEX_CACHE = new WeakMap<TokenModel, TokenModelIndex>();

export function indexTokenModel(model: TokenModel): TokenModelIndex {
  const cached = INDEX_CACHE.get(model);
  if (cached) return cached;
  const byVar = new Map(model.tokens.map((token) => [token.cssVar, token]));
  const byName = new Map(model.tokens.map((token) => [token.name, token]));
  const resolved = new Map<string, string | null>();
  const resolving = new Set<string>();
  const resolve = (cssVar: string, mode: TokenMode): string | null => {
    const key = `${mode}:${cssVar}`;
    if (resolved.has(key)) return resolved.get(key) ?? null;
    const token = byVar.get(cssVar);
    if (!token || resolving.has(key)) return null;
    resolving.add(key);
    const result = substituteVars(
      token.values[mode].css,
      (name) => resolve(name, mode) ?? undefined,
    );
    resolving.delete(key);
    resolved.set(key, result);
    return result;
  };
  const invariantCache = new Map<string, boolean>();
  const invariant = (cssVar: string, seen = new Set<string>()): boolean => {
    const known = invariantCache.get(cssVar);
    if (known !== undefined) return known;
    const token = byVar.get(cssVar);
    if (!token || seen.has(cssVar)) return true;
    seen.add(cssVar);
    const sameText = token.values.light.css === token.values.dark.css;
    const refs = [...token.values.light.css.matchAll(/var\(\s*--([\w-]+)/gu)].map(
      (m) => m[1] ?? "",
    );
    const result = sameText && refs.every((name) => invariant(name, seen));
    invariantCache.set(cssVar, result);
    return result;
  };
  const index: TokenModelIndex = {
    byVar,
    byName,
    resolve,
    invariant: (cssVar) => invariant(cssVar),
  };
  INDEX_CACHE.set(model, index);
  return index;
}

/** The colour of a token in a mode, evaluated; null when it cannot be. */
export function tokenColor(model: TokenModel, cssVar: string, mode: TokenMode) {
  const css = indexTokenModel(model).resolve(cssVar, mode);
  return css === null ? null : parseColor(css);
}
