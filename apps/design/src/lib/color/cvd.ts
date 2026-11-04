/**
 * Colour-vision deficiency, simulated.
 *
 * Protanopia, deuteranopia and tritanopia use the Machado, Oliveira & Fernandes
 * (2009) matrices at full severity: dichromacy, the far end of each condition,
 * not the milder anomalous trichromacy most people with it have. Achromatopsia
 * keeps only luminance. The matrices act on
 * linear-light sRGB, so the same numbers drive both the swatch-level
 * `simulateCvd` and an SVG `feColorMatrix` (with
 * `color-interpolation-filters="linearRGB"`) that filters the live preview.
 */

import { hexToRgb, rgbToHex } from "@nebutra/design-tokens/scripts/derive-border-tier.mjs";

export type CvdKind = "none" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

export const CVD_KINDS: readonly CvdKind[] = [
  "none",
  "protanopia",
  "deuteranopia",
  "tritanopia",
  "achromatopsia",
];

export const CVD_LABELS: Record<CvdKind, string> = {
  none: "Typical",
  protanopia: "Protanopia",
  deuteranopia: "Deuteranopia",
  tritanopia: "Tritanopia",
  achromatopsia: "Achromatopsia",
};

type Matrix = readonly (readonly [number, number, number])[];

const MATRICES: Record<CvdKind, Matrix> = {
  none: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  // Rec. 709 luminance weights, the ones WCAG relative luminance uses.
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

export function cvdMatrix(kind: CvdKind): Matrix {
  return MATRICES[kind];
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const unit = (c: number) => Math.min(1, Math.max(0, c));

/** How a `#rrggbb` colour looks with the given deficiency. */
export function simulateCvd(hex: string, kind: CvdKind): string {
  if (kind === "none") return hex;
  const rgb = hexToRgb(hex);
  if (!rgb) throw new Error(`simulateCvd: not a #rrggbb hex: ${hex}`);
  const [r, g, b] = (rgb as number[]).map(toLinear) as [number, number, number];
  const out = MATRICES[kind].map(([x, y, z]) => fromLinear(unit(x * r + y * g + z * b)));
  return rgbToHex(out as [number, number, number]);
}

/** The 20 `values` of an `feColorMatrix type="matrix"`, alpha passed through. */
export function cvdFilterValues(kind: CvdKind): string {
  const rows = MATRICES[kind].map((row) => [...row, 0, 0].join(" "));
  return [...rows, "0 0 0 1 0"].join(" ");
}
