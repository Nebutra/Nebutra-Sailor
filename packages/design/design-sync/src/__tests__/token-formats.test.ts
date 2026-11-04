import { describe, expect, it } from "vitest";
import {
  EXPORT_MODE_CHOICES,
  exportFileName,
  exportFileNames,
  parseExportFileName,
  serializeTokens,
  TOKEN_EXPORT_FORMATS,
} from "../serialize/formats";
import { readCssVariables, toCssVariables } from "../serialize/to-css-variables";
import {
  type DtcgColor,
  readDtcgResolver,
  readDtcgTokens,
  type SkippedToken,
  toDtcgResolver,
  toDtcgTokens,
} from "../serialize/to-dtcg";
import {
  FIGMA_SCOPES_BY_TYPE,
  type FigmaRgba,
  type FigmaVariableValue,
  toFigmaVariables,
} from "../serialize/to-figma-variables";
import { toTailwindTheme } from "../serialize/to-tailwind-theme";
import { indexTokenModel, TOKEN_MODES, type TokenMode } from "../serialize/token-model";
import { clipRgba, parseColor, rgbaToHex, substituteVars, toRgba } from "../serialize/token-values";
import { fixtureModel, ref } from "./token-fixture";

const model = fixtureModel();
const index = indexTokenModel(model);

const modelHex = (cssVar: string, mode: TokenMode) => {
  const color = parseColor(index.resolve(cssVar, mode) ?? "");
  return color ? rgbaToHex(toRgba(color)) : null;
};

describe("DTCG export", () => {
  const light = toDtcgTokens(model, "light");
  const read = readDtcgTokens(light);

  it("is a 2025.10 token file", () => {
    expect(light.$schema).toBe("https://www.designtokens.org/schemas/2025.10/format.json");
  });

  it("keeps aliases as references", () => {
    const brand = (light.brand as Record<string, { $value: unknown }>).primary;
    expect(brand?.$value).toBe("{color.blue.500}");
    expect(read.get("brand.primary")?.alias).toBe("color.blue.500");
    expect(read.get("radius.default")?.$value).toEqual({ value: 6, unit: "px" });
    expect(read.get("btn-default.bg") ?? read.get("btn.default-bg")).toMatchObject({
      alias: "shadcn.primary",
    });
  });

  it("encodes colours in their authored space with a hex fallback", () => {
    expect(read.get("color.blue.500")?.$value).toEqual({
      colorSpace: "srgb",
      components: [0, 0.2, 0.9961],
      hex: "#0033fe",
    });
    const primary = read.get("shadcn.primary");
    expect(primary?.$value).toMatchObject({ colorSpace: "hsl", components: [64, 89, 54] });
  });

  it("evaluates color-mix() and min() and keeps the authored CSS", () => {
    const tree = light as Record<
      string,
      Record<string, { $value: DtcgColor; $extensions: Record<string, { css?: string }> }>
    >;
    const hover = tree.btn?.["default-hover-bg"];
    expect(hover?.$value.alpha).toBeCloseTo(0.9, 4);
    expect(hover?.$extensions["com.nebutra"]?.css).toContain("color-mix");
    expect(read.get("radius.chip")?.$value).toEqual({ value: 0.375, unit: "rem" });
  });

  it("encodes the other types", () => {
    expect(read.get("duration.micro")?.$value).toEqual({ value: 100, unit: "ms" });
    expect(read.get("easing.out")?.$value).toEqual([0.16, 1, 0.3, 1]);
    expect(read.get("fontFamily.sans")?.$value).toEqual(["Geist", "system-ui", "sans-serif"]);
    expect(read.get("fontWeight.heading")?.$value).toBe(600);
    expect(read.get("layer.raised")?.$value).toBe(10);
    expect(read.get("elevation.sm")?.$value).toMatchObject({
      offsetY: { value: 1, unit: "px" },
      color: { alpha: 0.05 },
    });
  });

  it("lists what DTCG cannot hold instead of coercing it", () => {
    const entries = (light.$extensions as { "com.nebutra": { skipped: SkippedToken[] } })[
      "com.nebutra"
    ].skipped;
    expect(entries.map((entry) => entry.cssVar)).toEqual(
      expect.arrayContaining(["--tracking-tight", "--brand-gradient-logo", "--category-1"]),
    );
    expect(read.has("tracking.tight")).toBe(false);
    // The reason is a fixed sentence to group by; the value that failed is beside it.
    const category = entries.find((entry) => entry.cssVar === "--category-1");
    expect(category?.reason).toBe("colour the exporter cannot evaluate");
    expect(category?.css).toContain("oklch(from");
  });

  it("round-trips every exported colour to the value the model resolves", () => {
    for (const mode of TOKEN_MODES) {
      for (const [name, entry] of readDtcgTokens(toDtcgTokens(model, mode))) {
        if (entry.$type !== "color" || !entry.cssVar) continue;
        expect((entry.$value as DtcgColor).hex, `${mode} ${name}`).toBe(
          modelHex(entry.cssVar.slice(2), mode),
        );
      }
    }
  });

  it("writes both modes as a resolver document: invariant tokens in base, the rest per context", () => {
    const doc = toDtcgResolver(model);
    expect(doc.version).toBe("2025.10");
    expect(doc.resolutionOrder).toEqual([{ $ref: "#/sets/base" }, { $ref: "#/modifiers/mode" }]);
    expect(doc.modifiers.mode?.default).toBe("dark");
    const base = readDtcgTokens(...(doc.sets.base?.sources ?? []));
    expect(base.has("size.radius.md")).toBe(true);
    expect(base.has("scale.neutral.1")).toBe(false);
    const dark = readDtcgResolver(doc, "dark");
    expect((dark.get("brand.primary")?.$value as DtcgColor).hex).toBe("#3366ff");
    expect((readDtcgResolver(doc, "light").get("brand.primary")?.$value as DtcgColor).hex).toBe(
      "#0033fe",
    );
  });
});

