/**
 * The drawing behind each icon, read without a DOM.
 *
 * Every @nebutra/icons export is a `forwardRef` whose render function returns
 * the `<svg>` element tree. Calling that function gives the drawing itself,
 * which is all IconBox needs: how the glyph is painted (filled, stroked or in
 * its own colours), and markup to paste or download. The markup is written from
 * the same tree React renders, so a copied or downloaded SVG cannot disagree
 * with the preview. The test checks that attribute for attribute.
 */

export interface SvgNode {
  type: string;
  props: Record<string, unknown>;
  children: SvgNode[];
}

export type DrawingKind = "fill" | "stroke" | "color";
export type LineCap = "butt" | "round" | "square";
export type LineJoin = "miter" | "round" | "bevel";

/** A changed stroke. `null` in a field leaves that part as the icon ships it. */
export interface StrokeOverride {
  width: number | null;
  cap: LineCap | null;
  join: LineJoin | null;
}

type Render = (props: Record<string, never>, ref: null) => unknown;

/** The element tree of an icon component, or null for anything that is not one. */
export function iconTree(icon: unknown): SvgNode | null {
  if (!icon || typeof icon !== "object") return null;
  const render = (icon as { render?: unknown }).render;
  if (typeof render !== "function") return null;
  const node = toNode((render as Render)({}, null));
  return node?.type === "svg" ? node : null;
}

function toNode(element: unknown): SvgNode | null {
  if (!element || typeof element !== "object") return null;
  const { type, props } = element as { type?: unknown; props?: Record<string, unknown> };
  if (typeof type !== "string") return null;
  const { children, ref: _ref, ...rest } = props ?? {};
  const list = Array.isArray(children) ? children.flat(Number.POSITIVE_INFINITY) : [children];
  return {
    type,
    props: rest,
    children: list.map(toNode).filter((child): child is SvgNode => child !== null),
  };
}

// ── how it is painted ───────────────────────────────────────────────────────

export interface Drawing {
  kind: DrawingKind;
  /** Visible shapes with a stroke, and with a fill. One shape can be both. */
  stroked: number;
  filled: number;
  /** The stroke as shipped, de-duplicated and sorted: what "as shipped" means for this icon. */
  widths: number[];
  caps: string[];
  joins: string[];
}

/** Elements whose content is never painted directly: definitions, masks, clips, gradients. */
const UNPAINTED = new Set([
  "defs",
  "mask",
  "clipPath",
  "linearGradient",
  "radialGradient",
  "pattern",
]);
const SHAPES = new Set(["path", "circle", "rect", "ellipse", "line", "polyline", "polygon"]);

interface Paint {
  fill: string;
  stroke: string;
  width: number;
  cap: string;
  join: string;
}

const visible = (paint: string) => paint !== "none" && paint !== "transparent";
const isCurrent = (paint: string) => paint.toLowerCase() === "currentcolor";

/** An attribute, unless the element's inline style sets the same property (style wins). */
function own(node: SvgNode, key: string): unknown {
  const style = node.props.style as Record<string, unknown> | undefined;
  return style?.[key] ?? node.props[key];
}

/**
 * Walks the tree with the inheritance the renderer applies: fill, stroke and
 * the stroke properties flow from `<svg>` and `<g>` down to shapes. SVG's
 * initial values are fill black, stroke none, width 1, butt caps, miter joins.
 */
export function drawingOf(tree: SvgNode): Drawing {
  let stroked = 0;
  let filled = 0;
  let fixed = false;
  const widths = new Set<number>();
  const caps = new Set<string>();
  const joins = new Set<string>();

  const walk = (node: SvgNode, inherited: Paint) => {
    if (UNPAINTED.has(node.type)) return;
    const paint: Paint = {
      fill: String(own(node, "fill") ?? inherited.fill),
      stroke: String(own(node, "stroke") ?? inherited.stroke),
      width: Number(own(node, "strokeWidth") ?? inherited.width),
      cap: String(own(node, "strokeLinecap") ?? inherited.cap),
      join: String(own(node, "strokeLinejoin") ?? inherited.join),
    };
    if (SHAPES.has(node.type)) {
      if (visible(paint.fill)) {
        filled += 1;
        if (!isCurrent(paint.fill)) fixed = true;
      }
      if (visible(paint.stroke)) {
        stroked += 1;
        if (!isCurrent(paint.stroke)) fixed = true;
        widths.add(paint.width);
        caps.add(paint.cap);
        joins.add(paint.join);
      }
    }
    for (const child of node.children) walk(child, paint);
  };
  walk(tree, { fill: "black", stroke: "none", width: 1, cap: "butt", join: "miter" });

  return {
    kind: fixed ? "color" : stroked > 0 ? "stroke" : "fill",
    stroked,
    filled,
    widths: [...widths].sort((a, b) => a - b),
    caps: [...caps].sort(),
    joins: [...joins].sort(),
  };
}

