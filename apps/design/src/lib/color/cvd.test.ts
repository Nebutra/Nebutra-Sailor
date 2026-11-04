import { relativeLuminance } from "@nebutra/design-tokens/scripts/derive-border-tier.mjs";
import { describe, expect, it } from "vitest";
import { deltaEOK } from "./compare";
import { CVD_KINDS, cvdFilterValues, cvdMatrix, simulateCvd } from "./cvd";

const RED = "#e5484d";
const GREEN = "#30a46c";
const BLUE = "#2e65ee";

describe("simulateCvd", () => {
  it("leaves white, black and greys alone under every kind", () => {
    for (const kind of CVD_KINDS) {
      for (const hex of ["#ffffff", "#000000", "#808080"]) {
        expect(deltaEOK(simulateCvd(hex, kind), hex), `${kind} ${hex}`).toBeLessThan(0.006);
      }
    }
  });

  it("is the identity for normal vision", () => {
    expect(simulateCvd(RED, "none")).toBe(RED);
  });

  it("pulls red and green together for protanopia and deuteranopia", () => {
    const seen = deltaEOK(RED, GREEN);
    for (const kind of ["protanopia", "deuteranopia"] as const) {
      expect(deltaEOK(simulateCvd(RED, kind), simulateCvd(GREEN, kind)), kind).toBeLessThan(
        seen * 0.6,
      );
    }
  });

  it("hits blue harder than red for tritanopia, which loses the short-wave cone", () => {
    const blueShift = deltaEOK(BLUE, simulateCvd(BLUE, "tritanopia"));
    const redShift = deltaEOK(RED, simulateCvd(RED, "tritanopia"));
    expect(blueShift).toBeGreaterThan(redShift);
  });

  it("reduces everything to its luminance for achromatopsia", () => {
    for (const hex of [RED, GREEN, BLUE]) {
      const grey = simulateCvd(hex, "achromatopsia");
      expect(grey.slice(1, 3)).toBe(grey.slice(3, 5));
      expect(grey.slice(3, 5)).toBe(grey.slice(5, 7));
      expect(Math.abs(relativeLuminance(grey) - relativeLuminance(hex))).toBeLessThan(0.01);
    }
  });
});

describe("cvdFilterValues", () => {
  it("writes a 4×5 feColorMatrix that keeps alpha", () => {
    for (const kind of CVD_KINDS) {
      const values = cvdFilterValues(kind).split(" ").map(Number);
      expect(values, kind).toHaveLength(20);
      expect(values.slice(15)).toEqual([0, 0, 0, 1, 0]);
    }
  });

  it("carries the same matrix the simulation uses", () => {
    const values = cvdFilterValues("deuteranopia").split(" ").map(Number);
    const matrix = cvdMatrix("deuteranopia");
    expect(values.slice(0, 3)).toEqual([...(matrix[0] ?? [])]);
    expect(values.slice(5, 8)).toEqual([...(matrix[1] ?? [])]);
  });
});
