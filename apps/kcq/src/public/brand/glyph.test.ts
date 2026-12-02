import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GLYPH,
  GLYPH_GRID,
  glyphContains,
  glyphDots,
  glyphPath,
  glyphPath256,
  glyphShapes,
} from "./glyph";

describe("KCQ Candle-Chevron K glyph", () => {
  it("encodes the canonical 16-unit Candle-Chevron K with an open 1.0u optical channel", () => {
    expect(glyphPath()).toBe(
      "M2.875 1H4.875V4.125H7V11.875H4.875V15H2.875V11.875H0.75V4.125H2.875ZM11.25 1H15.25L11.125 8L15.25 15H11.25L8 9.5V6.5Z",
    );
    expect(GLYPH.body.x + GLYPH.body.width).toBe(7);
    expect(GLYPH.chevron[5]?.[0]).toBe(8);
    expect(glyphContains(7.5, 8)).toBe(false);
    expect(glyphContains(3.875, 8)).toBe(true);
    expect(glyphContains(10, 8)).toBe(true);
  });

  it("is the favicon's only shape and drives the boot dot-matrix field from the same definition", async () => {
    const favicon = readFileSync(new URL("../../../public/favicon.svg", import.meta.url), "utf8");
    const { GLYPH_MATRIX_BANDS, MATRIX_BANDS, renderGlyphMatrixSvg } = await import(
      "../../glyph-matrix"
    );
    expect(favicon).toContain('fill="#2E6B3A"');
    expect(favicon.match(/ d="([^"]+)"/)?.[1]).toBe(glyphPath256());
    expect(GLYPH_MATRIX_BANDS).toHaveLength(MATRIX_BANDS);
    expect(GLYPH_MATRIX_BANDS.every((band) => band.length > 0)).toBe(true);
    expect(renderGlyphMatrixSvg()).toContain('class="kcq-matrix-band"');
  });

  it("decomposes into wick capsule, body box, and two chevron arm capsules for the light field", () => {
    const [wick, body, upperArm, lowerArm] = glyphShapes([80, 80], 160);
    expect(wick).toMatchObject({ kind: "capsule", a: [38.75, 20], b: [38.75, 140], radius: 10 });
    expect(body).toMatchObject({ kind: "box", a: [7.5, 41.25], b: [70, 118.75] });
    expect(upperArm?.kind).toBe("capsule");
    expect(lowerArm?.kind).toBe("capsule");
    expect(GLYPH_GRID).toBe(16);
  });

  it("samples onto the dot matrix in top-to-bottom bands", () => {
    const dots = glyphDots(16, 16, 16, 4);
    const lit = dots.filter((dot) => dot.onGlyph);
    expect(lit.length).toBe(dots.filter((dot) => glyphContains(dot.column + 0.5, dot.row + 0.5)).length);
    expect(new Set(lit.map((dot) => dot.band))).toEqual(new Set([0, 1, 2, 3]));
    const top = lit.find((dot) => dot.band === 0)!;
    const bottom = lit.find((dot) => dot.band === 3)!;
    expect(top.row).toBeLessThan(bottom.row);
  });

  it("keeps the v3.0 Leaf Green lockup mark and solid #0B0D12 app icon synced to canonical geometry", () => {
    const greenMark = readFileSync(new URL("./kcq-button-mark-green.svg", import.meta.url), "utf8");
    const appIcon = readFileSync(new URL("./kcq-app-icon-fullbleed.svg", import.meta.url), "utf8");
    expect(greenMark).toContain('fill="#2E6B3A"');
    expect(greenMark).toContain('id="kcq-mark-frost"');
    expect(greenMark).toContain(glyphPath256());
    expect(appIcon).toContain('fill="#0B0D12"');
    expect(appIcon).toContain('id="kcq-mark-frost"');
    expect(appIcon).toContain(glyphPath256());
    expect(appIcon).not.toContain("radialGradient");
  });
});