describe("Figma Variables export", () => {
  const doc = toFigmaVariables(model);
  const byId = new Map(doc.variables.map((variable) => [variable.id, variable]));

  const resolveValue = (
    value: FigmaVariableValue,
    mode: TokenMode,
    depth = 0,
  ): FigmaVariableValue => {
    if (typeof value === "object" && "type" in value) {
      const target = byId.get(value.id);
      if (!target || depth > 20) throw new Error(`dangling alias ${value.id}`);
      const next = target.valuesByMode[target.collectionId === "base" ? "value" : mode];
      if (next === undefined) throw new Error(`no value for ${value.id}`);
      return resolveValue(next, mode, depth + 1);
    }
    return value;
  };

  it("declares a Base and a Theme collection with Light and Dark modes", () => {
    expect(doc.format).toBe("nebutra.figma-variables");
    expect(doc.collections.map((c) => [c.id, c.modes.map((m) => m.name)])).toEqual([
      ["base", ["Value"]],
      ["theme", ["Light", "Dark"]],
    ]);
    expect(doc.collections[1]?.defaultModeId).toBe("dark");
  });

  it("points every alias at a variable of the same type", () => {
    for (const variable of doc.variables) {
      for (const value of Object.values(variable.valuesByMode)) {
        if (typeof value === "object" && "type" in value) {
          expect(byId.get(value.id)?.resolvedType, `${variable.id} → ${value.id}`).toBe(
            variable.resolvedType,
          );
        }
      }
    }
    expect(byId.get("brand-primary")?.valuesByMode).toEqual({
      light: { type: "VARIABLE_ALIAS", id: "blue-500" },
      dark: { type: "VARIABLE_ALIAS", id: "blue-400" },
    });
  });

  it("resolves every colour, through its aliases, to the model's value", () => {
    for (const variable of doc.variables.filter((v) => v.resolvedType === "COLOR")) {
      for (const mode of TOKEN_MODES) {
        const own = variable.valuesByMode[variable.collectionId === "base" ? "value" : mode];
        const rgba = resolveValue(own as FigmaVariableValue, mode) as FigmaRgba;
        const expected = clipRgba(
          toRgba(
            parseColor(index.resolve(variable.id, mode) ?? "") ?? {
              space: "srgb",
              components: [0, 0, 0],
              alpha: 1,
            },
          ),
        );
        expect(rgba.r, `${variable.id} ${mode}`).toBeCloseTo(expected.r, 5);
        expect(rgba.a, `${variable.id} ${mode}`).toBeCloseTo(expected.a, 5);
      }
    }
  });

  it("uses only scopes the Plugin API accepts for each type", () => {
    const fills = ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL"];
    for (const variable of doc.variables) {
      for (const scope of variable.scopes)
        expect(FIGMA_SCOPES_BY_TYPE[variable.resolvedType]).toContain(scope);
      if (variable.scopes.includes("ALL_SCOPES")) expect(variable.scopes).toEqual(["ALL_SCOPES"]);
      if (variable.scopes.includes("ALL_FILLS"))
        expect(variable.scopes.some((s) => fills.includes(s))).toBe(false);
    }
    expect(byId.get("blue-500")?.scopes).toEqual([]);
    expect(byId.get("radius-control")?.scopes).toEqual(["CORNER_RADIUS"]);
    expect(byId.get("font-weight-heading")?.scopes).toEqual(["FONT_WEIGHT"]);
  });

  it("maps lengths, durations and font stacks to FLOAT and STRING", () => {
    expect(byId.get("radius-chip")).toMatchObject({
      resolvedType: "FLOAT",
      valuesByMode: { value: 6 },
    });
    expect(byId.get("control-height-md")?.valuesByMode).toEqual({ value: 40 });
    expect(byId.get("duration-micro")).toMatchObject({
      resolvedType: "FLOAT",
      valuesByMode: { value: 100 },
    });
    expect(byId.get("font-sans")).toMatchObject({
      resolvedType: "STRING",
      valuesByMode: { value: "Geist" },
    });
    expect(byId.get("primary")?.codeSyntax.WEB).toBe("hsl(var(--primary))");
    expect(byId.get("neutral-12")?.name).toBe("scale/neutral/12");
  });

  it("skips what has no variable type, with a reason", () => {
    const skipped = new Map(doc.skipped.map((entry) => [entry.cssVar, entry.reason]));
    expect(skipped.get("--elevation-sm")).toContain("shadow");
    expect(skipped.get("--brand-gradient-logo")).toContain("gradient");
    expect(skipped.get("--category-1")).toBe("colour the exporter cannot evaluate");
    expect(doc.skipped.find((entry) => entry.cssVar === "--category-1")?.css).toContain(
      "oklch(from",
    );
    expect(byId.has("elevation-sm")).toBe(false);
  });

  it("writes a single Theme mode when one mode is exported", () => {
    const single = toFigmaVariables(model, { modes: ["light"] });
    expect(single.collections[1]?.modes).toEqual([{ modeId: "light", name: "Light" }]);
    expect(single.collections[1]?.defaultModeId).toBe("light");
    for (const variable of single.variables)
      expect(Object.keys(variable.valuesByMode)).toHaveLength(1);
  });
});

