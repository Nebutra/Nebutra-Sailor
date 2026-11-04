/**
 * CSS value parsing for the token exporters.
 *
 * The token model keeps every value as the CSS text the runtime stylesheet
 * carries, because that is the only form every source shares: the DTCG JSON,
 * `styles.css`, `recipe.css` and a design language's emitted skin. The DTCG and
 * Figma exporters need structured values (colour components, `{ value, unit }`
 * dimensions, numbers), so this module turns CSS text into those.
 *
 * Colour math follows CSS Color 4/5 for the subset the token sources use: hex,
 * rgb(), hsl(), bare HSL channel triples (`210 20% 98%`), oklch(), oklab() and
 * color-mix() in srgb / srgb-linear / oklab / oklch. Out-of-gamut results are
 * clipped per channel, the same gamut handling `derive-border-tier.mjs` uses.
 * Relative colour syntax (`oklch(from …)`) is not evaluated: it returns null and
 * the exporter reports the token as skipped instead of guessing a value.
 */

/** Looks a custom property up by name (without `--`). Undefined means not declared. */
export type VarLookup = (name: string) => string | undefined;

export type ColorSpaceId = "srgb" | "hsl" | "oklch" | "oklab";

export interface ParsedColor {
  space: ColorSpaceId;
  /**
   * srgb: r, g, b in 0…1 · hsl: h 0…360, s and l 0…100 ·
   * oklch: L 0…1, C, h 0…360 · oklab: L 0…1, a, b
   */
  components: [number, number, number];
  alpha: number;
  /** True when the colour was computed by color-mix() rather than written. */
  mixed?: boolean;
}

/** sRGB with channels in 0…1. May sit outside 0…1 before {@link clipRgba}. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface Dimension {
  value: number;
  unit: "px" | "rem";
}

export interface Duration {
  value: number;
  unit: "ms" | "s";
}

export interface ShadowLayer {
  color: ParsedColor;
  offsetX: Dimension;
  offsetY: Dimension;
  blur: Dimension;
  spread: Dimension;
  inset: boolean;
}

/** Root font size used to turn rem into px, the browser default. */
export const REM_PX = 16;

// ─── tokenising ──────────────────────────────────────────────────────────────