// ── markup ──────────────────────────────────────────────────────────────────

export interface SvgOptions {
  /** Rendered width and height in px. */
  size: number;
  stroke?: StrokeOverride | null;
  /** Replaces currentColor, for a file that will be opened with no text around it. */
  paint?: string | null;
  /** Resolves `var(--x)` to a value; unresolved references are left as written. */
  resolveVar?: ((name: string) => string | undefined) | null;
  /** Prefixes every id and every reference to one, so two icons can share a document. */
  idPrefix?: string | null;
}

/** React props that are camelCase in SVG itself; every other camelCase prop is kebab-case. */
const CAMEL_ATTRIBUTES = new Set([
  "viewBox",
  "gradientUnits",
  "gradientTransform",
  "patternUnits",
  "patternContentUnits",
  "patternTransform",
  "clipPathUnits",
  "maskUnits",
  "maskContentUnits",
  "preserveAspectRatio",
  "spreadMethod",
  "pathLength",
]);
const NAMESPACED: Record<string, string> = {
  xlinkHref: "xlink:href",
  xmlnsXlink: "xmlns:xlink",
  xmlSpace: "xml:space",
};
/** Root props that only mean something to React or to the page the icon sits in. */
const DROPPED = new Set(["aria-hidden", "className", "style", "width", "height", "xmlns"]);

const STROKE_PROPS = {
  width: "strokeWidth",
  cap: "strokeLinecap",
  join: "strokeLinejoin",
} as const;

function attributeName(prop: string): string {
  if (CAMEL_ATTRIBUTES.has(prop)) return prop;
  return NAMESPACED[prop] ?? prop.replace(/[A-Z]/gu, (char) => `-${char.toLowerCase()}`);
}

