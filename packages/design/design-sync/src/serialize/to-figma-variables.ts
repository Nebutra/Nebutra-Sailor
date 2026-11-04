/**
 * Token model → a Figma Variables document a plugin can import.
 *
 * This is a static export format, not a design-tool provider: nothing here
 * talks to Figma. ADR 2026-09-24 removed the Figma *sync provider*; a JSON file
 * a plugin reads is the one-way hand-off that ADR leaves room for.
 *
 * The shape maps one-to-one onto the Plugin API
 * (https://developers.figma.com/docs/plugins/api/figma-variables/):
 *
 *   collections[]  → figma.variables.createVariableCollection(name), then
 *                    renameMode / addMode for each entry of `modes`
 *   variables[]    → figma.variables.createVariable(name, collection, resolvedType)
 *                    + variable.scopes, variable.description,
 *                    variable.setVariableCodeSyntax("WEB", codeSyntax.WEB)
 *   valuesByMode   → variable.setValueForMode(modeId, value), where an alias
 *                    `{ type: "VARIABLE_ALIAS", id }` names another entry of
 *                    `variables` by its `id` (create every variable first, then
 *                    set values, so forward references resolve)
 *
 * Two collections:
 *   Base   one mode ("Value"): tokens with the same value in light and dark.
 *   Theme  "Light" / "Dark" (or the one mode exported): everything else.
 *
 * Variable types: COLOR as `{ r, g, b, a }` in 0…1 sRGB; FLOAT for lengths (px,
 * rem × 16), durations (ms), numbers and font weights; STRING for a font
 * family's first name. Gradients, shadows, easings and free CSS text have no
 * variable type and are listed in `skipped` with the reason.
 */

import { indexTokenModel, type ModelToken, type TokenMode, type TokenModel } from "./token-model";
import {
  clipRgba,
  dimensionToPx,
  durationToMs,
  parseColor,
  parseDimension,
  parseDuration,
  parseFontFamily,
  parseFontWeight,
  parseNumber,
  round,
  toRgba,
} from "./token-values";

export const FIGMA_VARIABLES_FORMAT = "nebutra.figma-variables";
export const FIGMA_VARIABLES_VERSION = 1;

export type FigmaResolvedType = "COLOR" | "FLOAT" | "STRING";

/** The Plugin API's VariableScope union. */
export type FigmaScope =
  | "ALL_SCOPES"
  | "TEXT_CONTENT"
  | "CORNER_RADIUS"
  | "WIDTH_HEIGHT"
  | "GAP"
  | "ALL_FILLS"
  | "FRAME_FILL"
  | "SHAPE_FILL"
  | "TEXT_FILL"
  | "STROKE_COLOR"
  | "EFFECT_COLOR"
  | "STROKE_FLOAT"
  | "EFFECT_FLOAT"
  | "OPACITY"
  | "COLOR_OPACITY"
  | "FONT_FAMILY"
  | "FONT_STYLE"
  | "FONT_WEIGHT"
  | "FONT_SIZE"
  | "LINE_HEIGHT"
  | "LETTER_SPACING"
  | "PARAGRAPH_SPACING"
  | "PARAGRAPH_INDENT";

/** Scopes the Plugin API accepts per type (VariableScope docs). */
export const FIGMA_SCOPES_BY_TYPE: Record<FigmaResolvedType, readonly FigmaScope[]> = {
  COLOR: [
    "ALL_SCOPES",
    "ALL_FILLS",
    "FRAME_FILL",
    "SHAPE_FILL",
    "TEXT_FILL",
    "STROKE_COLOR",
    "EFFECT_COLOR",
  ],
  FLOAT: [
    "ALL_SCOPES",
    "TEXT_CONTENT",
    "CORNER_RADIUS",
    "WIDTH_HEIGHT",
    "GAP",
    "OPACITY",
    "COLOR_OPACITY",
    "STROKE_FLOAT",
    "EFFECT_FLOAT",
    "FONT_WEIGHT",
    "FONT_SIZE",
    "LINE_HEIGHT",
    "LETTER_SPACING",
    "PARAGRAPH_SPACING",
    "PARAGRAPH_INDENT",
  ],
  STRING: ["ALL_SCOPES", "TEXT_CONTENT", "FONT_FAMILY", "FONT_STYLE"],
};

export interface FigmaRgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface FigmaVariableAlias {
  type: "VARIABLE_ALIAS";
  /** `id` of another entry in `variables`. */
  id: string;
}

export type FigmaVariableValue = FigmaRgba | number | string | FigmaVariableAlias;

export interface FigmaMode {
  modeId: string;
  name: string;
}

