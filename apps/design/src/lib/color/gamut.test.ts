import { describe, expect, it } from "vitest";
import {
  formatP3,
  gamutOf,
  inGamut,
  linearSrgbToOklch,
  mapToGamut,
  maxChroma,
  oklchToLinearSrgb,
  oklchToP3,
  p3ToOklch,
} from "./gamut";
import { hexToOklch, oklchToHex } from "./oklch";

const encode = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toHex = (rgb: readonly number[]) =>
  `#${rgb
    .map((c) =>
      Math.round(Math.min(1, Math.max(0, encode(c))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

describe("oklchToLinearSrgb", () => {
  it("agrees with the token build's OKLab matrices on every sRGB primary and a few mid-tones", () => {
    for (const hex of ["#ff0000", "#00ff00", "#0000ff", "#2e65ee", "#8b8d98", "#ffe629"]) {
      expect(toHex(oklchToLinearSrgb(hexToOklch(hex)))).toBe(hex);
    }
  });

  it("does not clamp: a colour outside sRGB comes back with a channel outside 0…1", () => {
    const rgb = oklchToLinearSrgb({ l: 0.7, c: 0.3, h: 150 });
    expect(rgb.some((c) => c < 0 || c > 1)).toBe(true);
  });

  it("round-trips through linearSrgbToOklch", () => {
    const color = { l: 0.62, c: 0.18, h: 40 };
    const back = linearSrgbToOklch(oklchToLinearSrgb(color));
    expect(back.l).toBeCloseTo(color.l, 6);
    expect(back.c).toBeCloseTo(color.c, 6);
    expect(back.h).toBeCloseTo(color.h, 4);
  });
});

describe("display-p3", () => {
  // Reference: sRGB red expressed in display-p3 (CSS Color 4 sample code).
  it("places sRGB red where CSS Color 4 does", () => {
    const [r, g, b] = oklchToP3(hexToOklch("#ff0000"));
    expect(r).toBeCloseTo(0.9175, 3);
    expect(g).toBeCloseTo(0.2003, 3);
    expect(b).toBeCloseTo(0.1386, 3);
    expect(formatP3(hexToOklch("#ff0000"))).toBe("color(display-p3 0.9175 0.2003 0.1386)");
  });

  it("reads a display-p3 triple back to the same OKLCH", () => {
    const color = { l: 0.66, c: 0.24, h: 145 };
    const back = p3ToOklch(oklchToP3(color));
    expect(back.l).toBeCloseTo(color.l, 4);
    expect(back.c).toBeCloseTo(color.c, 4);
    expect(back.h).toBeCloseTo(color.h, 2);
  });
});

describe("gamut checks", () => {
  it("classifies every sRGB hex as sRGB", () => {
    for (const hex of ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#2e65ee"]) {
      expect(gamutOf(hexToOklch(hex))).toBe("srgb");
    }
  });

  it("knows P3 green is wider than sRGB but inside P3, and a chroma of 0.4 is beyond both", () => {
    const p3Green = p3ToOklch([0, 1, 0]);
    expect(inGamut(p3Green, "srgb")).toBe(false);
    expect(inGamut(p3Green, "p3")).toBe(true);
    expect(gamutOf(p3Green)).toBe("p3");
    expect(gamutOf({ l: 0.7, c: 0.4, h: 150 })).toBe("beyond");
  });

  it("finds a larger chroma ceiling in P3 than in sRGB, everywhere on the wheel", () => {
    for (let h = 0; h < 360; h += 30) {
      for (const l of [0.3, 0.5, 0.7, 0.9]) {
        const srgb = maxChroma(l, h, "srgb");
        const p3 = maxChroma(l, h, "p3");
        expect(p3, `l ${l} h ${h}`).toBeGreaterThanOrEqual(srgb);
        expect(inGamut({ l, c: srgb, h }, "srgb")).toBe(true);
        expect(inGamut({ l, c: srgb + 0.01, h }, "srgb")).toBe(false);
      }
    }
  });

  it("has no chroma to give at pure white and pure black", () => {
    expect(maxChroma(1, 120, "p3")).toBeLessThan(0.001);
    expect(maxChroma(0, 120, "p3")).toBeLessThan(0.001);
  });

  it("maps an out-of-gamut colour by reducing chroma only, keeping lightness and hue", () => {
    const wanted = { l: 0.7, c: 0.4, h: 150 };
    const mapped = mapToGamut(wanted, "p3");
    expect(inGamut(mapped, "p3")).toBe(true);
    expect(mapped.l).toBe(wanted.l);
    expect(mapped.h).toBe(wanted.h);
    expect(mapped.c).toBeLessThan(wanted.c);
    // A colour already inside is returned untouched.
    expect(mapToGamut({ l: 0.6, c: 0.1, h: 30 }, "srgb")).toEqual({ l: 0.6, c: 0.1, h: 30 });
  });

  it("lands on the same sRGB colour as oklchToHex once mapped", () => {
    const wanted = { l: 0.62, c: 0.35, h: 25 };
    const viaMap = toHex(oklchToLinearSrgb(mapToGamut(wanted, "srgb")));
    const direct = oklchToHex(wanted);
    const gap = Math.max(
      ...[1, 3, 5].map((k) =>
        Math.abs(
          Number.parseInt(viaMap.slice(k, k + 2), 16) - Number.parseInt(direct.slice(k, k + 2), 16),
        ),
      ),
    );
    expect(gap).toBeLessThanOrEqual(2);
  });
});