describe("CSS variables export", () => {
  const css = toCssVariables(model);
  const read = readCssVariables(css);

  it("writes light on :root and only what dark changes on .dark", () => {
    expect(read.light.get("brand-primary")).toBe(ref("blue-500"));
    expect(css).toMatch(/\.dark \{[^}]*--brand-primary: var\(--blue-400\);/u);
    expect(css).not.toMatch(/\.dark \{[^}]*--primary:/u);
    expect(css).toContain('put class="dark" on <html>');
  });

  it("restates on .dark an alias whose target changes with the mode", () => {
    expect(css).toMatch(/\.dark \{[^}]*--surface-alias: var\(--neutral-1\);/u);
  });

  it("round-trips: every variable resolves to the model's value in both modes", () => {
    for (const mode of TOKEN_MODES) {
      const lookup = (name: string) => read[mode].get(name);
      for (const token of model.tokens) {
        expect(
          substituteVars(read[mode].get(token.cssVar) ?? "", lookup),
          `${mode} --${token.cssVar}`,
        ).toBe(index.resolve(token.cssVar, mode));
      }
    }
  });

  it("writes one :root block for one mode", () => {
    const dark = toCssVariables(model, { modes: ["dark"] });
    expect(dark).not.toContain(".dark");
    expect(readCssVariables(dark).light.get("neutral-1")).toBe("#0a0a0a");
  });
});

