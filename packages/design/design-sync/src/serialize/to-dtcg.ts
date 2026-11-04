/**
 * Token model → W3C Design Tokens (DTCG 2025.10, the Community Group's stable
 * format: https://www.designtokens.org/tr/2025.10/format/).
 *
 * Two shapes:
 *   - {@link toDtcgTokens}: one mode as a plain token file.
 *   - {@link toDtcgResolver}: both modes as a Resolver Module document — a
 *     `base` set for tokens with one value everywhere, and a `mode` modifier
 *     whose `light` / `dark` contexts carry the rest. Token sources are inline,
 *     so the document is self-contained.
 *
 * Aliases stay aliases (`{scale.neutral.1}`). Colours keep their authored space
 * (srgb, hsl, oklch, oklab) with a hex fallback; a color-mix() is evaluated to
 * srgb and the original CSS kept under `$extensions["com.nebutra"].css`.
 *
 * DTCG has no type for free-form CSS (gradients with angles, `linear()`
 * easings, `em` lengths, shorthands). Those tokens are left out and listed,
 * with a reason, under `$extensions["com.nebutra"].skipped` — never coerced.
 */

import {
  indexTokenModel,
  type ModelToken,
  type ModelTokenType,
  TOKEN_MODES,
  type TokenMode,
  type TokenModel,
} from "./token-model";
import {
  type ParsedColor,
  parseColor,
  parseCubicBezier,
  parseDimension,
  parseDuration,
  parseFontFamily,
  parseFontWeight,
  parseNumber,
  parseShadow,
  rgbaToHex,
  round,
  toRgba,
} from "./token-values";

export const DTCG_FORMAT_SCHEMA = "https://www.designtokens.org/schemas/2025.10/format.json";
export const DTCG_RESOLVER_SCHEMA = "https://www.designtokens.org/schemas/2025.10/resolver.json";
export const DTCG_RESOLVER_VERSION = "2025.10";
/** Vendor namespace for `$extensions`. */
export const NEBUTRA_EXTENSION = "com.nebutra";

export interface DtcgColor {
  colorSpace: ParsedColor["space"];
  components: [number, number, number];
  alpha?: number;
  hex: string;
}

export interface DtcgDimension {
  value: number;
  unit: "px" | "rem";
}

export interface DtcgToken {
  $type: string;
  $value: unknown;
  $description?: string;
  $extensions?: Record<string, unknown>;
}

export interface DtcgTree {
  [key: string]: unknown;
}

export interface SkippedToken {
  cssVar: string;
  name: string;
  type: ModelTokenType;
  /** One fixed sentence per kind of failure, so skipped tokens group by it. */
  reason: string;
  /** The resolved CSS the format could not hold, when the value was the problem. */
  css?: string;
}

export interface DtcgResolverDocument {
  $schema: string;
  name: string;
  version: typeof DTCG_RESOLVER_VERSION;
  description: string;
  sets: Record<
    string,
    { description?: string; sources: DtcgTree[]; $extensions?: Record<string, unknown> }
  >;
  modifiers: Record<
    string,
    {
      description?: string;
      contexts: Record<string, DtcgTree[]>;
      default?: string;
      $extensions?: Record<string, unknown>;
    }
  >;
  resolutionOrder: { $ref: string }[];
}

// ─── value encoding ──────────────────────────────────────────────────────────

export function dtcgColor(color: ParsedColor): DtcgColor {
  const rgba = toRgba(color);
  const hex = rgbaToHex(rgba);
  const alpha = color.alpha < 1 ? { alpha: round(color.alpha) } : {};
  if (color.mixed) {
    const clipped = [rgba.r, rgba.g, rgba.b].map((c) => round(Math.min(1, Math.max(0, c)))) as [
      number,
      number,
      number,
    ];
    return { colorSpace: "srgb", components: clipped, ...alpha, hex };
  }
  const digits = color.space === "hsl" ? 2 : 4;
  const components = color.components.map((c) => round(c, digits)) as [number, number, number];
  return { colorSpace: color.space, components, ...alpha, hex };
}

function dimension(css: string): DtcgDimension | null {
  const parsed = parseDimension(css);
  return parsed ? { value: round(parsed.value), unit: parsed.unit } : null;
}

type Encoded = { value: unknown; computed?: boolean } | { skip: string; css?: string };

const SKIP_REASON: Partial<Record<ModelTokenType, string>> = {
  gradient: "CSS gradient: DTCG gradients are colour stops only, with no angle or shape",
  string: "free-form CSS text: DTCG has no type for it",
};

