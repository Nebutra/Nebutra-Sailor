/**
 * Colour text in, OKLCH out.
 *
 * The seed field takes whatever a designer has on the clipboard: a hex from
 * Figma, an `rgb()` from DevTools, an `hsl()` or the bare `222.8 85% 55.7%`
 * channel triplet the token files use, an `oklch()` from a CSS file, or a
 * `color(display-p3 …)`. Opaque colours only — a palette step has no alpha.
 * Anything it cannot read returns null instead of a best guess, so the field
 * can say "not a colour" rather than silently showing a different one.
 */

import { rgbToHex } from "@nebutra/design-tokens/scripts/derive-border-tier.mjs";
import { inGamut, p3ToOklch } from "./gamut";
import { hexToOklch, normalizeHex, type Oklch, oklchToHex } from "./oklch";

export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch" | "p3";

export interface ParsedColor {
  format: ColorFormat;
  /** The colour as asked for, which may sit outside sRGB. */
  oklch: Oklch;
  /** The nearest sRGB colour (chroma reduced if the request is outside). */
  hex: string;
  inSrgb: boolean;
}

interface Token {
  value: number;
  unit: "" | "%" | "deg";
}

const TOKEN_RE = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg)?$/iu;

function token(raw: string): Token | null {
  const match = TOKEN_RE.exec(raw.trim());
  if (!match) return null;
  return {
    value: Number.parseFloat(match[1] ?? ""),
    unit: (match[2]?.toLowerCase() ?? "") as Token["unit"],
  };
}

/**
 * Split a function body into channel tokens and an alpha. Both syntaxes:
 * legacy `a, b, c, alpha` and modern `a b c / alpha`.
 */
function channels(body: string): { parts: Token[]; alpha: Token | null } | null {
  let rawParts: string[];
  let rawAlpha: string | undefined;
  if (body.includes(",")) {
    rawParts = body.split(",").map((part) => part.trim());
    if (rawParts.length === 4) rawAlpha = rawParts.pop();
  } else {
    const [main = "", alpha, ...rest] = body.split("/");
    if (rest.length > 0) return null;
    rawParts = main.trim().split(/\s+/u);
    rawAlpha = alpha;
  }
  if (rawParts.length !== 3) return null;
  const parts = rawParts.map(token);
  if (parts.some((part) => part === null)) return null;
  const alpha = rawAlpha === undefined ? null : token(rawAlpha);
  if (rawAlpha !== undefined && !alpha) return null;
  return { parts: parts as Token[], alpha };
}

/** A palette step is opaque: no alpha, or an alpha of 1 / 100%. */
function opaque(alpha: Token | null): boolean {
  if (!alpha) return true;
  const value = alpha.unit === "%" ? alpha.value / 100 : alpha.value;
  return alpha.unit !== "deg" && value >= 0.999 && value <= 1;
}

function fromHex(hex: string, format: ColorFormat): ParsedColor {
  return { format, oklch: hexToOklch(hex), hex, inSrgb: true };
}

function rgbChannel({ value, unit }: Token): number | null {
  if (unit === "deg") return null;
  const unitValue = unit === "%" ? value / 100 : value / 255;
  return unitValue >= 0 && unitValue <= 1 ? unitValue : null;
}

function parseRgb(body: string): ParsedColor | null {
  const read = channels(body);
  if (!read || !opaque(read.alpha)) return null;
  const rgb = read.parts.map(rgbChannel);
  if (rgb.some((c) => c === null)) return null;
  return fromHex(rgbToHex(rgb as [number, number, number]), "rgb");
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - chroma / 2;
  const sector = Math.floor(hue / 60);
  const [r, g, b] = (
    [
      [chroma, x, 0],
      [x, chroma, 0],
      [0, chroma, x],
      [0, x, chroma],
      [x, 0, chroma],
      [chroma, 0, x],
    ] as const
  )[sector] ?? [0, 0, 0];
  return [r + m, g + m, b + m];
}

/** `strict` is the bare triplet: saturation and lightness must carry `%`, or "46 101 238" would read as a hue. */
function parseHsl(body: string, strict: boolean): ParsedColor | null {
  const read = channels(body);
  if (!read || !opaque(read.alpha)) return null;
  const [hue, sat, light] = read.parts as [Token, Token, Token];
  if (hue.unit === "%") return null;
  if (strict && (sat.unit !== "%" || light.unit !== "%")) return null;
  if (sat.unit === "deg" || light.unit === "deg") return null;
  const s = sat.value / 100;
  const l = light.value / 100;
  if (s < 0 || s > 1 || l < 0 || l > 1) return null;
  return fromHex(rgbToHex(hslToRgb(hue.value, s, l)), "hsl");
}

/** CSS Color 4: `100%` chroma is 0.4. */
const CHROMA_PERCENT = 0.4;

function parseOklch(body: string): ParsedColor | null {
  const read = channels(body);
  if (!read || !opaque(read.alpha)) return null;
  const [lightness, chroma, hue] = read.parts as [Token, Token, Token];
  if (lightness.unit === "deg" || chroma.unit === "deg" || hue.unit === "%") return null;
  const l = lightness.unit === "%" ? lightness.value / 100 : lightness.value;
  const c = chroma.unit === "%" ? (chroma.value / 100) * CHROMA_PERCENT : chroma.value;
  const oklch = {
    l: Math.min(1, Math.max(0, l)),
    c: Math.max(0, c),
    h: ((hue.value % 360) + 360) % 360,
  };
  return { format: "oklch", oklch, hex: oklchToHex(oklch), inSrgb: inGamut(oklch, "srgb") };
}

function parseP3(body: string): ParsedColor | null {
  const [space, ...rest] = body.trim().split(/\s+/u);
  if (space?.toLowerCase() !== "display-p3") return null;
  const read = channels(rest.join(" "));
  if (!read || !opaque(read.alpha)) return null;
  const rgb = read.parts.map(({ value, unit }) =>
    unit === "deg" ? null : unit === "%" ? value / 100 : value,
  );
  if (rgb.some((c) => c === null || c < 0 || c > 1)) return null;
  const oklch = p3ToOklch(rgb as [number, number, number]);
  return { format: "p3", oklch, hex: oklchToHex(oklch), inSrgb: inGamut(oklch, "srgb") };
}

const FUNCTION_RE = /^([a-z-]+)\(\s*(.*?)\s*\)$/isu;

export function parseColor(input: string): ParsedColor | null {
  const text = input.trim();
  if (!text) return null;

  const hex = normalizeHex(text);
  if (hex) return fromHex(hex, "hex");

  const match = FUNCTION_RE.exec(text);
  if (!match) return parseHsl(text, true);
  const name = match[1]?.toLowerCase();
  const body = match[2] ?? "";
  if (name === "rgb" || name === "rgba") return parseRgb(body);
  if (name === "hsl" || name === "hsla") return parseHsl(body, false);
  if (name === "oklch") return parseOklch(body);
  if (name === "color") return parseP3(body);
  return null;
}
