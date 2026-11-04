/**
 * Generated roles → the variables the system's components actually read.
 *
 * `@nebutra/ui` colours everything through shadcn-style semantic variables
 * (`--background`, `--primary`, `--border`…) held as bare HSL channel
 * triplets and wrapped in `hsl()` by the Tailwind theme, plus the `--neutral-N`
 * and `--blue-N` ladders. Setting those on an element repaints every component
 * under it — which is how the preview shows real components in the generated
 * palette without touching the rest of the page.
 *
 * The assignments follow the house language: the page is neutral 2 in light
 * with a neutral 1 card lifted off it (neutral 1 / 2 in dark), text is 12 and
 * 11, the primary action and the focus ring are the brand solid. `SYSTEM_PAIRS`
 * are the pairings those components put on screen, measured with both models.
 */

import { hexToRgb } from "@nebutra/design-tokens/scripts/derive-border-tier.mjs";
import { apcaLc, wcagContrast } from "./contrast";
import { type Mode, solidInk } from "./scale";
import type { RoleId, SemanticPalette } from "./semantic";

const trim = (value: number) => String(Number.parseFloat(value.toFixed(1)));

/** `#rrggbb` → `"h s% l%"`, one decimal, as the token files write it. */
export function hexToHslChannels(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) throw new Error(`hexToHslChannels: not a #rrggbb hex: ${hex}`);
  const [r, g, b] = rgb as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return `0 0% ${trim(l * 100)}%`;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return `${trim((h * 60 + 360) % 360)} ${trim(s * 100)}% ${trim(l * 100)}%`;
}

export type SemanticVar =
  | "--background"
  | "--foreground"
  | "--card"
  | "--card-foreground"
  | "--popover"
  | "--popover-foreground"
  | "--muted"
  | "--muted-foreground"
  | "--secondary"
  | "--secondary-foreground"
  | "--accent"
  | "--accent-foreground"
  | "--border"
  | "--input"
  | "--ring"
  | "--primary"
  | "--primary-foreground"
  | "--destructive"
  | "--destructive-foreground"
  | "--destructive-strong"
  | "--success"
  | "--success-foreground"
  | "--success-strong"
  | "--warning"
  | "--warning-foreground"
  | "--warning-strong"
  | "--info"
  | "--info-foreground"
  | "--info-strong";

export interface Assignment {
  variable: SemanticVar;
  role: RoleId;
  /** A step number, or "ink": the label colour for that role's solid. */
  step: number | "ink";
  /** When dark mode takes a different step. */
  dark?: number;
}

export const ASSIGNMENTS: readonly Assignment[] = [
  { variable: "--background", role: "neutral", step: 2, dark: 1 },
  { variable: "--foreground", role: "neutral", step: 12 },
  { variable: "--card", role: "neutral", step: 1, dark: 2 },
  { variable: "--card-foreground", role: "neutral", step: 12 },
  { variable: "--popover", role: "neutral", step: 1, dark: 2 },
  { variable: "--popover-foreground", role: "neutral", step: 12 },
  { variable: "--muted", role: "neutral", step: 3 },
  { variable: "--muted-foreground", role: "neutral", step: 11 },
  { variable: "--secondary", role: "neutral", step: 3 },
  { variable: "--secondary-foreground", role: "neutral", step: 12 },
  { variable: "--accent", role: "neutral", step: 4 },
  { variable: "--accent-foreground", role: "neutral", step: 12 },
  { variable: "--border", role: "neutral", step: 5 },
  { variable: "--input", role: "neutral", step: 6 },
  { variable: "--ring", role: "brand", step: 9 },
  { variable: "--primary", role: "brand", step: 9 },
  { variable: "--primary-foreground", role: "brand", step: "ink" },
  { variable: "--destructive", role: "danger", step: 9 },
  { variable: "--destructive-foreground", role: "danger", step: "ink" },
  { variable: "--destructive-strong", role: "danger", step: 11 },
  { variable: "--success", role: "success", step: 9 },
  { variable: "--success-foreground", role: "success", step: "ink" },
  { variable: "--success-strong", role: "success", step: 11 },
  { variable: "--warning", role: "warning", step: 9 },
  { variable: "--warning-foreground", role: "warning", step: "ink" },
  { variable: "--warning-strong", role: "warning", step: 11 },
  { variable: "--info", role: "info", step: 9 },
  { variable: "--info-foreground", role: "info", step: "ink" },
  { variable: "--info-strong", role: "info", step: 11 },
];