export interface FigmaCollection {
  id: "base" | "theme";
  name: string;
  modes: FigmaMode[];
  defaultModeId: string;
}

export interface FigmaVariable {
  /** Stable id: the CSS custom property without `--`. Alias targets use it. */
  id: string;
  /** Slash-separated, Figma's group syntax: `scale/neutral/1`. */
  name: string;
  collectionId: FigmaCollection["id"];
  resolvedType: FigmaResolvedType;
  description: string;
  /** Empty means hidden from every picker but still usable as an alias target. */
  scopes: FigmaScope[];
  codeSyntax: { WEB: string };
  valuesByMode: Record<string, FigmaVariableValue>;
}

export interface FigmaVariablesDocument {
  format: typeof FIGMA_VARIABLES_FORMAT;
  version: typeof FIGMA_VARIABLES_VERSION;
  language: { id: string; name: string };
  generator: string;
  collections: FigmaCollection[];
  variables: FigmaVariable[];
  /** `reason` is one fixed sentence per kind of failure; `css` is the value that failed, if any. */
  skipped: { cssVar: string; name: string; type: string; reason: string; css?: string }[];
}

// ─── mapping ─────────────────────────────────────────────────────────────────

const MODE_NAME: Record<TokenMode, string> = { light: "Light", dark: "Dark" };

function resolvedTypeOf(token: ModelToken): FigmaResolvedType | { skip: string } {
  switch (token.type) {
    case "color":
      return "COLOR";
    case "dimension":
    case "duration":
    case "number":
    case "fontWeight":
      return "FLOAT";
    case "fontFamily":
      return "STRING";
    case "shadow":
      return { skip: "shadow: Figma variables have no effect type (use an effect style)" };
    case "gradient":
      return { skip: "gradient: Figma variables have no gradient type" };
    case "cubicBezier":
      return { skip: "easing: Figma variables have no easing type" };
    default:
      return { skip: "free-form CSS text with no Figma variable type" };
  }
}

function words(token: ModelToken): string {
  return `${token.cssVar} ${token.path.join(" ")}`.toLowerCase();
}

/** Which pickers list the variable. Primitive palette colours list nowhere. */
export function figmaScopes(token: ModelToken, type: FigmaResolvedType): FigmaScope[] {
  const name = words(token);
  const has = (pattern: RegExp) => pattern.test(name);
  if (type === "COLOR") {
    if (token.path[0] === "color") return [];
    if (has(/(foreground|-fg\b|\bfg\b|text)/u)) return ["TEXT_FILL", "SHAPE_FILL", "STROKE_COLOR"];
    if (has(/(border|ring|input|stroke|outline|edge|hairline|divider)/u))
      return ["STROKE_COLOR", "EFFECT_COLOR"];
    return ["ALL_FILLS", "STROKE_COLOR", "EFFECT_COLOR"];
  }
  if (type === "STRING") return token.type === "fontFamily" ? ["FONT_FAMILY"] : ["TEXT_CONTENT"];
  if (token.type === "duration") return [];
  if (token.type === "fontWeight") return ["FONT_WEIGHT"];
  if (token.type === "number") {
    if (has(/(opacity|alpha)/u)) return ["OPACITY"];
    return [];
  }
  if (has(/radius|rounded/u)) return ["CORNER_RADIUS"];
  if (has(/(font-size|text-size|\bsize\b.*\btype\b|\btype\b.*\bsize\b|control-font-size)/u))
    return ["FONT_SIZE"];
  if (has(/(line-height|leading)/u)) return ["LINE_HEIGHT"];
  if (has(/(tracking|letter-spacing)/u)) return ["LETTER_SPACING"];
  if (has(/(border-width|stroke|ring-width|outline|focus-ring-width|focus-ring-offset)/u))
    return ["STROKE_FLOAT"];
  if (has(/blur/u)) return ["EFFECT_FLOAT"];
  if (has(/(space|spacing|gap|padding|inset|distance|offset)/u)) return ["GAP", "WIDTH_HEIGHT"];
  if (has(/(height|width|size|container|breakpoint)/u)) return ["WIDTH_HEIGHT"];
  return ["ALL_SCOPES"];
}

function figmaRgba(css: string): FigmaRgba | null {
  const color = parseColor(css);
  if (!color) return null;
  const { r, g, b, a } = clipRgba(toRgba(color));
  return { r: round(r, 6), g: round(g, 6), b: round(b, 6), a: round(a, 6) };
}

type Skip = { skip: string; css?: string };

function isSkip(value: unknown): value is Skip {
  return typeof value === "object" && value !== null && "skip" in value;
}

