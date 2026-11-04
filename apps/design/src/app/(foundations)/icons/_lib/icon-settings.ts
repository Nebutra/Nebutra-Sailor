/**
 * IconBox state as data: the controls, how they round-trip through the URL,
 * and the snippets they produce.
 *
 * One rule runs through it: a value at its default is never written, to the
 * URL or to a snippet. A plain link stays plain, and `<Check />` is the snippet
 * for an icon nobody changed.
 */

import { CATEGORIES, type CategoryId, DRAWINGS } from "./icon-catalog";
import type { DrawingKind, LineCap, LineJoin, StrokeOverride } from "./icon-svg";

export type ToneId = "foreground" | "muted" | "brand" | "success" | "warning" | "danger";

/**
 * Semantic text classes, so a copied snippet follows the theme and the design
 * language instead of freezing a colour. Foreground adds no class: an icon
 * inherits the text colour around it, which is what foreground means in place.
 * Brand is `--brand-mark`, the language's brand role. The VI identity blue is
 * reserved for the logo and is lint-banned on component surfaces.
 */
export const TONES: readonly {
  id: ToneId;
  label: string;
  className: string | null;
  token: string;
}[] = [
  { id: "foreground", label: "Foreground", className: null, token: "currentColor" },
  { id: "muted", label: "Muted", className: "text-muted-foreground", token: "--muted-foreground" },
  { id: "brand", label: "Brand", className: "text-brand-mark", token: "--brand-mark" },
  { id: "success", label: "Success", className: "text-success-strong", token: "--success-strong" },
  { id: "warning", label: "Warning", className: "text-warning-strong", token: "--warning-strong" },
  {
    id: "danger",
    label: "Danger",
    className: "text-destructive-strong",
    token: "--destructive-strong",
  },
];

export const LINE_CAPS: readonly LineCap[] = ["butt", "round", "square"];
export const LINE_JOINS: readonly LineJoin[] = ["miter", "round", "bevel"];

/** Rendered size in px. The package's own default is 16; the box opens a step up so the drawing reads. */
export const SIZE = { min: 16, max: 64, step: 4, initial: 24, packageDefault: 16 } as const;
/** Stroke width in the glyph's 16-unit space. Geist ships its strokes at 1.5. */
export const STROKE = { min: 0.5, max: 3, step: 0.25, geist: 1.5 } as const;

export interface IconStyle {
  size: number;
  /** `null` everywhere below means "as the icon ships it". */
  stroke: number | null;
  cap: LineCap | null;
  join: LineJoin | null;
  tone: ToneId;
}

/** Everything that changes how a glyph looks, and nothing that changes which glyphs are shown. */
export interface IconLook extends IconStyle {
  grid: boolean;
}

export interface IconBoxState extends IconLook {
  query: string;
  category: CategoryId | "all";
  drawing: DrawingKind | "all";
  /** The icon open in the detail panel. */
  icon: string | null;
}

export const DEFAULT_STATE: IconBoxState = {
  query: "",
  category: "all",
  drawing: "all",
  size: SIZE.initial,
  stroke: null,
  cap: null,
  join: null,
  tone: "foreground",
  grid: false,
  icon: null,
};

// ── URL ─────────────────────────────────────────────────────────────────────

function snap(value: number, { min, max, step }: { min: number; max: number; step: number }) {
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round((clamped - min) / step) * step + min;
}

