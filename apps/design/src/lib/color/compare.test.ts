import { tokenValue } from "@nebutra/tokens/values";
import { describe, expect, it } from "vitest";
import {
  COMPARED,
  compareLadder,
  compareSystem,
  deltaEOK,
  referenceLadders,
  referenceSystem,
  verdictOf,
} from "./compare";
import { hexToOklch } from "./oklch";
import { parseColor } from "./parse";
import { generateScale } from "./scale";
import { generateSemanticPalette, houseColors } from "./semantic";

describe("deltaEOK", () => {
  it("is zero for the same colour and symmetric", () => {
    expect(deltaEOK("#2e65ee", "#2e65ee")).toBe(0);
    expect(deltaEOK("#2e65ee", "#e5484d")).toBeCloseTo(deltaEOK("#e5484d", "#2e65ee"), 10);
  });

  it("puts black and white one unit apart", () => {
    expect(deltaEOK("#000000", "#ffffff")).toBeCloseTo(1, 3);
  });
});

describe("verdictOf", () => {
  it("calls a difference under a just-noticeable step the same", () => {
    expect(verdictOf(0.01)).toBe("same");
    expect(verdictOf(0.04)).toBe("close");
    expect(verdictOf(0.2)).toBe("different");
  });
});

describe("referenceSystem", () => {
  it("reads Factory from the token values", () => {
    const factory = referenceSystem("factory", "light");
    expect(factory?.["--background"]).toBe(parseColor(tokenValue("--background", "light"))?.hex);
    expect(factory?.["--ring"]).toBe(parseColor(tokenValue("--ring", "light"))?.hex);
  });

  it("reads another language from its Brand Package, per mode", () => {
    const light = referenceSystem("linear", "light");
    const dark = referenceSystem("linear", "dark");
    expect(light?.["--primary"]).toMatch(/^#[0-9a-f]{6}$/);
    expect(dark?.["--background"]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("returns null for a language it does not know", () => {
    expect(referenceSystem("no-such-language", "light")).toBeNull();
  });
});

describe("compareSystem", () => {
  it("scores each compared variable and gives a verdict", () => {
    const palette = generateSemanticPalette(hexToOklch("#2e65ee"), { house: houseColors() });
    const rows = compareSystem(palette, "factory", "light");
    expect(rows.map((row) => row.variable)).toEqual(COMPARED.map((entry) => entry.variable));
    for (const row of rows) {
      expect(row.verdict).toBe(verdictOf(row.delta));
    }
    // Factory's own blue as the seed: the ring is the blue solid in both.
    expect(rows.find((row) => row.variable === "--ring")?.verdict).not.toBe("different");
  });
});

describe("referenceLadders / compareLadder", () => {
  it("has Factory's blue and neutral ladders, twelve steps each", () => {
    const ladders = referenceLadders("factory", "light");
    expect(ladders.brand).toHaveLength(12);
    expect(ladders.neutral).toHaveLength(12);
    expect(ladders.brand?.[8]).toBe(tokenValue("--blue-9", "light"));
  });

  it("derives another language's neutral ramp the way its skin does, and has no brand ladder", () => {
    const ladders = referenceLadders("linear", "dark");
    expect(ladders.brand).toBeNull();
    expect(ladders.neutral).toHaveLength(12);
    for (const hex of ladders.neutral ?? []) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("finds the generator's blue within a just-noticeable step of the shipped blue in light", () => {
    const steps = generateScale(tokenValue("--blue-9", "light"), "light");
    const rows = compareLadder(steps, referenceLadders("factory", "light").brand ?? []);
    expect(rows).toHaveLength(12);
    for (const row of rows) expect(row.verdict, `step ${row.step}`).toBe("same");
  });
});