function literalValue(token: ModelToken, css: string): FigmaVariableValue | Skip {
  switch (token.type) {
    case "color":
      return figmaRgba(css) ?? { skip: "colour the exporter cannot evaluate", css };
    case "dimension": {
      const value = parseDimension(css);
      return value ? round(dimensionToPx(value)) : { skip: "length that is not px or rem", css };
    }
    case "duration": {
      const value = parseDuration(css);
      return value ? round(durationToMs(value)) : { skip: "not a duration", css };
    }
    case "number":
      return parseNumber(css) ?? { skip: "not a number", css };
    case "fontWeight":
      return parseFontWeight(css) ?? { skip: "not a font weight", css };
    case "fontFamily":
      return parseFontFamily(css)?.[0] ?? { skip: "not a font stack", css };
    default:
      return { skip: "no Figma variable type" };
  }
}

export interface ToFigmaVariablesOptions {
  /** Modes for the Theme collection. Default: light and dark. */
  modes?: readonly TokenMode[];
}

export function toFigmaVariables(
  model: TokenModel,
  options: ToFigmaVariablesOptions = {},
): FigmaVariablesDocument {
  const modes = options.modes?.length ? [...options.modes] : (["light", "dark"] as TokenMode[]);
  const index = indexTokenModel(model);
  const defaultMode = modes.includes(model.defaultMode) ? model.defaultMode : (modes[0] ?? "light");

  const collections: FigmaCollection[] = [
    {
      id: "base",
      name: "Base",
      modes: [{ modeId: "value", name: "Value" }],
      defaultModeId: "value",
    },
    {
      id: "theme",
      name: "Theme",
      modes: modes.map((mode) => ({ modeId: mode, name: MODE_NAME[mode] })),
      defaultModeId: defaultMode,
    },
  ];

  // Pass 1: which tokens become variables, of which type, in which collection.
  const types = new Map<string, FigmaResolvedType>();
  const skipped: FigmaVariablesDocument["skipped"] = [];
  const skip = (token: ModelToken, reason: string, css?: string) =>
    skipped.push({
      cssVar: `--${token.cssVar}`,
      name: token.name,
      type: token.type,
      reason,
      ...(css !== undefined ? { css } : {}),
    });
  for (const token of model.tokens) {
    const type = resolvedTypeOf(token);
    if (typeof type === "object") {
      skip(token, type.skip);
      continue;
    }
    const failure = (mode: TokenMode): Skip | null => {
      const css = index.resolve(token.cssVar, mode);
      if (css === null) return { skip: "a var() reference does not resolve" };
      const value = literalValue(token, css);
      return isSkip(value) ? value : null;
    };
    const failed = modes.map(failure).find((entry) => entry !== null);
    if (failed) {
      skip(token, failed.skip, failed.css);
      continue;
    }
    types.set(token.cssVar, type);
  }

  const collectionOf = (token: ModelToken): FigmaCollection["id"] =>
    index.invariant(token.cssVar) ? "base" : "theme";

  // Pass 2: values. An alias stays an alias when its target is a variable of the same type.
  const variables: FigmaVariable[] = [];
  for (const token of model.tokens) {
    const type = types.get(token.cssVar);
    if (!type) continue;
    const collectionId = collectionOf(token);
    const valuesByMode: Record<string, FigmaVariableValue> = {};
    const targetModes: TokenMode[] = collectionId === "base" ? [defaultMode] : modes;
    for (const mode of targetModes) {
      const value = token.values[mode];
      const modeId = collectionId === "base" ? "value" : mode;
      if (value.kind === "alias" && types.get(value.target) === type) {
        valuesByMode[modeId] = { type: "VARIABLE_ALIAS", id: value.target };
        continue;
      }
      valuesByMode[modeId] = literalValue(
        token,
        index.resolve(token.cssVar, mode) ?? "",
      ) as FigmaVariableValue;
    }
    variables.push({
      id: token.cssVar,
      name: token.path.map((segment) => segment.replace(/[.{}]/gu, "_")).join("/"),
      collectionId,
      resolvedType: type,
      description: token.description ?? "",
      scopes: figmaScopes(token, type),
      codeSyntax: {
        WEB:
          token.format === "hsl-channels"
            ? `hsl(var(--${token.cssVar}))`
            : `var(--${token.cssVar})`,
      },
      valuesByMode,
    });
  }

  return {
    format: FIGMA_VARIABLES_FORMAT,
    version: FIGMA_VARIABLES_VERSION,
    language: model.language,
    generator: "@nebutra/design-sync",
    collections,
    variables,
    skipped,
  };
}