/** Hex for every semantic variable in one mode. */
export function systemColors(palette: SemanticPalette, mode: Mode): Record<SemanticVar, string> {
  const out = {} as Record<SemanticVar, string>;
  for (const assignment of ASSIGNMENTS) {
    const role = palette.roles.find((entry) => entry.id === assignment.role);
    const steps = role?.[mode] ?? [];
    const step = mode === "dark" ? (assignment.dark ?? assignment.step) : assignment.step;
    out[assignment.variable] = step === "ink" ? solidInk(steps) : (steps[step - 1]?.hex ?? "");
  }
  return out;
}

// The ladder variables, spelled out (not templated) so the defined-css-vars
// guard can see every property the preview sets at runtime.
const NEUTRAL_VARS = [
  "--neutral-1",
  "--neutral-2",
  "--neutral-3",
  "--neutral-4",
  "--neutral-5",
  "--neutral-6",
  "--neutral-7",
  "--neutral-8",
  "--neutral-9",
  "--neutral-10",
  "--neutral-11",
  "--neutral-12",
] as const;
const BLUE_VARS = [
  "--blue-1",
  "--blue-2",
  "--blue-3",
  "--blue-4",
  "--blue-5",
  "--blue-6",
  "--blue-7",
  "--blue-8",
  "--blue-9",
  "--blue-10",
  "--blue-11",
  "--blue-12",
] as const;

/**
 * Skins declare these on `html[data-brand]` as `hsl(var(--primary))` and the
 * like. A custom property resolves its `var()` where it is declared, so a
 * nested scope inherits the page's colour, not its own, unless it re-declares
 * them. These are the ones the button, badge and focus recipes read.
 */
const RECIPE_VARS: Record<string, string> = {
  "--btn-default-bg": "hsl(var(--primary))",
  "--btn-default-fg": "hsl(var(--primary-foreground))",
  "--btn-default-hover-bg": "color-mix(in srgb, hsl(var(--primary)) 90%, transparent)",
  "--badge-default-bg": "hsl(var(--brand-mark))",
  "--badge-default-fg": "hsl(var(--brand-mark-foreground))",
  "--badge-default-hover-bg": "color-mix(in srgb, hsl(var(--brand-mark)) 80%, transparent)",
  "--focus-ring": "0 0 0 2px hsl(var(--ring) / 0.4)",
};

/**
 * Inline custom properties that repaint a subtree in the palette: semantic
 * triplets, the sidebar set, both ladders and the recipe re-declarations.
 */
export function systemVars(palette: SemanticPalette, mode: Mode): Record<string, string> {
  const colors = systemColors(palette, mode);
  const vars: Record<string, string> = {};
  for (const [name, hex] of Object.entries(colors)) vars[name] = hexToHslChannels(hex);

  vars["--sidebar"] = vars["--background"] ?? "";
  vars["--sidebar-foreground"] = vars["--foreground"] ?? "";
  vars["--sidebar-primary"] = vars["--primary"] ?? "";
  vars["--sidebar-primary-foreground"] = vars["--primary-foreground"] ?? "";
  vars["--sidebar-accent"] = vars["--accent"] ?? "";
  vars["--sidebar-accent-foreground"] = vars["--accent-foreground"] ?? "";
  vars["--sidebar-border"] = vars["--border"] ?? "";
  vars["--sidebar-ring"] = vars["--ring"] ?? "";
  vars["--brand-mark"] = vars["--primary"] ?? "";
  vars["--brand-mark-foreground"] = vars["--primary-foreground"] ?? "";
  vars["--role-action"] = vars["--primary"] ?? "";
  vars["--role-action-fg"] = vars["--primary-foreground"] ?? "";

  const neutral = palette.roles.find((role) => role.id === "neutral")?.[mode] ?? [];
  const brand = palette.roles.find((role) => role.id === "brand")?.[mode] ?? [];
  NEUTRAL_VARS.forEach((name, index) => {
    vars[name] = neutral[index]?.hex ?? "";
  });
  BLUE_VARS.forEach((name, index) => {
    vars[name] = brand[index]?.hex ?? "";
  });
  vars["--blue-contrast"] = brand.length ? solidInk(brand) : "";

  return { ...vars, ...RECIPE_VARS };
}

