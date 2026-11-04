import { describe, expect, it } from "vitest";
import {
  exactVar,
  formatColor,
  isHslChannels,
  looksLikeColor,
  parseColor,
  parseCubicBezier,
  parseDimension,
  parseDuration,
  parseFontFamily,
  parseFontWeight,
  parseShadow,
  rgbaToHex,
  splitTopLevel,
  substituteVars,
  toOklab,
  toRgba,
} from "../serialize/token-values";
import { ref } from "./token-fixture";

const hex = (css: string) => {
  const color = parseColor(css);
  if (!color) throw new Error(`unparsed: ${css}`);
  return rgbaToHex(toRgba(color), true);
};

describe("token-values: colours", () => {
  it("parses hex in every length", () => {
    expect(hex("#fff")).toBe("#ffffff");
    expect(hex("#0033FE")).toBe("#0033fe");
    expect(hex("#0000")).toBe("#00000000");
    expect(hex("#11223380")).toBe("#11223380");
  });

  it("parses rgb() in modern and legacy syntax", () => {
    expect(hex("rgb(0 0 0 / 0.05)")).toBe("#0000000d");
    expect(hex("rgba(255, 255, 255, 0.5)")).toBe("#ffffff80");
    expect(hex("rgb(100% 0% 0%)")).toBe("#ff0000");
  });

  it("parses hsl() and bare HSL channel triples", () => {
    expect(hex("hsl(0 100% 50%)")).toBe("#ff0000");
    expect(hex("hsl(120, 100%, 25%)")).toBe("#008000");
    expect(isHslChannels("210 20% 98%")).toBe(true);
    expect(isHslChannels("0 1px 2px")).toBe(false);
    expect(hex("210 20% 98%")).toBe("#f9fafb");
    expect(parseColor("210 20% 98%")?.space).toBe("hsl");
  });

  it("parses oklch() and oklab()", () => {
    const red = toRgba(
      parseColor("oklch(62.8% 0.2577 29.23)") ?? { space: "srgb", components: [0, 0, 0], alpha: 1 },
    );
    expect(red.r).toBeCloseTo(1, 2);
    expect(red.g).toBeCloseTo(0, 2);
    expect(red.b).toBeCloseTo(0, 2);
    expect(hex("oklab(0.5 0 0)")).toBe("#636363");
  });

  it("mixes in oklab with premultiplied alpha", () => {
    expect(hex("color-mix(in oklab, white 50%, black)")).toBe("#636363");
    const lab = toOklab(
      parseColor("color-mix(in oklab, white, black)") ?? {
        space: "srgb",
        components: [0, 0, 0],
        alpha: 1,
      },
    );
    expect(lab[0]).toBeCloseTo(0.5, 4);
  });

  it("mixes with transparent by alpha, keeping the colour", () => {
    expect(hex("color-mix(in srgb, #ff0000 90%, transparent)")).toBe("#ff0000e6");
  });

  it("normalises percentages that do not sum to 100", () => {
    const mixed = parseColor("color-mix(in srgb, #ff0000 30%, #0000ff 30%)");
    expect(mixed?.alpha).toBeCloseTo(0.6, 6);
    expect(hex("color-mix(in srgb, #ff0000 30%, #0000ff 30%)")).toBe("#80008099");
  });

  it("resolves var() through a lookup, with fallbacks", () => {
    const lookup = (name: string) => ({ primary: "226 100% 50%", a: ref("b"), b: "#fff" })[name];
    expect(parseColor("hsl(var(--primary) / 0.5)", lookup)?.alpha).toBe(0.5);
    expect(
      rgbaToHex(
        toRgba(
          parseColor("hsl(var(--primary))", lookup) ?? {
            space: "srgb",
            components: [0, 0, 0],
            alpha: 1,
          },
        ),
      ),
    ).toBe(hex("hsl(226 100% 50%)"));
    expect(parseColor(ref("a"), lookup)?.components).toEqual([1, 1, 1]);
    expect(parseColor("var(--missing, #000)", lookup)?.components).toEqual([0, 0, 0]);
    expect(parseColor(ref("missing"), lookup)).toBeNull();
  });

  it("refuses relative colour syntax instead of guessing", () => {
    const css = "oklch(from hsl(0 100% 50%) l c calc(h + 72))";
    expect(parseColor(css)).toBeNull();
    expect(looksLikeColor(css)).toBe(true);
  });

  it("writes colours back in their own space", () => {
    expect(formatColor({ space: "hsl", components: [210, 20, 98], alpha: 1 })).toBe(
      "hsl(210 20% 98%)",
    );
    expect(formatColor({ space: "srgb", components: [1, 0, 0], alpha: 1 })).toBe("#ff0000");
  });
});

