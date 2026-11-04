/**
 * The generated palette against the design language the site is wearing.
 *
 * Differences are ΔE OK — Euclidean distance in OKLab, where 1 is black to
 * white and about 0.02 is the smallest step most people notice side by side.
 * Under 0.02 is "same", under 0.06 "close" (a sibling, not a match), beyond
 * that "different".
 *
 * Factory's values come from the token values, every other language's from
 * its Brand Package — the same sources the language gallery paints with. Only
 * Factory ships a brand ladder (`--blue-1…12`); other languages have a neutral
 * ramp their skin derives from five anchors, and it is derived here the same
 * way (`color-mix(in oklab, …)` between anchors 1, 2, 7, 11 and 12).
 */

import { hexToOklab, oklabToHex } from "@nebutra/design-tokens/scripts/derive-border-tier.mjs";
import { getBuiltInBrandPackage } from "@nebutra/theme";
import { tokenValue } from "@nebutra/tokens/values";
import { type SemanticVar, systemColors } from "./bridge";
import { type Oklch, oklchToHex } from "./oklch";
import { parseColor } from "./parse";
import type { Mode, Step } from "./scale";
import type { SemanticPalette } from "./semantic";

type ColorInput = string | Oklch;

function toLab(color: ColorInput): { L: number; a: number; b: number } {
  return hexToOklab(typeof color === "string" ? color : oklchToHex(color));
}

export function deltaEOK(a: ColorInput, b: ColorInput): number {
  const x = toLab(a);
  const y = toLab(b);
  return Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b);
}

export type Verdict = "same" | "close" | "different";

export const SAME_BELOW = 0.02;
export const CLOSE_BELOW = 0.06;

export function verdictOf(delta: number): Verdict {
  if (delta < SAME_BELOW) return "same";
  return delta < CLOSE_BELOW ? "close" : "different";
}

type PackageKey =
  | "background"
  | "card"
  | "foreground"
  | "mutedForeground"
  | "border"
  | "primary"
  | "ring"
  | "destructive"
  | "success"
  | "warning"
  | "info";

export interface Compared {
  variable: SemanticVar;
  label: string;
  key: PackageKey;
}

export const COMPARED: readonly Compared[] = [
  { variable: "--background", label: "Page", key: "background" },
  { variable: "--card", label: "Card", key: "card" },
  { variable: "--foreground", label: "Text", key: "foreground" },
  { variable: "--muted-foreground", label: "Secondary text", key: "mutedForeground" },
  { variable: "--border", label: "Border", key: "border" },
  { variable: "--primary", label: "Primary action", key: "primary" },
  { variable: "--ring", label: "Focus ring", key: "ring" },
  { variable: "--destructive", label: "Danger", key: "destructive" },
  { variable: "--success", label: "Success", key: "success" },
  { variable: "--warning", label: "Warning", key: "warning" },
  { variable: "--info", label: "Info", key: "info" },
];

const triplet = (value: string | undefined) => (value ? (parseColor(value)?.hex ?? null) : null);

function factorySystem(mode: Mode): Record<SemanticVar, string> {
  const out = {} as Record<SemanticVar, string>;
  for (const { variable } of COMPARED) out[variable] = triplet(tokenValue(variable, mode)) ?? "";
  return out;
}

/** Hex for each compared variable in a language, or null for an unknown one. */
export function referenceSystem(
  languageId: string,
  mode: Mode,
): Partial<Record<SemanticVar, string>> | null {
  if (languageId === "factory") return factorySystem(mode);
  const pkg = getBuiltInBrandPackage(languageId);
  if (!pkg) return null;
  const semantic = (pkg.modes?.[mode]?.semantic ?? pkg.semantic) as Partial<
    Record<PackageKey, string>
  >;
  // A language that leaves a status out inherits the house one, as its skin does.
  const fallback = factorySystem(mode);
  const out: Partial<Record<SemanticVar, string>> = {};
  for (const { variable, key } of COMPARED) {
    out[variable] = triplet(semantic[key]) ?? fallback[variable];
  }
  return out;
}

export interface CompareRow {
  variable: SemanticVar;
  label: string;
  generated: string;
  reference: string;
  delta: number;
  verdict: Verdict;
}

export function compareSystem(
  palette: SemanticPalette,
  languageId: string,
  mode: Mode,
): CompareRow[] {
  const generated = systemColors(palette, mode);
  const reference = referenceSystem(languageId, mode) ?? {};
  return COMPARED.flatMap(({ variable, label }) => {
    const ref = reference[variable];
    if (!ref) return [];
    const delta = deltaEOK(generated[variable], ref);
    return [
      {
        variable,
        label,
        generated: generated[variable],
        reference: ref,
        delta,
        verdict: verdictOf(delta),
      },
    ];
  });
}

const LADDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

function factoryLadder(prefix: "--blue" | "--neutral", mode: Mode): string[] {
  return LADDER.map((step) =>
    tokenValue(`${prefix}-${step}` as Parameters<typeof tokenValue>[0], mode),
  );
}

/** `neutralRamp` in the Brand Package emitter, evaluated: anchors, then OKLab mixes between them. */
function derivedNeutral(anchors: ReadonlyArray<[number, string]>): string[] {
  return LADDER.map((step) => {
    const exact = anchors.find(([n]) => n === step);
    if (exact) return exact[1];
    const lower = [...anchors].reverse().find(([n]) => n < step);
    const upper = anchors.find(([n]) => n > step);
    if (!lower || !upper) return "";
    const t = Math.round(((step - lower[0]) / (upper[0] - lower[0])) * 100) / 100;
    const a = hexToOklab(lower[1]);
    const b = hexToOklab(upper[1]);
    return oklabToHex({
      L: a.L + (b.L - a.L) * t,
      a: a.a + (b.a - a.a) * t,
      b: a.b + (b.b - a.b) * t,
    });
  });
}

export interface ReferenceLadders {
  /** Only Factory ships one. */
  brand: string[] | null;
  neutral: string[] | null;
}

export function referenceLadders(languageId: string, mode: Mode): ReferenceLadders {
  if (languageId === "factory") {
    return { brand: factoryLadder("--blue", mode), neutral: factoryLadder("--neutral", mode) };
  }
  const pkg = getBuiltInBrandPackage(languageId);
  if (!pkg) return { brand: null, neutral: null };
  const s = pkg.modes?.[mode]?.semantic ?? pkg.semantic;
  const r = pkg.modes?.[mode]?.roles ?? pkg.roles;
  const hex = (value: string) => parseColor(value)?.hex ?? "";
  const anchors: Array<[number, string]> = [
    [1, hex(r?.canvas ?? s.background)],
    [2, hex(r?.surface ?? s.card)],
    [7, hex(r?.border ?? s.border)],
    [11, hex(r?.mutedForeground ?? s.mutedForeground)],
    [12, hex(r?.canvasForeground ?? s.foreground)],
  ];
  if (anchors.some(([, value]) => !value)) return { brand: null, neutral: null };
  return { brand: null, neutral: derivedNeutral(anchors) };
}

export interface LadderRow {
  step: number;
  generated: string;
  reference: string;
  delta: number;
  verdict: Verdict;
}

export function compareLadder(steps: readonly Step[], reference: readonly string[]): LadderRow[] {
  return steps.flatMap((step, index) => {
    const ref = reference[index];
    if (!ref) return [];
    const delta = deltaEOK(step.hex, ref);
    return [
      { step: step.step, generated: step.hex, reference: ref, delta, verdict: verdictOf(delta) },
    ];
  });
}