function encodeLiteral(token: ModelToken, css: string): Encoded {
  switch (token.type) {
    case "color": {
      const color = parseColor(css);
      if (!color) return { skip: "colour the exporter cannot evaluate", css };
      return { value: dtcgColor(color), computed: color.mixed === true };
    }
    case "dimension": {
      const value = dimension(css);
      if (!value) return { skip: "length that is not px or rem", css };
      return { value, computed: !/^-?[\d.]+(px|rem)$/u.test(css.trim()) && css.trim() !== "0" };
    }
    case "duration": {
      const value = parseDuration(css);
      return value
        ? { value: { value: round(value.value), unit: value.unit } }
        : { skip: "not a duration", css };
    }
    case "number": {
      const value = parseNumber(css);
      return value === null ? { skip: "not a number", css } : { value };
    }
    case "fontWeight": {
      const value = parseFontWeight(css);
      return value === null ? { skip: "not a font weight", css } : { value };
    }
    case "fontFamily": {
      const value = parseFontFamily(css);
      if (!value) return { skip: "not a font stack", css };
      return { value: value.length === 1 ? value[0] : value, computed: css.includes("var(") };
    }
    case "cubicBezier": {
      const value = parseCubicBezier(css);
      return value ? { value } : { skip: "easing that is not a cubic Bézier", css };
    }
    case "shadow": {
      const layers = parseShadow(css);
      if (!layers) return { skip: "shadow the exporter cannot evaluate", css };
      if (layers.length === 0) return { skip: "shadow is none: DTCG has no empty shadow" };
      const value = layers.map((layer) => ({
        color: dtcgColor(layer.color),
        offsetX: { value: round(layer.offsetX.value), unit: layer.offsetX.unit },
        offsetY: { value: round(layer.offsetY.value), unit: layer.offsetY.unit },
        blur: { value: round(layer.blur.value), unit: layer.blur.unit },
        spread: { value: round(layer.spread.value), unit: layer.spread.unit },
        ...(layer.inset ? { inset: true } : {}),
      }));
      return { value: value.length === 1 ? value[0] : value };
    }
    default:
      return { skip: SKIP_REASON[token.type] ?? "no DTCG type" };
  }
}

/** DTCG `$type` for a model type. */
function dtcgType(type: ModelTokenType): string {
  return type;
}

export interface EncodedMode {
  tokens: Map<string, DtcgToken>;
  skipped: SkippedToken[];
}

/** Every token of one mode as a DTCG token, aliases kept where the target is exported. */
export function encodeDtcgMode(model: TokenModel, mode: TokenMode): EncodedMode {
  const index = indexTokenModel(model);
  const memo = new Map<string, Encoded>();
  const encode = (token: ModelToken, stack: Set<string>): Encoded => {
    const known = memo.get(token.cssVar);
    if (known) return known;
    let result: Encoded | null = null;
    const value = token.values[mode];
    if (value.kind === "alias" && !stack.has(value.target)) {
      const target = index.byVar.get(value.target);
      if (target && target.type === token.type) {
        stack.add(token.cssVar);
        const encodedTarget = encode(target, stack);
        stack.delete(token.cssVar);
        if (!("skip" in encodedTarget)) result = { value: `{${target.name}}` };
      }
    }
    if (!result) {
      const css = index.resolve(token.cssVar, mode);
      result =
        css === null ? { skip: "a var() reference does not resolve" } : encodeLiteral(token, css);
    }
    memo.set(token.cssVar, result);
    return result;
  };

  const tokens = new Map<string, DtcgToken>();
  const skipped: SkippedToken[] = [];
  for (const token of model.tokens) {
    const encoded = encode(token, new Set());
    if ("skip" in encoded) {
      skipped.push({
        cssVar: `--${token.cssVar}`,
        name: token.name,
        type: token.type,
        reason: encoded.skip,
        ...(encoded.css !== undefined ? { css: encoded.css } : {}),
      });
      continue;
    }
    const authored = token.values[mode].css;
    const extension: Record<string, unknown> = { cssVar: `--${token.cssVar}` };
    if (token.format) extension.format = token.format;
    if (encoded.computed) extension.css = authored;
    tokens.set(token.cssVar, {
      $type: dtcgType(token.type),
      $value: encoded.value,
      ...(token.description ? { $description: token.description } : {}),
      $extensions: { [NEBUTRA_EXTENSION]: extension },
    });
  }
  return { tokens, skipped };
}

function place(tree: DtcgTree, path: string[], token: DtcgToken): void {
  let node = tree;
  for (const segment of path.slice(0, -1)) {
    const next = (node[segment] ??= {}) as DtcgTree;
    node = next;
  }
  node[path.at(-1) ?? ""] = token;
}

function treeOf(
  model: TokenModel,
  tokens: Map<string, DtcgToken>,
  include: (token: ModelToken) => boolean,
): DtcgTree {
  const tree: DtcgTree = {};
  for (const token of model.tokens) {
    const encoded = tokens.get(token.cssVar);
    if (encoded && include(token)) place(tree, token.path, encoded);
  }
  return tree;
}

