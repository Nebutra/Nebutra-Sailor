import { glyphDots } from "./public/brand/glyph.ts";

export const MATRIX_CELLS = 21;
export const MATRIX_GLYPH_CELLS = 16;
export const MATRIX_BANDS = 7;
const DOT_RADIUS = 0.33;

/** Two-arc closed circle path, matching home-agent.vue's dot-matrix field. */
function circlePath(cx: number, cy: number, r: number): string {
  return `M${(cx - r).toFixed(2)} ${cy.toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

/**
 * Sample the canonical 16-grid KCQ candle mark onto a 21×21 instrument dot matrix, grouped top-to-
 * bottom into bands so a Cobalt wave can sweep cleanly down the wick and body.
 */
export function glyphMatrixBandPaths(): readonly string[] {
  const dots = glyphDots(MATRIX_CELLS, MATRIX_CELLS, MATRIX_GLYPH_CELLS, MATRIX_BANDS);
  return Array.from({ length: MATRIX_BANDS }, (_, band) =>
    dots
      .filter((dot) => dot.onGlyph && dot.band === band)
      .map((dot) => circlePath(dot.column + 0.5, dot.row + 0.5, DOT_RADIUS))
      .join(""),
  );
}

export const GLYPH_MATRIX_BANDS = glyphMatrixBandPaths();

/** Static SVG markup for index.html's zero-JS pre-paint boot frame. */
export function renderGlyphMatrixSvg(patternId = "kcq-boot-dots"): string {
  const bands = GLYPH_MATRIX_BANDS.map(
    (d, index) => `<path class="kcq-matrix-band" style="--band:${index}" d="${d}" />`,
  ).join("");
  return (
    `<svg class="kcq-matrix" viewBox="0 0 ${MATRIX_CELLS} ${MATRIX_CELLS}" width="42" height="42" aria-hidden="true" focusable="false">` +
    `<defs><pattern id="${patternId}" width="1" height="1" patternUnits="userSpaceOnUse">` +
    `<circle class="kcq-matrix-ground" cx="0.5" cy="0.5" r="0.14" />` +
    `</pattern></defs>` +
    `<rect width="${MATRIX_CELLS}" height="${MATRIX_CELLS}" fill="url(#${patternId})" />` +
    bands +
    `</svg>`
  );
}
