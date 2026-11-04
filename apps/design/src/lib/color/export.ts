/**
 * Palette → something a repo or a design file can take.
 *
 *   - CSS custom properties: OKLCH, light on `:root`, dark on `.dark`, and a
 *     `@media (color-gamut: p3)` block for the steps a wide screen can show
 *     richer.
 *   - Tailwind v4: the same variables plus an `@theme inline` map into the
 *     colour namespace, so `bg-brand-9` works.
 *   - DTCG: the Design Tokens format's structured colour — `colorSpace` and
 *     `components` — with the sRGB `hex` alongside as its fallback. Wide steps
 *     store their P3 colour in the components.
 *   - Figma: DTCG again, one file per mode, in sRGB, which is what Figma's
 *     variable import reads.
 *   - TypeScript: hex by role, mode and step, `as const`, for code that cannot
 *     read CSS (canvas charts, OG images, emails).
 */

import { hexToRgb } from "@nebutra/design-tokens/scripts/derive-border-tier.mjs";
import { mapToGamut } from "./gamut";
import { formatOklch, hexToOklch, type Oklch } from "./oklch";
import { type Mode, type Palette, STEP_ROLES, type Step, solidInk } from "./scale";
import type { SemanticPalette } from "./semantic";

const NAME_RE = /^[a-z][a-z0-9-]*$/u;

function assertName(name: string): void {
  if (!NAME_RE.test(name)) {
    throw new Error(`export: name must be lowercase letters, digits and hyphens, got "${name}"`);
  }
}

function block(selector: string, name: string, steps: Step[]): string {
  return `${selector} {\n${scaleLines(name, steps).join("\n")}\n}`;
}

function scaleLines(name: string, steps: readonly Step[]): string[] {
  const lines = steps.map((step) => `  --${name}-${step.step}: ${formatOklch(step.oklch)};`);
  lines.push(`  --${name}-contrast: ${formatOklch(hexToOklch(solidInk(steps)))};`);
  return lines;
}

/**
 * `:root` carries light, `.dark` carries dark — the selector this site's theme
 * switch toggles. `--<name>-contrast` is the label colour for the solid (step 9).
 */
export function toCssVariables(palette: Palette, name: string): string {
  assertName(name);
  return `${block(":root", name, palette.light)}\n\n${block(".dark", name, palette.dark)}\n`;
}

const round = (value: number, digits: number) => Number.parseFloat(value.toFixed(digits));

function oklchComponents({ l, c, h }: Oklch) {
  return [round(l, 4), round(c, 4), round(c < 0.0005 ? 0 : h, 2)];
}

function dtcgColor(hex: string) {
  return {
    colorSpace: "oklch",
    components: oklchComponents(hexToOklch(hex)),
    hex,
  };
}

/** A step's DTCG value: its P3 colour when it is wide, its sRGB colour otherwise. */
function dtcgStep(step: Step) {
  if (!step.wide) return dtcgColor(step.hex);
  return {
    colorSpace: "oklch",
    components: oklchComponents(mapToGamut(step.requested, "p3")),
    hex: step.hex,
  };
}

function dtcgGroup(steps: readonly Step[]) {
  return Object.fromEntries(
    steps.map((step) => [
      String(step.step),
      {
        $value: dtcgStep(step),
        $description: `${STEP_ROLES[step.step - 1]?.label ?? ""}.`,
      },
    ]),
  );
}

function dtcgScale(scale: ExportScale) {
  return {
    $type: "color",
    light: dtcgGroup(scale.light),
    dark: dtcgGroup(scale.dark),
    contrast: {
      light: {
        $value: dtcgColor(solidInk(scale.light)),
        $description: "Label colour on the solid step, light mode.",
      },
      dark: {
        $value: dtcgColor(solidInk(scale.dark)),
        $description: "Label colour on the solid step, dark mode.",
      },
    },
  };
}

/**
 * DTCG (Design Tokens Community Group) format. `$value` is the structured colour
 * object — `colorSpace` plus `components` — with `hex` alongside as the fallback
 * the format defines for exactly this.
 */
export function toDtcg(palette: Palette, name: string): string {
  assertName(name);
  const tree = { [name]: dtcgScale({ name, light: palette.light, dark: palette.dark }) };
  return `${JSON.stringify(tree, null, 2)}\n`;
}

// ── the whole semantic set ──────────────────────────────────────────────────

export interface ExportScale {
  name: string;
  light: readonly Step[];
  dark: readonly Step[];
}

/**
 * The six scales under their export names: brand under the token name the
 * user chose, the others under their role names.
 */
export function scalesOf(palette: SemanticPalette, brandName: string): ExportScale[] {
  assertName(brandName);
  const taken = palette.roles.filter((role) => role.id !== "brand").map((role) => role.id);
  if ((taken as string[]).includes(brandName)) {
    throw new Error(`export: "${brandName}" is already the ${brandName} role's name`);
  }
  return palette.roles.map((role) => ({
    name: role.id === "brand" ? brandName : role.id,
    light: role.light,
    dark: role.dark,
  }));
}

function modeBlock(selector: string, scales: readonly ExportScale[], mode: Mode): string {
  const groups = scales.map((scale) => scaleLines(scale.name, scale[mode]).join("\n"));
  return `${selector} {\n${groups.join("\n\n")}\n}`;
}