/** Index of the `)` matching the `(` at `open`, or -1. */
export function matchParen(input: string, open: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < input.length; i += 1) {
    const c = input[i];
    if (quote) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth += 1;
    else if (c === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Split on a separator that sits outside parentheses and quotes. Whitespace splits on runs. */
export function splitTopLevel(input: string, separator: "," | " " | "/"): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = "";
  for (const c of input) {
    if (quote) {
      current += c;
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth += 1;
    else if (c === ")") depth -= 1;
    const isSeparator = separator === " " ? /\s/u.test(c) : c === separator;
    if (depth === 0 && isSeparator) {
      parts.push(current);
      current = "";
      continue;
    }
    current += c;
  }
  parts.push(current);
  const trimmed = parts.map((part) => part.trim());
  return separator === " " ? trimmed.filter((part) => part.length > 0) : trimmed;
}

/** `name(body)` when the whole string is one function call, else null. */
export function functionCall(input: string): { name: string; body: string } | null {
  const match = /^([a-zA-Z-]+)\(/u.exec(input);
  if (!match?.[1]) return null;
  const open = match[1].length;
  if (matchParen(input, open) !== input.length - 1) return null;
  return { name: match[1].toLowerCase(), body: input.slice(open + 1, -1) };
}

/** `var(--name, fallback)` when the whole string is one var() reference. */
export function exactVar(input: string): { name: string; fallback?: string } | null {
  const call = functionCall(input.trim());
  if (call?.name !== "var") return null;
  const comma = splitTopLevel(call.body, ",");
  const name = comma[0]?.trim() ?? "";
  if (!name.startsWith("--")) return null;
  const fallback =
    comma.length > 1 ? call.body.slice(call.body.indexOf(",") + 1).trim() : undefined;
  return fallback === undefined ? { name: name.slice(2) } : { name: name.slice(2), fallback };
}

/** Names of every custom property a value reads, in order. */
export function varNames(input: string): string[] {
  return [...input.matchAll(/var\(\s*--([\w-]+)/gu)].map((match) => match[1] ?? "");
}

/**
 * Replace every `var(--x, fallback)` with what `lookup` returns for `x`, or the
 * fallback when `x` is not declared. Null when a reference has neither.
 */
export function substituteVars(input: string, lookup: VarLookup, depth = 0): string | null {
  if (depth > 32) return null;
  let out = "";
  let index = 0;
  while (index < input.length) {
    const at = input.indexOf("var(", index);
    if (at === -1) {
      out += input.slice(index);
      break;
    }
    if (at > 0 && /[\w-]/u.test(input[at - 1] ?? "")) {
      out += input.slice(index, at + 4);
      index = at + 4;
      continue;
    }
    const close = matchParen(input, at + 3);
    if (close === -1) return null;
    const reference = exactVar(input.slice(at, close + 1));
    if (!reference) return null;
    const value = lookup(reference.name) ?? reference.fallback;
    if (value === undefined) return null;
    const nested = substituteVars(value, lookup, depth + 1);
    if (nested === null) return null;
    out += input.slice(index, at) + nested;
    index = close + 1;
  }
  return out.replace(/\s+/gu, " ").trim();
}

// ─── numbers ─────────────────────────────────────────────────────────────────

const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/iu;

export function parseNumber(input: string): number | null {
  const text = input.trim();
  return NUMBER_RE.test(text) ? Number(text) : null;
}

/** Round for output: no float noise, no `-0`. */
export function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function percentage(input: string): number | null {
  const text = input.trim();
  return text.endsWith("%") ? parseNumber(text.slice(0, -1)) : null;
}

function hue(input: string): number | null {
  const text = input.trim().toLowerCase();
  if (text === "none") return 0;
  const match = /^(.*?)(deg|turn|rad|grad)?$/u.exec(text);
  const value = parseNumber(match?.[1] ?? "");
  if (value === null) return null;
  const unit = match?.[2];
  const degrees =
    unit === "turn"
      ? value * 360
      : unit === "rad"
        ? (value * 180) / Math.PI
        : unit === "grad"
          ? value * 0.9
          : value;
  return ((degrees % 360) + 360) % 360;
}

function alphaValue(input: string | undefined): number | null {
  if (input === undefined) return 1;
  const text = input.trim();
  if (text === "none") return 0;
  const pct = percentage(text);
  const value = pct === null ? parseNumber(text) : pct / 100;
  return value === null ? null : Math.min(1, Math.max(0, value));
}

// ─── colour parsing ──────────────────────────────────────────────────────────

const srgb = (r: number, g: number, b: number, alpha = 1): ParsedColor => ({
  space: "srgb",
  components: [r, g, b],
  alpha,
});

const NAMED_COLORS: Record<string, () => ParsedColor> = {
  transparent: () => srgb(0, 0, 0, 0),
  white: () => srgb(1, 1, 1),
  black: () => srgb(0, 0, 0),
};

/** A bare HSL triple as shadcn-style tokens carry it: `210 20% 98%`. */
const CHANNELS_RE =
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:deg)?\s+[+-]?(?:\d+\.?\d*|\.\d+)%\s+[+-]?(?:\d+\.?\d*|\.\d+)%$/u;

export function isHslChannels(input: string): boolean {
  return CHANNELS_RE.test(input.trim());
}

function parseHex(text: string): ParsedColor | null {
  const hex = text.slice(1);
  if (!/^[0-9a-f]+$/iu.test(hex) || ![3, 4, 6, 8].includes(hex.length)) return null;
  const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
  const channel = (i: number) => Number.parseInt(full.slice(i, i + 2), 16) / 255;
  return srgb(channel(0), channel(2), channel(4), full.length === 8 ? channel(6) : 1);
}

/** The three channels plus optional alpha of a colour function body, legacy or modern syntax. */
function channelArgs(body: string): { parts: string[]; alpha?: string | undefined } | null {
  const commas = splitTopLevel(body, ",");
  if (commas.length >= 3) {
    if (commas.length > 4) return null;
    return { parts: commas.slice(0, 3), alpha: commas[3] };
  }
  const slash = splitTopLevel(body, "/");
  if (slash.length > 2) return null;
  const parts = splitTopLevel(slash[0] ?? "", " ");
  if (parts.length !== 3 || parts[0] === "from") return null;
  return slash[1] === undefined ? { parts } : { parts, alpha: slash[1] };
}

function parseRgb(body: string): ParsedColor | null {
  const args = channelArgs(body);
  if (!args) return null;
  const channels = args.parts.map((part) => {
    if (part === "none") return 0;
    const pct = percentage(part);
    if (pct !== null) return pct / 100;
    const value = parseNumber(part);
    return value === null ? null : value / 255;
  });
  const alpha = alphaValue(args.alpha);
  if (channels.some((c) => c === null) || alpha === null) return null;
  const [r, g, b] = channels as number[];
  return srgb(r ?? 0, g ?? 0, b ?? 0, alpha);
}

function parseHslParts(parts: string[], alphaText: string | undefined): ParsedColor | null {
  const h = hue(parts[0] ?? "");
  const sl = parts
    .slice(1)
    .map((part) => (part === "none" ? 0 : (percentage(part) ?? parseNumber(part))));
  const alpha = alphaValue(alphaText);
  if (h === null || sl.some((c) => c === null) || alpha === null) return null;
  return { space: "hsl", components: [h, sl[0] ?? 0, sl[1] ?? 0], alpha };
}

function parseHsl(body: string): ParsedColor | null {
  const args = channelArgs(body);
  return args ? parseHslParts(args.parts, args.alpha) : null;
}

function lightness(part: string): number | null {
  if (part === "none") return 0;
  const pct = percentage(part);
  return pct === null ? parseNumber(part) : pct / 100;
}

/** oklab/oklch a, b and C accept a percentage of 0.4. */
function okAxis(part: string): number | null {
  if (part === "none") return 0;
  const pct = percentage(part);
  return pct === null ? parseNumber(part) : (pct / 100) * 0.4;
}

function parseOklch(body: string): ParsedColor | null {
  const args = channelArgs(body);
  if (!args) return null;
  const L = lightness(args.parts[0] ?? "");
  const C = okAxis(args.parts[1] ?? "");
  const H = hue(args.parts[2] ?? "");
  const alpha = alphaValue(args.alpha);
  if (L === null || C === null || H === null || alpha === null) return null;
  return { space: "oklch", components: [L, C, H], alpha };
}

function parseOklab(body: string): ParsedColor | null {
  const args = channelArgs(body);
  if (!args) return null;
  const L = lightness(args.parts[0] ?? "");
  const a = okAxis(args.parts[1] ?? "");
  const b = okAxis(args.parts[2] ?? "");
  const alpha = alphaValue(args.alpha);
  if (L === null || a === null || b === null || alpha === null) return null;
  return { space: "oklab", components: [L, a, b], alpha };
}

function parseMixStop(input: string): { color: ParsedColor; weight: number | null } | null {
  const words = splitTopLevel(input, " ");
  let weight: number | null = null;
  const rest: string[] = [];
  for (const word of words) {
    const pct: number | null = weight === null ? percentage(word) : null;
    if (pct !== null) weight = pct;
    else rest.push(word);
  }
  const color = parsePureColor(rest.join(" "));
  return color ? { color, weight } : null;
}

type MixSpace = "srgb" | "srgb-linear" | "oklab" | "oklch";

function parseColorMix(body: string): ParsedColor | null {
  const args = splitTopLevel(body, ",");
  if (args.length !== 3) return null;
  const method = /^in\s+([a-z-]+)(?:\s+(shorter|longer|increasing|decreasing)\s+hue)?$/u.exec(
    (args[0] ?? "").toLowerCase(),
  );
  const space = method?.[1] as MixSpace | undefined;
  if (!space || !["srgb", "srgb-linear", "oklab", "oklch"].includes(space)) return null;
  const first = parseMixStop(args[1] ?? "");
  const second = parseMixStop(args[2] ?? "");
  if (!first || !second) return null;

  // CSS Color 5 §2.1: normalise the two percentages.
  let p1 = first.weight;
  let p2 = second.weight;
  if (p1 === null && p2 === null) {
    p1 = 50;
    p2 = 50;
  } else if (p1 === null) p1 = 100 - (p2 ?? 0);
  else if (p2 === null) p2 = 100 - p1;
  const sum = (p1 ?? 0) + (p2 ?? 0);
  if (sum <= 0) return null;
  const alphaMultiplier = sum < 100 ? sum / 100 : 1;
  const w1 = (p1 ?? 0) / sum;
  const w2 = (p2 ?? 0) / sum;

  return mix(first.color, second.color, w1, w2, space, alphaMultiplier);
}

function mix(
  a: ParsedColor,
  b: ParsedColor,
  w1: number,
  w2: number,
  space: MixSpace,
  alphaMultiplier: number,
): ParsedColor {
  const alpha = a.alpha * w1 + b.alpha * w2;
  const project = (color: ParsedColor): [number, number, number] => {
    if (space === "oklab") return toOklab(color);
    if (space === "oklch") return oklabToOklch(toOklab(color));
    const rgba = toRgba(color);
    const rgb: [number, number, number] = [rgba.r, rgba.g, rgba.b];
    return space === "srgb-linear" ? (rgb.map(srgbToLinear) as [number, number, number]) : rgb;
  };
  const ca = project(a);
  const cb = project(b);
  const polar = space === "oklch";
  if (polar) {
    // An achromatic or fully transparent side has no meaningful hue: take the other's.
    const powerless = (c: [number, number, number], color: ParsedColor) =>
      c[1] < 1e-4 || color.alpha === 0;
    if (powerless(ca, a)) ca[2] = cb[2];
    else if (powerless(cb, b)) cb[2] = ca[2];
    // `shorter hue`, the default: never travel more than half the wheel.
    const delta = cb[2] - ca[2];
    if (delta > 180) cb[2] -= 360;
    else if (delta < -180) cb[2] += 360;
  }
  // Premultiplied interpolation (CSS Color 4 §12.3); hue is never premultiplied.
  const out: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i += 1) {
    const isHue = polar && i === 2;
    const va = isHue ? (ca[i] ?? 0) : (ca[i] ?? 0) * a.alpha;
    const vb = isHue ? (cb[i] ?? 0) : (cb[i] ?? 0) * b.alpha;
    const mixed = va * w1 + vb * w2;
    out[i] = isHue ? ((mixed % 360) + 360) % 360 : alpha === 0 ? 0 : mixed / alpha;
  }
  const finalAlpha = alpha * alphaMultiplier;
  if (space === "oklab") return { space: "oklab", components: out, alpha: finalAlpha, mixed: true };
  if (space === "oklch") return { space: "oklch", components: out, alpha: finalAlpha, mixed: true };
  const rgb = space === "srgb-linear" ? (out.map(linearToSrgb) as [number, number, number]) : out;
  return { space: "srgb", components: rgb, alpha: finalAlpha, mixed: true };
}

function parsePureColor(input: string): ParsedColor | null {
  const text = input.trim();
  const lower = text.toLowerCase();
  const named = NAMED_COLORS[lower];
  if (named) return named();
  if (lower.startsWith("#")) return parseHex(lower);
  if (isHslChannels(lower)) return parseHslParts(splitTopLevel(lower, " "), undefined);
  const call = functionCall(lower);
  if (!call) return null;
  switch (call.name) {
    case "rgb":
    case "rgba":
      return parseRgb(call.body);
    case "hsl":
    case "hsla":
      return parseHsl(call.body);
    case "oklch":
      return parseOklch(call.body);
    case "oklab":
      return parseOklab(call.body);
    case "color-mix":
      return parseColorMix(call.body);
    default:
      return null;
  }
}

/** Parse a CSS colour, resolving var() references through `lookup` first. */
export function parseColor(input: string, lookup?: VarLookup): ParsedColor | null {
  const css = lookup ? substituteVars(input, lookup) : input;
  return css === null ? null : parsePureColor(css);
}

/** True when the text is written as a colour, even one this module cannot evaluate. */
export function looksLikeColor(input: string): boolean {
  const text = input.trim().toLowerCase();
  return (
    text.startsWith("#") ||
    text in NAMED_COLORS ||
    isHslChannels(text) ||
    /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/u.test(text)
  );
}

// ─── colour conversion ───────────────────────────────────────────────────────

function srgbToLinear(c: number): number {
  const abs = Math.abs(c);
  const linear = abs <= 0.04045 ? abs / 12.92 : ((abs + 0.055) / 1.055) ** 2.4;
  return Math.sign(c) * linear;
}

function linearToSrgb(c: number): number {
  const abs = Math.abs(c);
  const encoded = abs <= 0.0031308 ? 12.92 * abs : 1.055 * abs ** (1 / 2.4) - 0.055;
  return Math.sign(c) * encoded;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sat = s / 100;
  const light = l / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = sat * Math.min(light, 1 - light);
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

function linearRgbToOklab([r, g, b]: [number, number, number]): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinearRgb([L, a, b]: [number, number, number]): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function oklabToOklch([L, a, b]: [number, number, number]): [number, number, number] {
  const C = Math.sqrt(a * a + b * b);
  const H = C < 1e-6 ? 0 : ((((Math.atan2(b, a) * 180) / Math.PI) % 360) + 360) % 360;
  return [L, C, H];
}

function oklchToOklab([L, C, H]: [number, number, number]): [number, number, number] {
  const radians = (H * Math.PI) / 180;
  return [L, C * Math.cos(radians), C * Math.sin(radians)];
}

/** Unclipped sRGB of any parsed colour. */
export function toRgba(color: ParsedColor): Rgba {
  const [x, y, z] = color.components;
  let rgb: [number, number, number];
  switch (color.space) {
    case "srgb":
      rgb = [x, y, z];
      break;
    case "hsl":
      rgb = hslToRgb(x, y, z);
      break;
    case "oklab":
      rgb = oklabToLinearRgb([x, y, z]).map(linearToSrgb) as [number, number, number];
      break;
    case "oklch":
      rgb = oklabToLinearRgb(oklchToOklab([x, y, z])).map(linearToSrgb) as [number, number, number];
      break;
  }
  return { r: rgb[0], g: rgb[1], b: rgb[2], a: color.alpha };
}

export function toOklab(color: ParsedColor): [number, number, number] {
  if (color.space === "oklab") return [...color.components];
  if (color.space === "oklch") return oklchToOklab(color.components);
  const { r, g, b } = toRgba(color);
  return linearRgbToOklab([srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)]);
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function clipRgba(rgba: Rgba): Rgba {
  return { r: clamp01(rgba.r), g: clamp01(rgba.g), b: clamp01(rgba.b), a: clamp01(rgba.a) };
}

/** `#rrggbb`, or `#rrggbbaa` when asked and the colour is translucent. */
export function rgbaToHex(rgba: Rgba, withAlpha = false): string {
  const clipped = clipRgba(rgba);
  const channel = (value: number) =>
    Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  const hex = `#${channel(clipped.r)}${channel(clipped.g)}${channel(clipped.b)}`;
  return withAlpha && clipped.a < 1 ? `${hex}${channel(clipped.a)}` : hex;
}

/** Write a parsed colour back as CSS in its own space. */
export function formatColor(color: ParsedColor): string {
  const [x, y, z] = color.components.map((c) => round(c));
  const alpha = color.alpha < 1 ? ` / ${round(color.alpha)}` : "";
  switch (color.space) {
    case "srgb":
      return color.alpha < 1
        ? `rgb(${round((x ?? 0) * 255, 2)} ${round((y ?? 0) * 255, 2)} ${round((z ?? 0) * 255, 2)}${alpha})`
        : rgbaToHex(toRgba(color));
    case "hsl":
      return `hsl(${x} ${y}% ${z}%${alpha})`;
    case "oklch":
      return `oklch(${x} ${y} ${z}${alpha})`;
    case "oklab":
      return `oklab(${x} ${y} ${z}${alpha})`;
  }
}

// ─── other value types ───────────────────────────────────────────────────────

export function dimensionToPx(dimension: Dimension): number {
  return dimension.unit === "rem" ? dimension.value * REM_PX : dimension.value;
}

/**
 * A px or rem length. Unitless 0 is `0px`. `min()` / `max()` of lengths are
 * evaluated (rem at {@link REM_PX}); the chosen argument keeps its own unit.
 */
export function parseDimension(input: string): Dimension | null {
  const text = input.trim().toLowerCase();
  if (text === "0") return { value: 0, unit: "px" };
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|rem)$/u.exec(text);
  if (match) return { value: Number(match[1]), unit: match[2] as Dimension["unit"] };
  const call = functionCall(text);
  if (call && (call.name === "min" || call.name === "max")) {
    const args = splitTopLevel(call.body, ",").map(parseDimension);
    if (args.length === 0 || args.some((arg) => arg === null)) return null;
    const lengths = args as Dimension[];
    const pick = call.name === "min" ? Math.min : Math.max;
    const target = pick(...lengths.map(dimensionToPx));
    return lengths.find((arg) => dimensionToPx(arg) === target) ?? null;
  }
  return null;
}

export function parseDuration(input: string): Duration | null {
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(ms|s)$/u.exec(input.trim().toLowerCase());
  return match ? { value: Number(match[1]), unit: match[2] as Duration["unit"] } : null;
}

export function durationToMs(duration: Duration): number {
  return duration.unit === "s" ? duration.value * 1000 : duration.value;
}

const EASING_KEYWORDS: Record<string, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
};

export function parseCubicBezier(input: string): [number, number, number, number] | null {
  const text = input.trim().toLowerCase();
  const keyword = EASING_KEYWORDS[text];
  if (keyword) return [...keyword];
  const call = functionCall(text);
  if (call?.name !== "cubic-bezier") return null;
  const args = splitTopLevel(call.body, ",").map(parseNumber);
  if (args.length !== 4 || args.some((arg) => arg === null)) return null;
  const [x1, y1, x2, y2] = args as number[];
  if ((x1 ?? -1) < 0 || (x1 ?? 2) > 1 || (x2 ?? -1) < 0 || (x2 ?? 2) > 1) return null;
  return [x1 ?? 0, y1 ?? 0, x2 ?? 0, y2 ?? 0];
}

function unquote(text: string): string {
  const trimmed = text.trim();
  const first = trimmed[0];
  return (first === '"' || first === "'") && trimmed.endsWith(first)
    ? trimmed.slice(1, -1)
    : trimmed;
}

/**
 * A font stack as family names. A `var(--font-x, "Name")` slot, which next/font
 * fills at runtime, contributes its fallback: that is the family's real name.
 */
export function parseFontFamily(input: string): string[] | null {
  const families: string[] = [];
  for (const item of splitTopLevel(input, ",")) {
    if (!item) continue;
    const reference = exactVar(item);
    if (reference) {
      if (reference.fallback) families.push(...(parseFontFamily(reference.fallback) ?? []));
      continue;
    }
    if (item.includes("(")) return null;
    families.push(unquote(item));
  }
  const unique = [...new Set(families.filter(Boolean))];
  return unique.length > 0 ? unique : null;
}

export function parseFontWeight(input: string): number | null {
  const text = input.trim().toLowerCase();
  if (text === "normal") return 400;
  if (text === "bold") return 700;
  const value = parseNumber(text);
  return value !== null && Number.isInteger(value) && value >= 1 && value <= 1000 ? value : null;
}

/** A box-shadow list. `none` is an empty list; a layer without a colour is rejected. */
export function parseShadow(input: string, lookup?: VarLookup): ShadowLayer[] | null {
  const css = lookup ? substituteVars(input, lookup) : input;
  if (css === null) return null;
  if (css.trim().toLowerCase() === "none") return [];
  const layers: ShadowLayer[] = [];
  for (const layer of splitTopLevel(css, ",")) {
    const words = splitTopLevel(layer, " ");
    let inset = false;
    const lengths: Dimension[] = [];
    const colorWords: string[] = [];
    for (const word of words) {
      if (word.toLowerCase() === "inset") {
        inset = true;
        continue;
      }
      const length = parseDimension(word);
      if (length && lengths.length < 4) lengths.push(length);
      else colorWords.push(word);
    }
    if (lengths.length < 2) return null;
    const color = parsePureColor(colorWords.join(" "));
    if (!color) return null;
    const zero: Dimension = { value: 0, unit: "px" };
    layers.push({
      color,
      offsetX: lengths[0] ?? zero,
      offsetY: lengths[1] ?? zero,
      blur: lengths[2] ?? zero,
      spread: lengths[3] ?? zero,
      inset,
    });
  }
  return layers;
}
