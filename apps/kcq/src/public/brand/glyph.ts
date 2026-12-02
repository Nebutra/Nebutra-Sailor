/**
 * The canonical KCQ Candle-Chevron K glyph on a 16-unit grid (matching upstream
 * `packages/vue/src/brandMark.ts` on 256×256): a chunky candlestick monolith on the left
 * (`6.25 × 7.75u` body, `2 × 14u` wick) separated by a `1.0u` optical channel from parallel `59.7°`
 * chevron arms on the right. Every rendering of the mark reads this one definition: the favicon,
 * the nav lockup, the hero light emitter (as SDF segments), the dot-matrix boot/agent field and
 * the OG image. Nothing redraws it by hand.
 */
export const GLYPH_GRID = 16;

export interface GlyphRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Left candlestick monolith (`2 × 14u` wick, `6.25 × 7.75u` body) + right chevron polygon. */
export const GLYPH = {
  wick: { x: 2.875, y: 1, width: 2, height: 14 },
  body: { x: 0.75, y: 4.125, width: 6.25, height: 7.75 },
  chevron: [
    [11.25, 1],
    [15.25, 1],
    [11.125, 8],
    [15.25, 15],
    [11.25, 15],
    [8, 9.5],
    [8, 6.5],
  ] as readonly (readonly [number, number])[],
} as const;

const CANONICAL_PATH_16 =
  "M2.875 1H4.875V4.125H7V11.875H4.875V15H2.875V11.875H0.75V4.125H2.875ZM11.25 1H15.25L11.125 8L15.25 15H11.25L8 9.5V6.5Z";

const CANONICAL_PATH_256 =
  "M46 16H78V66H112V190H78V240H46V190H12V66H46ZM180 16H244L178 128L244 240H180L128 152V104Z";

/** SVG path data in grid units (viewBox `0 0 16 16`). */
export function glyphPath(): string {
  return CANONICAL_PATH_16;
}

/** SVG path data in canonical 256-unit coordinates (matching upstream `BRAND_MARK_PATH`). */
export function glyphPath256(): string {
  return CANONICAL_PATH_256;
}

function pointInPolygon(x: number, y: number, poly: readonly (readonly [number, number])[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Whether a grid-space point lies on the canonical Candle-Chevron K glyph. */
export function glyphContains(x: number, y: number): boolean {
  const inRect = (rect: GlyphRect) =>
    x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
  return inRect(GLYPH.wick) || inRect(GLYPH.body) || pointInPolygon(x, y, GLYPH.chevron);
}

/**
 * A light emitter for the radiance field, in pixels: a capsule (segment `a`–`b` with `radius`) or
 * an axis-aligned box (`a` = min corner, `b` = max corner, `radius` = corner rounding). These are
 * the two SDF primitives the field paints; candles use the same pair (wick capsule, body box).
 */
export interface EmitterShape {
  readonly kind: "capsule" | "box";
  readonly a: readonly [number, number];
  readonly b: readonly [number, number];
  readonly radius: number;
}

/**
 * Four SDF emitters composing the Candle-Chevron K:
 * `[0]` candlestick wick capsule, `[1]` candlestick body box, `[2]` upper chevron arm capsule,
 * `[3]` lower chevron arm capsule.
 */
export function glyphShapes(centre: readonly [number, number], size: number): EmitterShape[] {
  const unit = size / GLYPH_GRID;
  const at = (x: number, y: number): [number, number] => [
    centre[0] + (x - GLYPH_GRID / 2) * unit,
    centre[1] + (y - GLYPH_GRID / 2) * unit,
  ];
  const { wick, body } = GLYPH;
  const wickX = wick.x + wick.width / 2;
  const half = (wick.width / 2) * unit;
  const armRadius = 1.15 * unit;
  return [
    {
      kind: "capsule",
      a: at(wickX, wick.y + wick.width / 2),
      b: at(wickX, wick.y + wick.height - wick.width / 2),
      radius: half,
    },
    { kind: "box", a: at(body.x, body.y), b: at(body.x + body.width, body.y + body.height), radius: 0 },
    { kind: "capsule", a: at(9.35, 7.45), b: at(13.25, 1.95), radius: armRadius },
    { kind: "capsule", a: at(9.35, 8.55), b: at(13.25, 14.05), radius: armRadius },
  ];
}

/**
 * The glyph sampled on a dot matrix of `columns × rows` cells centred in a field; each cell
 * reports whether it lies on the mark and which band (top to bottom) it belongs to, so the agent
 * field can light the mark band by band as tool calls complete.
 */
export interface GlyphDot {
  readonly column: number;
  readonly row: number;
  readonly onGlyph: boolean;
  readonly band: number;
}

export function glyphDots(columns: number, rows: number, glyphCells: number, bands: number): GlyphDot[] {
  const left = (columns - glyphCells) / 2;
  const top = (rows - glyphCells) / 2;
  const scale = GLYPH_GRID / glyphCells;
  const dots: GlyphDot[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const gx = (column + 0.5 - left) * scale;
      const gy = (row + 0.5 - top) * scale;
      const onGlyph = glyphContains(gx, gy);
      const band = onGlyph ? Math.min(bands - 1, Math.floor((gy / GLYPH_GRID) * bands)) : -1;
      dots.push({ column, row, onGlyph, band });
    }
  }
  return dots;
}