function p3Lines(scales: readonly ExportScale[], mode: Mode): string[] {
  return scales.flatMap((scale) =>
    scale[mode]
      .filter((step) => step.wide)
      .map(
        (step) =>
          `    --${scale.name}-${step.step}: ${formatOklch(mapToGamut(step.requested, "p3"))};`,
      ),
  );
}

/**
 * Light on `:root`, dark on `.dark`. Steps that a P3 screen shows richer get a
 * second value inside `@media (color-gamut: p3)`; the first value is already
 * gamut-mapped to sRGB, so no browser has to clip it.
 */
export function toSemanticCss(scales: readonly ExportScale[]): string {
  const parts = [modeBlock(":root", scales, "light"), modeBlock(".dark", scales, "dark")];
  const light = p3Lines(scales, "light");
  const dark = p3Lines(scales, "dark");
  if (light.length + dark.length > 0) {
    const inner: string[] = [];
    if (light.length) inner.push(`  :root {\n${light.join("\n")}\n  }`);
    if (dark.length) inner.push(`  .dark {\n${dark.join("\n")}\n  }`);
    parts.push(`@media (color-gamut: p3) {\n${inner.join("\n\n")}\n}`);
  }
  return `${parts.join("\n\n")}\n`;
}

/** The CSS variables, then `@theme inline` so Tailwind v4 generates `bg-brand-9` and friends. */
export function toTailwind(scales: readonly ExportScale[]): string {
  const theme = scales.map((scale) => {
    const steps = scale.light.map(
      (step) => `  --color-${scale.name}-${step.step}: var(--${scale.name}-${step.step});`,
    );
    steps.push(`  --color-${scale.name}-contrast: var(--${scale.name}-contrast);`);
    return steps.join("\n");
  });
  return `${toSemanticCss(scales)}\n@theme inline {\n${theme.join("\n\n")}\n}\n`;
}

export function toSemanticDtcg(scales: readonly ExportScale[]): string {
  const tree = Object.fromEntries(scales.map((scale) => [scale.name, dtcgScale(scale)]));
  return `${JSON.stringify(tree, null, 2)}\n`;
}

function figmaColor(hex: string) {
  const rgb = (hexToRgb(hex) ?? [0, 0, 0]) as number[];
  return {
    $type: "color",
    $value: {
      colorSpace: "srgb",
      components: rgb.map((channel) => round(channel, 4)),
      alpha: 1,
      hex,
    },
  };
}

/**
 * One mode as a Figma variable import: groups become `brand/9`-style variable
 * names, every token carries its own `$type`, and colours are sRGB.
 */
export function toFigma(scales: readonly ExportScale[], mode: Mode): string {
  const tree = Object.fromEntries(
    scales.map((scale) => [
      scale.name,
      {
        ...Object.fromEntries(scale[mode].map((step) => [String(step.step), figmaColor(step.hex)])),
        contrast: figmaColor(solidInk(scale[mode])),
      },
    ]),
  );
  return `${JSON.stringify(tree, null, 2)}\n`;
}

export function toTypeScript(scales: readonly ExportScale[]): string {
  const byStep = (steps: readonly Step[]) =>
    Object.fromEntries(steps.map((step) => [String(step.step), step.hex]));
  const data = Object.fromEntries(
    scales.map((scale) => [
      scale.name,
      {
        light: byStep(scale.light),
        dark: byStep(scale.dark),
        contrast: { light: solidInk(scale.light), dark: solidInk(scale.dark) },
      },
    ]),
  );
  return [
    "/** sRGB hex by role, mode and step, for code that cannot read CSS variables. */",
    `export const palette = ${JSON.stringify(data, null, 2)} as const;`,
    "",
    "export type PaletteRole = keyof typeof palette;",
    "",
  ].join("\n");
}

export type ExportFormat = "css" | "tailwind" | "dtcg" | "figma" | "ts";

export const EXPORT_FORMATS: readonly { id: ExportFormat; label: string }[] = [
  { id: "css", label: "CSS" },
  { id: "tailwind", label: "Tailwind v4" },
  { id: "dtcg", label: "DTCG" },
  { id: "figma", label: "Figma" },
  { id: "ts", label: "TypeScript" },
];

export interface ExportedFile {
  filename: string;
  mime: string;
  text: string;
}

/** `mode` only matters for Figma, which imports one mode per file. */
export function exportFile(
  format: ExportFormat,
  scales: readonly ExportScale[],
  mode: Mode,
): ExportedFile {
  switch (format) {
    case "css":
      return { filename: "palette.css", mime: "text/css", text: toSemanticCss(scales) };
    case "tailwind":
      return { filename: "palette.tailwind.css", mime: "text/css", text: toTailwind(scales) };
    case "dtcg":
      return {
        filename: "palette.tokens.json",
        mime: "application/json",
        text: toSemanticDtcg(scales),
      };
    case "figma":
      return {
        filename: mode === "dark" ? "Dark.tokens.json" : "Light.tokens.json",
        mime: "application/json",
        text: toFigma(scales, mode),
      };
    case "ts":
      return { filename: "palette.ts", mime: "text/plain", text: toTypeScript(scales) };
  }
}
