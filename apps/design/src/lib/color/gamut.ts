/**
 * Gamuts: sRGB, which every screen shows, and Display P3, which most phones and
 * laptops sold since 2016 show as well.
 *
 * `oklch.ts` answers "what hex is this" by leaning on the token build's
 * clamping converter. A palette tool needs the unclamped answer too — how far
 * outside a gamut a request sits, and what the most chroma at a given lightness
 * and hue is — so the OKLab → linear-light step is written out here. The
 * matrices are Ottosson's, the same ones `derive-border-tier.mjs` uses;
 * `gamut.test.ts` checks the two agree on every sRGB primary, so they cannot
 * drift apart quietly. The sRGB ⇄ P3 matrices are the CSS Color 4 ones (both
 * spaces share the D65 white and the sRGB transfer curve).
 */

import type { Oklch } from "./oklch";

export type Rgb = readonly [number, number, number];
export type Gamut = "srgb" | "p3";

/** OKLCH → linear-light sRGB, unclamped: a channel outside 0…1 means outside sRGB. */
export function oklchToLinearSrgb({ l, c, h }: Oklch): Rgb {
  const radians = (h * Math.PI) / 180;
  const a = c * Math.cos(radians);
  const b = c * Math.sin(radians);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const lms = [l_ ** 3, m_ ** 3, s_ ** 3] as const;
  return [
    4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2],
    -1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2],
    -0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2],
  ];
}

export function linearSrgbToOklch([r, g, b]: Rgb): Oklch {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.hypot(A, B), h: (h + 360) % 360 };
}

function multiply(matrix: readonly Rgb[], [r, g, b]: Rgb): Rgb {
  const row = (i: number) => {
    const [x, y, z] = matrix[i] as Rgb;
    return x * r + y * g + z * b;
  };
  return [row(0), row(1), row(2)];
}

const SRGB_TO_P3: readonly Rgb[] = [
  [0.8224621, 0.177538, 0],
  [0.0331941, 0.9668058, 0],
  [0.0170827, 0.0723974, 0.9105199],
];
const P3_TO_SRGB: readonly Rgb[] = [
  [1.2249401, -0.2249404, 0],
  [-0.0420569, 1.0420571, 0],
  [-0.0196376, -0.0786361, 1.0982735],
];

/** The sRGB transfer curve, sign-preserving so out-of-range channels survive the trip. */
const encode = (c: number) =>
  Math.abs(c) <= 0.0031308 ? 12.92 * c : Math.sign(c) * (1.055 * Math.abs(c) ** (1 / 2.4) - 0.055);
const decode = (c: number) =>
  Math.abs(c) <= 0.04045 ? c / 12.92 : Math.sign(c) * ((Math.abs(c) + 0.055) / 1.055) ** 2.4;

function linearIn(color: Oklch, gamut: Gamut): Rgb {
  const srgb = oklchToLinearSrgb(color);
  return gamut === "srgb" ? srgb : multiply(SRGB_TO_P3, srgb);
}

/**
 * Channel slack for "inside". Float error in the round trip is ~1e-9; the
 * slack is wider so a colour that is in gamut to three decimals — which is all
 * a CSS value carries — is not reported as out.
 */
const EPSILON = 1e-4;

export function inGamut(color: Oklch, gamut: Gamut): boolean {
  return linearIn(color, gamut).every((c) => c >= -EPSILON && c <= 1 + EPSILON);
}

/** Where a colour can be shown: sRGB everywhere, P3 on wide-gamut screens, or beyond both. */
export function gamutOf(color: Oklch): "srgb" | "p3" | "beyond" {
  if (inGamut(color, "srgb")) return "srgb";
  return inGamut(color, "p3") ? "p3" : "beyond";
}

/** The most chroma the gamut holds at this lightness and hue, by binary search. */
export function maxChroma(l: number, h: number, gamut: Gamut): number {
  if (l <= 0 || l >= 1) return 0;
  let low = 0;
  let high = 0.5;
  for (let i = 0; i < 28; i += 1) {
    const mid = (low + high) / 2;
    if (inGamut({ l, c: mid, h }, gamut)) low = mid;
    else high = mid;
  }
  return low;
}

/**
 * Into the gamut by giving up chroma only. Lightness and hue are what a ladder
 * is built on, so they are the two things a map must not move.
 */
export function mapToGamut(color: Oklch, gamut: Gamut): Oklch {
  if (inGamut(color, gamut)) return color;
  return { ...color, c: Math.min(color.c, maxChroma(color.l, color.h, gamut)) };
}

/** OKLCH → gamma-encoded display-p3 channels, 0…1, mapped into P3 first. */
export function oklchToP3(color: Oklch): Rgb {
  const [r, g, b] = linearIn(mapToGamut(color, "p3"), "p3");
  const unit = (c: number) => Math.min(1, Math.max(0, encode(c)));
  return [unit(r), unit(g), unit(b)];
}

/** Gamma-encoded display-p3 channels → OKLCH. */
export function p3ToOklch([r, g, b]: Rgb): Oklch {
  return linearSrgbToOklch(multiply(P3_TO_SRGB, [decode(r), decode(g), decode(b)]));
}

/** Gamma-encoded sRGB channels (0…1, may be fractional) → OKLCH. */
export function srgbToOklch([r, g, b]: Rgb): Oklch {
  return linearSrgbToOklch([decode(r), decode(g), decode(b)]);
}

const fixed = (value: number) => String(Number.parseFloat(value.toFixed(4)));

/** CSS `color(display-p3 r g b)`, four decimals — finer than any panel resolves. */
export function formatP3(color: Oklch): string {
  const [r, g, b] = oklchToP3(color);
  return `color(display-p3 ${fixed(r)} ${fixed(g)} ${fixed(b)})`;
}