describe("token-values: tokenising", () => {
  it("splits only at the top level", () => {
    expect(splitTopLevel("a, rgb(1, 2, 3), 'x, y'", ",")).toEqual(["a", "rgb(1, 2, 3)", "'x, y'"]);
    expect(splitTopLevel("0  1px rgb(0 0 0)", " ")).toEqual(["0", "1px", "rgb(0 0 0)"]);
  });

  it("reads a whole-string var() with a nested fallback", () => {
    expect(exactVar("var(--a, var(--b, 1px))")).toEqual({ name: "a", fallback: "var(--b, 1px)" });
    expect(exactVar(`${ref("a")} 1px`)).toBeNull();
  });

  it("substitutes nested references and stops on a missing one", () => {
    const lookup = (name: string) => ({ a: "1px", b: `${ref("a")} ${ref("a")}` })[name];
    expect(substituteVars(`calc(${ref("b")} + 2px)`, lookup)).toBe("calc(1px 1px + 2px)");
    expect(substituteVars(ref("nope"), lookup)).toBeNull();
    expect(substituteVars("var(--nope, 3px)", lookup)).toBe("3px");
  });

  it("bails out of a reference cycle", () => {
    const lookup = (name: string) => ({ a: ref("b"), b: ref("a") })[name];
    expect(substituteVars(ref("a"), lookup)).toBeNull();
  });
});

describe("token-values: other types", () => {
  it("parses lengths and evaluates min() / max()", () => {
    expect(parseDimension("0")).toEqual({ value: 0, unit: "px" });
    expect(parseDimension("0.875rem")).toEqual({ value: 0.875, unit: "rem" });
    expect(parseDimension("min(6px, 12px)")).toEqual({ value: 6, unit: "px" });
    expect(parseDimension("min(0.375rem, 12px)")).toEqual({ value: 0.375, unit: "rem" });
    expect(parseDimension("max(0.375rem, 12px)")).toEqual({ value: 12, unit: "px" });
    expect(parseDimension("-0.04em")).toBeNull();
    expect(parseDimension("calc(1px + 2px)")).toBeNull();
  });

  it("parses durations, easings and weights", () => {
    expect(parseDuration("150ms")).toEqual({ value: 150, unit: "ms" });
    expect(parseDuration("0.2s")).toEqual({ value: 0.2, unit: "s" });
    expect(parseCubicBezier("cubic-bezier(0.16, 1, 0.3, 1)")).toEqual([0.16, 1, 0.3, 1]);
    expect(parseCubicBezier("ease-out")).toEqual([0, 0, 0.58, 1]);
    expect(parseCubicBezier("cubic-bezier(1.2, 0, 0, 1)")).toBeNull();
    expect(parseCubicBezier("linear(0, 0.5, 1)")).toBeNull();
    expect(parseFontWeight("510")).toBe(510);
    expect(parseFontWeight("1001")).toBeNull();
  });

  it("reads a font stack, taking a next/font slot's fallback name", () => {
    expect(
      parseFontFamily('var(--font-geist-sans, "Geist"), "PingFang SC", ui-sans-serif'),
    ).toEqual(["Geist", "PingFang SC", "ui-sans-serif"]);
  });

  it("parses shadow lists, inset and the transparent zero shadow", () => {
    const layers = parseShadow("0 20px 25px -5px rgb(0 0 0 / 0.1), inset 0 0 0 1px #fff");
    expect(layers).toHaveLength(2);
    expect(layers?.[0]?.spread).toEqual({ value: -5, unit: "px" });
    expect(layers?.[1]?.inset).toBe(true);
    expect(parseShadow("0 0 #0000")?.[0]?.color.alpha).toBe(0);
    expect(parseShadow("none")).toEqual([]);
    expect(parseShadow("0 0 0 calc(1px + 2px) red")).toBeNull();
  });
});