/** One mode as a self-contained DTCG token file. */
export function toDtcgTokens(model: TokenModel, mode: TokenMode): DtcgTree {
  const { tokens, skipped } = encodeDtcgMode(model, mode);
  return {
    $schema: DTCG_FORMAT_SCHEMA,
    $description: `${model.language.name} design tokens, ${mode} mode.`,
    ...treeOf(model, tokens, () => true),
    $extensions: {
      [NEBUTRA_EXTENSION]: {
        generator: "@nebutra/design-sync",
        language: model.language,
        mode,
        skipped,
      },
    },
  };
}

/** Both modes as one DTCG Resolver Module document. */
export function toDtcgResolver(model: TokenModel): DtcgResolverDocument {
  const index = indexTokenModel(model);
  const encoded = Object.fromEntries(
    TOKEN_MODES.map((mode) => [mode, encodeDtcgMode(model, mode)]),
  ) as Record<TokenMode, EncodedMode>;
  const invariant = (token: ModelToken) => index.invariant(token.cssVar);
  const skipped = new Map<string, SkippedToken>();
  for (const mode of TOKEN_MODES)
    for (const entry of encoded[mode].skipped) skipped.set(entry.cssVar, entry);

  return {
    $schema: DTCG_RESOLVER_SCHEMA,
    name: `${model.language.name} design tokens`,
    version: DTCG_RESOLVER_VERSION,
    description: `Light and dark modes of the ${model.language.name} design language. Pick a mode with the "mode" modifier.`,
    sets: {
      base: {
        description: "Tokens with the same value in every mode.",
        sources: [treeOf(model, encoded.light.tokens, invariant)],
        $extensions: {
          [NEBUTRA_EXTENSION]: {
            generator: "@nebutra/design-sync",
            language: model.language,
            skipped: [...skipped.values()],
          },
        },
      },
    },
    modifiers: {
      mode: {
        description: "Colour mode.",
        contexts: Object.fromEntries(
          TOKEN_MODES.map((mode) => [
            mode,
            [treeOf(model, encoded[mode].tokens, (token) => !invariant(token))],
          ]),
        ),
        default: model.defaultMode,
      },
    },
    resolutionOrder: [{ $ref: "#/sets/base" }, { $ref: "#/modifiers/mode" }],
  };
}

// ─── reading DTCG back ───────────────────────────────────────────────────────

export interface ResolvedDtcgToken {
  $type: string;
  /** The value with every alias followed. */
  $value: unknown;
  /** The alias as written, when the token is one. */
  alias?: string;
  cssVar?: string;
}

function isToken(node: unknown): node is DtcgToken {
  return typeof node === "object" && node !== null && "$value" in node;
}

function flatten(tree: DtcgTree, path: string[], out: Map<string, DtcgToken>): void {
  for (const [key, child] of Object.entries(tree)) {
    if (key.startsWith("$")) continue;
    if (isToken(child)) out.set([...path, key].join("."), child);
    else if (child && typeof child === "object") flatten(child as DtcgTree, [...path, key], out);
  }
}

/**
 * Merge DTCG token trees in order (later wins) and follow every alias. Throws
 * on a dangling or circular alias: an export that does either is broken.
 */
export function readDtcgTokens(...trees: DtcgTree[]): Map<string, ResolvedDtcgToken> {
  const flat = new Map<string, DtcgToken>();
  for (const tree of trees) flatten(tree, [], flat);
  const out = new Map<string, ResolvedDtcgToken>();
  const follow = (name: string, seen: Set<string>): unknown => {
    const token = flat.get(name);
    if (!token) throw new Error(`DTCG alias points at a missing token: {${name}}`);
    const alias =
      typeof token.$value === "string" ? /^\{([^{}]+)\}$/u.exec(token.$value)?.[1] : undefined;
    if (!alias) return token.$value;
    if (seen.has(alias)) throw new Error(`DTCG alias cycle at {${alias}}`);
    seen.add(alias);
    return follow(alias, seen);
  };
  for (const [name, token] of flat) {
    const alias =
      typeof token.$value === "string" ? /^\{([^{}]+)\}$/u.exec(token.$value)?.[1] : undefined;
    const extension = token.$extensions?.[NEBUTRA_EXTENSION] as { cssVar?: string } | undefined;
    out.set(name, {
      $type: token.$type,
      $value: follow(name, new Set([name])),
      ...(alias ? { alias } : {}),
      ...(extension?.cssVar ? { cssVar: extension.cssVar } : {}),
    });
  }
  return out;
}

/** Resolve a resolver document produced by {@link toDtcgResolver} for one context. */
export function readDtcgResolver(
  document: DtcgResolverDocument,
  mode: TokenMode,
): Map<string, ResolvedDtcgToken> {
  const trees: DtcgTree[] = [];
  for (const { $ref } of document.resolutionOrder) {
    const [, kind, name] = /^#\/(sets|modifiers)\/(.+)$/u.exec($ref) ?? [];
    if (kind === "sets" && name) trees.push(...(document.sets[name]?.sources ?? []));
    if (kind === "modifiers" && name)
      trees.push(...(document.modifiers[name]?.contexts[mode] ?? []));
  }
  return readDtcgTokens(...trees);
}
