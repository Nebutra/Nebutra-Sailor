import { describe, expect, it } from "vitest";
import {
  EXPORT_FORMATS,
  exportFile,
  scalesOf,
  toCssVariables,
  toDtcg,
  toFigma,
  toSemanticCss,
  toSemanticDtcg,
  toTailwind,
  toTypeScript,
} from "./export";
import { hexToOklch } from "./oklch";
import { generatePalette } from "./scale";
import { generateSemanticPalette, houseColors } from "./semantic";

const palette = generatePalette("#2e65ee");
const house = houseColors();
const semantic = generateSemanticPalette(hexToOklch("#2e65ee"), { house });
const wide = generateSemanticPalette({ l: 0.66, c: 0.27, h: 145 }, { house });

describe("toCssVariables", () => {
  const css = toCssVariables(palette, "brand");

  it("declares twelve oklch() custom properties per mode under the given name", () => {
    for (let step = 1; step <= 12; step += 1) {
      expect(css).toContain(`--brand-${step}: oklch(`);
    }
    expect(css.match(/--brand-\d+:/g)).toHaveLength(24);
  });

  it("scopes light to :root and dark to .dark, matching the site's theme switch", () => {
    expect(css).toMatch(/:root\s*\{/);
    expect(css).toMatch(/\.dark\s*\{/);
  });

  it("emits the on-solid ink as its own variable per mode", () => {
    expect(css.match(/--brand-contrast:/g)).toHaveLength(2);
  });

  it("rejects a name that is not a valid custom-property fragment", () => {
    expect(() => toCssVariables(palette, "Bad Name!")).toThrow(/name/i);
  });
});

describe("toDtcg", () => {
  const tokens = JSON.parse(toDtcg(palette, "brand"));

  it("is a DTCG group tree typed as color", () => {
    expect(tokens.brand.$type).toBe("color");
    expect(Object.keys(tokens.brand.light)).toHaveLength(12);
    expect(Object.keys(tokens.brand.dark)).toHaveLength(12);
  });

  it("stores each colour as an oklch components object with a hex fallback", () => {
    const value = tokens.brand.light["9"].$value;
    expect(value.colorSpace).toBe("oklch");
    expect(value.components).toHaveLength(3);
    expect(value.hex).toBe("#2e65ee");
  });

  it("describes each step by its role", () => {
    expect(tokens.brand.light["11"].$description).toMatch(/text/i);
  });
});

describe("scalesOf", () => {
  it("names the brand scale after the token name and the rest after their roles", () => {
    expect(scalesOf(semantic, "acme").map((scale) => scale.name)).toEqual([
      "acme",
      "neutral",
      "success",
      "warning",
      "danger",
      "info",
    ]);
  });

  it("refuses a brand name another role already uses, or an invalid one", () => {
    expect(() => scalesOf(semantic, "neutral")).toThrow(/neutral/);
    expect(() => scalesOf(semantic, "Bad Name")).toThrow(/name/i);
  });
});

describe("toSemanticCss", () => {
  const css = toSemanticCss(scalesOf(semantic, "brand"));
  const base = css.split("@media")[0] ?? "";

  it("declares every step of every role in both modes, plus each role's contrast ink", () => {
    expect(base.match(/--[a-z]+-\d+:/g)).toHaveLength(6 * 12 * 2);
    expect(base.match(/--[a-z]+-contrast:/g)).toHaveLength(6 * 2);
    expect(base).toContain("--danger-9: oklch(");
  });

  it("adds a P3 value for exactly the steps that gain from it", () => {
    const wideSteps = semantic.roles.flatMap((role) =>
      [...role.light, ...role.dark].filter((step) => step.wide),
    );
    const block = css.slice(css.indexOf("@media (color-gamut: p3)"));
    expect(block.match(/--[a-z]+-\d+:/g)).toHaveLength(wideSteps.length);
    // A single blue ladder stays inside sRGB, so it gets no block at all.
    expect(
      toSemanticCss([{ name: "brand", light: palette.light, dark: palette.dark }]),
    ).not.toContain("color-gamut");
  });

  it("puts a wide seed's solid in the P3 block and never the text steps", () => {
    const wideCss = toSemanticCss(scalesOf(wide, "brand"));
    const block = wideCss.slice(wideCss.indexOf("@media (color-gamut: p3)"));
    expect(block).toMatch(/^@media \(color-gamut: p3\) \{/);
    expect(block).toContain("--brand-9: oklch(");
    expect(block).not.toMatch(/--brand-1[12]:/);
  });
});

describe("toTailwind", () => {
  const css = toTailwind(scalesOf(semantic, "brand"));

  it("maps every variable into the Tailwind v4 colour namespace with @theme inline", () => {
    expect(css).toContain("@theme inline {");
    // Regexes, not strings: the defined-css-vars guard reads a quoted var() as a real reference.
    expect(css).toMatch(/--color-brand-9: var\(--brand-9\);/);
    expect(css).toMatch(/--color-info-contrast: var\(--info-contrast\);/);
    expect(css.match(/--color-[a-z]+-\d+: var\(/g)).toHaveLength(6 * 12);
  });

  it("carries the variables themselves, so the file is self-contained", () => {
    expect(css).toContain(":root {");
    expect(css).toContain(".dark {");
  });
});

describe("toSemanticDtcg", () => {
  const tree = JSON.parse(toSemanticDtcg(scalesOf(wide, "brand")));

  it("is one color-typed group per role", () => {
    for (const name of ["brand", "neutral", "success", "warning", "danger", "info"]) {
      expect(tree[name].$type, name).toBe("color");
      expect(Object.keys(tree[name].light), name).toHaveLength(12);
    }
  });

  it("stores a wide step as its P3 colour in oklch, with the sRGB hex as the fallback", () => {
    const value = tree.brand.light["9"].$value;
    expect(value.colorSpace).toBe("oklch");
    expect(value.components[1]).toBeGreaterThan(hexToOklch(value.hex).c + 0.005);
  });
});

describe("toFigma", () => {
  const light = JSON.parse(toFigma(scalesOf(semantic, "brand"), "light"));
  const dark = JSON.parse(toFigma(scalesOf(semantic, "brand"), "dark"));

  it("writes one mode per file, every token typed, in sRGB components Figma can import", () => {
    const token = light.brand["9"];
    expect(token.$type).toBe("color");
    expect(token.$value.colorSpace).toBe("srgb");
    expect(token.$value.alpha).toBe(1);
    const [r, g, b] = token.$value.components;
    const hex = token.$value.hex as string;
    expect(r).toBeCloseTo(Number.parseInt(hex.slice(1, 3), 16) / 255, 4);
    expect(g).toBeCloseTo(Number.parseInt(hex.slice(3, 5), 16) / 255, 4);
    expect(b).toBeCloseTo(Number.parseInt(hex.slice(5, 7), 16) / 255, 4);
    expect(light.brand.contrast.$type).toBe("color");
  });

  it("differs between modes", () => {
    expect(dark.neutral["1"].$value.hex).not.toBe(light.neutral["1"].$value.hex);
  });
});

describe("toTypeScript", () => {
  const ts = toTypeScript(scalesOf(semantic, "brand"));

  it("is an `as const` object of hex values keyed by role, mode and step", () => {
    expect(ts).toMatch(/export const palette = \{/);
    expect(ts).toMatch(/\} as const;/);
    const body = ts.slice(ts.indexOf("{"), ts.lastIndexOf("} as const;") + 1);
    const data = JSON.parse(body);
    expect(data.brand.light["9"]).toBe("#2e65ee");
    expect(data.danger.contrast.dark).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe("exportFile", () => {
  it("names a file and a media type for every format", () => {
    const scales = scalesOf(semantic, "brand");
    for (const format of EXPORT_FORMATS) {
      const file = exportFile(format.id, scales, "light");
      expect(file.filename, format.id).toMatch(/\.(css|json|ts)$/);
      expect(file.mime, format.id).toMatch(/^(text|application)\//);
      expect(file.text.length, format.id).toBeGreaterThan(100);
    }
  });
});