function escapeAttr(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function transformValue(value: string, options: SvgOptions): string {
  let out = value;
  if (options.paint) out = out.replace(/currentColor/giu, options.paint);
  const resolve = options.resolveVar;
  if (resolve) {
    out = out.replace(
      /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/gu,
      (match, name: string, fallback?: string) => resolve(name) ?? fallback?.trim() ?? match,
    );
  }
  const prefix = options.idPrefix;
  if (prefix) out = out.replace(/url\(#([^)]+)\)/gu, `url(#${prefix}-$1)`);
  return out;
}

function styleText(
  style: Record<string, unknown>,
  options: SvgOptions,
  stroke: StrokeOverride | null,
) {
  const entries = Object.entries(style).map(([key, value]): [string, unknown] => {
    const override = strokeFor(key, stroke);
    return [key, override ?? value];
  });
  return entries
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${attributeName(key)}:${transformValue(String(value), options)}`)
    .join(";");
}

function strokeFor(prop: string, stroke: StrokeOverride | null): string | null {
  if (!stroke) return null;
  if (prop === STROKE_PROPS.width && stroke.width !== null) return String(stroke.width);
  if (prop === STROKE_PROPS.cap && stroke.cap !== null) return stroke.cap;
  if (prop === STROKE_PROPS.join && stroke.join !== null) return stroke.join;
  return null;
}

/** `key="value"` pairs in the order the component wrote them, with overrides applied in place. */
function attributes(
  props: Record<string, unknown>,
  options: SvgOptions,
  stroke: StrokeOverride | null,
  extra: [string, string][] = [],
): string[] {
  const out: string[] = [];
  for (const [prop, raw] of Object.entries(props)) {
    if (raw === undefined || raw === null || raw === false) continue;
    let value: string;
    if (prop === "style") {
      value = styleText(raw as Record<string, unknown>, options, stroke);
      if (!value) continue;
    } else if (prop === "id" && options.idPrefix) {
      value = `${options.idPrefix}-${String(raw)}`;
    } else if ((prop === "href" || prop === "xlinkHref") && options.idPrefix) {
      value = String(raw).replace(/^#/u, `#${options.idPrefix}-`);
    } else {
      value = strokeFor(prop, stroke) ?? transformValue(String(raw), options);
    }
    out.push(`${attributeName(prop)}="${escapeAttr(value)}"`);
  }
  for (const [name, value] of extra) out.push(`${name}="${escapeAttr(value)}"`);
  return out;
}

function element(
  node: SvgNode,
  depth: number,
  options: SvgOptions,
  stroke: StrokeOverride | null,
): string[] {
  const pad = "  ".repeat(depth);
  const attrs = attributes(node.props, options, stroke);
  const open = `${pad}<${node.type}${attrs.length ? ` ${attrs.join(" ")}` : ""}`;
  if (node.children.length === 0) return [`${open} />`];
  return [
    `${open}>`,
    ...node.children.flatMap((child) => element(child, depth + 1, options, stroke)),
    `${pad}</${node.type}>`,
  ];
}

/**
 * Root attributes for an override: replace the stroke properties the root
 * already sets, append the ones it does not. Descendants that set their own
 * value are overridden where they stand (see `strokeFor`), and the rest
 * inherit from the root, which is exactly what a `**:` CSS rule does.
 */
function rootStrokeExtras(props: Record<string, unknown>, stroke: StrokeOverride | null) {
  const extra: [string, string][] = [];
  if (!stroke) return extra;
  for (const key of ["width", "cap", "join"] as const) {
    const value = stroke[key];
    if (value !== null && !(STROKE_PROPS[key] in props)) {
      extra.push([attributeName(STROKE_PROPS[key]), String(value)]);
    }
  }
  return extra;
}

function activeStroke(stroke: StrokeOverride | null | undefined): StrokeOverride | null {
  if (!stroke) return null;
  return stroke.width === null && stroke.cap === null && stroke.join === null ? null : stroke;
}

/** A standalone `<svg>` document: one element per line, two-space indent. */
export function serializeSvg(tree: SvgNode, options: SvgOptions): string {
  const stroke = activeStroke(options.stroke);
  const kept = Object.fromEntries(Object.entries(tree.props).filter(([key]) => !DROPPED.has(key)));
  const attrs = [
    'xmlns="http://www.w3.org/2000/svg"',
    `width="${options.size}"`,
    `height="${options.size}"`,
    ...attributes(kept, options, stroke, rootStrokeExtras(kept, stroke)),
  ];
  return [
    `<svg ${attrs.join(" ")}>`,
    ...tree.children.flatMap((child) => element(child, 1, options, stroke)),
    "</svg>",
  ].join("\n");
}

/**
 * One file holding many icons as `<symbol>`s, used as
 * `<svg><use href="icons.svg#arrow-up" /></svg>`. Paint stays currentColor so
 * the page's CSS colours each use; symbols carry no size, the `<svg>` around the
 * `<use>` does. Each symbol's ids are prefixed with its own id.
 */
export function spriteSvg(
  symbols: readonly { id: string; tree: SvgNode; stroke?: StrokeOverride | null }[],
): string {
  const lines = ['<svg xmlns="http://www.w3.org/2000/svg">'];
  for (const symbol of symbols) {
    const stroke = activeStroke(symbol.stroke);
    const options: SvgOptions = { size: 0, idPrefix: symbol.id };
    const kept = Object.fromEntries(
      Object.entries(symbol.tree.props).filter(([key]) => !DROPPED.has(key)),
    );
    // viewBox first, so the symbol reads `id`, `viewBox`, then paint.
    const { viewBox, ...rest } = kept;
    const attrs = [
      `id="${escapeAttr(symbol.id)}"`,
      ...(viewBox ? [`viewBox="${escapeAttr(String(viewBox))}"`] : []),
      ...attributes(rest, { size: 0 }, stroke, rootStrokeExtras(rest, stroke)),
    ];
    lines.push(`  <symbol ${attrs.join(" ")}>`);
    for (const child of symbol.tree.children) lines.push(...element(child, 2, options, stroke));
    lines.push("  </symbol>");
  }
  lines.push("</svg>");
  return lines.join("\n");
}

// ── raster ──────────────────────────────────────────────────────────────────

export const PNG_SCALES = [1, 2, 3] as const;
export type PngScale = (typeof PNG_SCALES)[number];

/**
 * Pixel size and file name for a PNG. The SVG handed to the canvas is
 * serialised at the target width already, so the browser rasterises the vector
 * at full resolution instead of scaling up a small bitmap.
 */
export function pngPlan(slug: string, size: number, scale: PngScale) {
  const px = Math.round(size * scale);
  return {
    width: px,
    height: px,
    filename: scale === 1 ? `${slug}-${size}.png` : `${slug}-${size}@${scale}x.png`,
  };
}