export interface SystemPairSpec {
  id: string;
  label: string;
  fg: SemanticVar;
  bg: SemanticVar;
  kind: "text" | "ui";
  wcagMin: number;
  apcaMin: number;
}

/**
 * Bars: WCAG 2.2 AA 4.5:1 for text and 3:1 for non-text UI (SC 1.4.11).
 * APCA (Bronze, simple mode): Lc 75 body text, Lc 60 other content text and
 * labels, Lc 45 non-text UI.
 */
export const SYSTEM_PAIRS: readonly SystemPairSpec[] = [
  {
    id: "body",
    label: "Body text on the page",
    fg: "--foreground",
    bg: "--background",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 75,
  },
  {
    id: "body-card",
    label: "Body text on a card",
    fg: "--card-foreground",
    bg: "--card",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 75,
  },
  {
    id: "secondary",
    label: "Secondary text on the page",
    fg: "--muted-foreground",
    bg: "--background",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "secondary-card",
    label: "Secondary text on a card",
    fg: "--muted-foreground",
    bg: "--card",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "secondary-muted",
    label: "Secondary text on a muted fill",
    fg: "--muted-foreground",
    bg: "--muted",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "on-primary",
    label: "Label on the primary button",
    fg: "--primary-foreground",
    bg: "--primary",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "link",
    label: "Brand text and links on the page",
    fg: "--primary",
    bg: "--background",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "on-destructive",
    label: "Label on the destructive button",
    fg: "--destructive-foreground",
    bg: "--destructive",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "danger-text",
    label: "Error text on the page",
    fg: "--destructive-strong",
    bg: "--background",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "success-text",
    label: "Success text on the page",
    fg: "--success-strong",
    bg: "--background",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "warning-text",
    label: "Warning text on the page",
    fg: "--warning-strong",
    bg: "--background",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "info-text",
    label: "Info text on the page",
    fg: "--info-strong",
    bg: "--background",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "on-warning",
    label: "Label on a warning badge",
    fg: "--warning-foreground",
    bg: "--warning",
    kind: "text",
    wcagMin: 4.5,
    apcaMin: 60,
  },
  {
    id: "ring",
    label: "Focus ring on the page",
    fg: "--ring",
    bg: "--background",
    kind: "ui",
    wcagMin: 3,
    apcaMin: 45,
  },
  {
    id: "input-border",
    label: "Input border on the page",
    fg: "--input",
    bg: "--background",
    kind: "ui",
    wcagMin: 3,
    apcaMin: 45,
  },
];

export interface SystemPairResult extends SystemPairSpec {
  fgHex: string;
  bgHex: string;
  wcag: number;
  apca: number;
  passesWcag: boolean;
  passesApca: boolean;
}

export function systemPairs(palette: SemanticPalette, mode: Mode): SystemPairResult[] {
  const colors = systemColors(palette, mode);
  return SYSTEM_PAIRS.map((spec) => {
    const fgHex = colors[spec.fg];
    const bgHex = colors[spec.bg];
    const wcag = wcagContrast(fgHex, bgHex);
    const apca = apcaLc(fgHex, bgHex);
    return {
      ...spec,
      fgHex,
      bgHex,
      wcag,
      apca,
      passesWcag: wcag >= spec.wcagMin,
      passesApca: Math.abs(apca) >= spec.apcaMin,
    };
  });
}