describe("Tailwind v4 export", () => {
  const css = toTailwindTheme(model);
  const block = (selector: string) => {
    const start = css.indexOf(`${selector} {`);
    return start === -1 ? "" : css.slice(start, css.indexOf("}", start) + 1);
  };

  it("declares namespaced tokens under their own names", () => {
    const theme = block("@theme static");
    expect(theme).toContain("--radius-control: 6px;");
    expect(theme).toContain("--ease-out: cubic-bezier(0.16, 1, 0.3, 1);");
    expect(theme).toContain("--font-weight-heading: 600;");
    expect(theme).toContain("--font-sans:");
    expect(block(":root")).not.toContain("--radius-control:");
  });

  it("maps other colours and shadows to utilities by reference", () => {
    const inline = block("@theme inline");
    expect(inline).toContain("--color-primary: hsl(var(--primary));");
    expect(inline).toContain("--color-neutral-1: var(--neutral-1);");
    expect(inline).toContain("--shadow-elevation-sm: var(--elevation-sm);");
    expect(inline).not.toContain("--color-radius");
  });

  it("references only variables it declares, and never itself", () => {
    const declared = new Set([...css.matchAll(/^\s*--([\w-]+):/gmu)].map((m) => m[1]));
    for (const [, name] of block("@theme inline").matchAll(/var\(--([\w-]+)\)/gu))
      expect(declared).toContain(name);
    for (const [, name, value] of css.matchAll(/--([\w-]+): ([^;]*);/gu)) {
      expect(value, `--${name}`).not.toBe(`var(--${name})`);
    }
  });

  it("follows the .dark class for the dark variant when both modes ship", () => {
    expect(css).toContain("@custom-variant dark (&:where(.dark, .dark *));");
    expect(toTailwindTheme(model, { modes: ["light"] })).not.toContain("@custom-variant");
  });
});

describe("format registry and file names", () => {
  it("round-trips every file name it produces", () => {
    for (const format of TOKEN_EXPORT_FORMATS) {
      for (const mode of EXPORT_MODE_CHOICES) {
        const file = exportFileName("linear", format.id, mode);
        expect(parseExportFileName(file), file).toEqual({
          language: "linear",
          format: format.id,
          mode,
        });
      }
    }
    expect(exportFileName("linear", "dtcg", "both")).toBe("linear.resolver.json");
    expect(exportFileName("linear", "dtcg", "dark")).toBe("linear.dark.tokens.json");
    expect(exportFileName("linear", "css", "both")).toBe("linear.css");
    expect(exportFileNames(["a", "b"])).toHaveLength(
      2 * TOKEN_EXPORT_FORMATS.length * EXPORT_MODE_CHOICES.length,
    );
  });

  it("rejects names it would never produce", () => {
    for (const file of [
      "linear.light.resolver.json",
      "linear.tokens.json",
      "../linear.css",
      "Linear.css",
      "linear.scss",
    ]) {
      expect(parseExportFileName(file), file).toBeNull();
    }
  });

  it("serializes JSON formats to parseable JSON", () => {
    for (const mode of EXPORT_MODE_CHOICES) {
      expect(() => JSON.parse(serializeTokens(model, "dtcg", mode))).not.toThrow();
      expect(() => JSON.parse(serializeTokens(model, "figma", mode))).not.toThrow();
    }
  });
});