function number(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function oneOf<T extends string>(raw: string | null, options: readonly T[]): T | null {
  return raw !== null && (options as readonly string[]).includes(raw) ? (raw as T) : null;
}

/** State from a query string. Anything unknown or malformed falls back to its default. */
export function readState(
  search: string | URLSearchParams,
  isIcon: (name: string) => boolean,
): IconBoxState {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const size = number(params.get("size"));
  const stroke = number(params.get("stroke"));
  const icon = params.get("icon");
  return {
    query: params.get("q") ?? DEFAULT_STATE.query,
    category:
      oneOf(
        params.get("category"),
        CATEGORIES.map((category) => category.id),
      ) ?? DEFAULT_STATE.category,
    drawing:
      oneOf(
        params.get("drawing"),
        DRAWINGS.map((drawing) => drawing.id),
      ) ?? DEFAULT_STATE.drawing,
    size: size === null ? DEFAULT_STATE.size : snap(size, SIZE),
    stroke: stroke === null ? DEFAULT_STATE.stroke : snap(stroke, STROKE),
    cap: oneOf(params.get("cap"), LINE_CAPS),
    join: oneOf(params.get("join"), LINE_JOINS),
    tone:
      oneOf(
        params.get("color"),
        TONES.map((tone) => tone.id),
      ) ?? DEFAULT_STATE.tone,
    grid: params.get("grid") === "1",
    icon: icon && isIcon(icon) ? icon : null,
  };
}

/** `?q=…&size=…` with only what differs from the defaults, in a fixed order; `""` for none. */
export function writeState(state: IconBoxState): string {
  const params = new URLSearchParams();
  const query = state.query.trim();
  if (query) params.set("q", query);
  if (state.category !== DEFAULT_STATE.category) params.set("category", state.category);
  if (state.drawing !== DEFAULT_STATE.drawing) params.set("drawing", state.drawing);
  if (state.size !== DEFAULT_STATE.size) params.set("size", String(state.size));
  if (state.stroke !== null) params.set("stroke", String(state.stroke));
  if (state.cap !== null) params.set("cap", state.cap);
  if (state.join !== null) params.set("join", state.join);
  if (state.tone !== DEFAULT_STATE.tone) params.set("color", state.tone);
  if (state.grid) params.set("grid", "1");
  if (state.icon) params.set("icon", state.icon);
  const search = params.toString();
  return search ? `?${search}` : "";
}

// ── stroke ──────────────────────────────────────────────────────────────────

/** The parts of the stroke that were changed, or null when it is as shipped. */
export function strokeOverride(style: IconStyle): StrokeOverride | null {
  if (style.stroke === null && style.cap === null && style.join === null) return null;
  return { width: style.stroke, cap: style.cap, join: style.join };
}

/**
 * Geist sets stroke width, cap and join on each path, so a prop on the
 * component's root `<svg>` never reaches them. A descendant rule does, and in
 * Tailwind v4 that is the `**:` variant with an arbitrary property.
 */
export function strokeClasses(style: IconStyle): string[] {
  const classes: string[] = [];
  if (style.stroke !== null) classes.push(`**:[stroke-width:${style.stroke}]`);
  if (style.cap !== null) classes.push(`**:[stroke-linecap:${style.cap}]`);
  if (style.join !== null) classes.push(`**:[stroke-linejoin:${style.join}]`);
  return classes;
}

// ── snippets ────────────────────────────────────────────────────────────────

const PACKAGE = "@nebutra/icons";
/** Biome's line width for this repository. */
const LINE_WIDTH = 100;

/** One import for any number of icons, sorted and de-duplicated, wrapped the way Biome would. */
export function importLine(names: readonly string[]): string {
  const sorted = [...new Set(names)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const line = `import { ${sorted.join(", ")} } from "${PACKAGE}";`;
  if (line.length <= LINE_WIDTH) return line;
  return `import {\n${sorted.map((name) => `  ${name},`).join("\n")}\n} from "${PACKAGE}";`;
}

/** The JSX element with only the props that differ from the package's defaults. */
export function jsxSnippet(
  name: string,
  style: IconStyle,
  { strokeEditable }: { strokeEditable: boolean },
): string {
  const props: string[] = [];
  if (style.size !== SIZE.packageDefault) props.push(`size={${style.size}}`);
  const classes = [
    TONES.find((tone) => tone.id === style.tone)?.className,
    ...(strokeEditable ? strokeClasses(style) : []),
  ].filter(Boolean);
  if (classes.length > 0) props.push(`className="${classes.join(" ")}"`);
  return props.length === 0 ? `<${name} />` : `<${name} ${props.join(" ")} />`;
}

// ── grid ────────────────────────────────────────────────────────────────────

/**
 * Units of the 16-unit design grid between two dots at a rendered size. A dot
 * every unit at 16px is a dot every pixel, which reads as a grey square, so
 * the grid thins to every 2 or 4 units until dots sit at least 3px apart. The
 * step always divides 16, so the last dot lands on the glyph's edge.
 */
export function gridStep(size: number): 1 | 2 | 4 {
  const unit = size / 16;
  if (unit >= 3) return 1;
  if (unit * 2 >= 3) return 2;
  return 4;
}

// ── asking for an icon ──────────────────────────────────────────────────────

/**
 * A new-issue link on the repository, built from the brand metadata (the
 * GitHub organisation and the brand name), so a rebrand moves it with
 * everything else.
 */
export function iconRequestUrl(meta: { github: string; name: string }, query: string): string {
  const wanted = query.trim();
  const params = new URLSearchParams({
    title: wanted ? `Icon request: ${wanted}` : "Icon request",
    body: [
      wanted ? `Searched IconBox for: ${wanted}` : "Searched IconBox and found nothing suitable.",
      "",
      "What the icon is for:",
      "",
      "Where it would be used:",
    ].join("\n"),
  });
  return `${meta.github.replace(/\/+$/u, "")}/${meta.name}-Sailor/issues/new?${params}`;
}
