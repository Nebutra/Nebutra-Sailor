import { describe, expect, it } from "vitest";
import { parseColor } from "./parse";

const hexOf = (input: string) => parseColor(input)?.hex;

describe("parseColor", () => {
  it("reads hex with or without the hash, 3 or 6 digits", () => {
    expect(parseColor("#2e65ee")).toMatchObject({ format: "hex", hex: "#2e65ee", inSrgb: true });
    expect(hexOf("2E65EE")).toBe("#2e65ee");
    expect(hexOf(" #abc ")).toBe("#aabbcc");
  });

  it("reads rgb() in comma, space and percentage syntax, with an opaque alpha", () => {
    for (const input of [
      "rgb(46, 101, 238)",
      "rgb(46 101 238)",
      "rgba(46, 101, 238, 1)",
      "rgb(46 101 238 / 100%)",
      "RGB(18.04% 39.61% 93.33%)",
    ]) {
      expect(parseColor(input), input).toMatchObject({ format: "rgb", hex: "#2e65ee" });
    }
  });

  it("reads hsl() and the bare channel triplet the token files use", () => {
    expect(parseColor("hsl(0 100% 50%)")).toMatchObject({ format: "hsl", hex: "#ff0000" });
    expect(hexOf("hsl(120, 100%, 25%)")).toBe("#008000");
    expect(hexOf("hsl(120deg 100% 25% / 1)")).toBe("#008000");
    expect(parseColor("0 84% 45%")).toMatchObject({ format: "hsl", hex: "#d31212" });
  });

  it("reads oklch() with L as a number or a percentage and C as a number or a percentage of 0.4", () => {
    for (const input of [
      "oklch(0.628 0.2577 29.23)",
      "oklch(62.8% 0.2577 29.23deg)",
      "oklch(62.8% 64.43% 29.23)",
    ]) {
      const parsed = parseColor(input);
      expect(parsed?.format, input).toBe("oklch");
      expect(parsed?.oklch.l, input).toBeCloseTo(0.628, 3);
      expect(parsed?.oklch.c, input).toBeCloseTo(0.2577, 3);
      expect(parsed?.hex, input).toBe("#ff0000");
    }
  });

  it("keeps an oklch() request that sRGB cannot show, and says so", () => {
    const parsed = parseColor("oklch(0.7 0.3 150)");
    expect(parsed?.inSrgb).toBe(false);
    expect(parsed?.oklch.c).toBe(0.3);
    expect(parsed?.hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("reads color(display-p3 …)", () => {
    const red = parseColor("color(display-p3 0.9175 0.2003 0.1386)");
    expect(red?.format).toBe("p3");
    expect(red?.hex).toBe("#ff0000");
    expect(parseColor("color(display-p3 0 1 0)")?.inSrgb).toBe(false);
  });

  it("rejects what it cannot read rather than guessing", () => {
    for (const input of [
      "",
      "blue",
      "#12345",
      "rgb(1, 2)",
      "rgb(300 0 0)",
      "rgb(46 101 238 / 0.5)",
      "rgba(46, 101, 238, 0.4)",
      "hsl(0 100%)",
      "oklch(abc)",
      "oklch(0.6 0.1)",
      "color(srgb 1 0 0)",
    ]) {
      expect(parseColor(input), input).toBeNull();
    }
  });
});
