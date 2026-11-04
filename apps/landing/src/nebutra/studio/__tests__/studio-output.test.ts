/**
 * Studio's token export: a preset becomes the same token model the design
 * site exports per language (apps/design /tokens/export), with the preset's
 * Brand Package as the language layer, through the shared design-sync
 * serializers.
 */

import {
  type DtcgResolverDocument,
  type FigmaVariablesDocument,
  indexTokenModel,
  readCssVariables,
  readDtcgResolver,
  TOKEN_MODES,
} from "@nebutra/design-sync/serialize/formats";
import { getLanguageById, LANGUAGE_REGISTRY } from "@nebutra/theme/client";
import type { Preset } from "@nebutra/tokens/preset";
import { describe, expect, it } from "vitest";
import { presetExportFile, presetExportStem, presetTokenModel } from "../studio-output";

const resolved = async (preset: Preset, cssVar: string, mode: "light" | "dark" = "light") =>
  indexTokenModel(await presetTokenModel(preset)).resolve(cssVar, mode);

describe("presetExportStem", () => {
  it("is the language for a plain language and marks a tuned one", () => {
    expect(presetExportStem({ base: "linear" })).toBe("linear");
    expect(presetExportStem({ base: "linear", radius: "full" })).toBe("linear-preset");
  });
});

describe("presetTokenModel", () => {
  it("is the token source alone for plain factory", async () => {
    const model = await presetTokenModel({ base: "factory" });
    expect(model.language.id).toBe("factory");
    expect(model.tokens.some((token) => token.origins.light === "language")).toBe(false);
  });

  it("opens in the registry's mode, as the design site's files do, unless the preset picks one", async () => {
    for (const language of LANGUAGE_REGISTRY.languages) {
      const model = await presetTokenModel({ base: language.id as Preset["base"] });
      expect(model.defaultMode, language.id).toBe(language.darkDefault ? "dark" : "light");
    }
    expect((await presetTokenModel({ base: "factory", mode: "light" })).defaultMode).toBe("light");
    expect((await presetTokenModel({ base: "stripe", mode: "dark" })).defaultMode).toBe("dark");
  });

  it("takes a plain language's own skin and default mode", async () => {
    const model = await presetTokenModel({ base: "linear" });
    expect(model.defaultMode).toBe("dark");
    expect(model.tokens.some((token) => token.origins.light === "language")).toBe(true);
  });

  it("names the file's language as the registry does", async () => {
    const name = getLanguageById("linear")?.name;
    expect(name).toBeTruthy();
    expect((await presetTokenModel({ base: "linear" })).language.name).toBe(name);
    expect((await presetTokenModel({ base: "linear", radius: "sm" })).language.name).toBe(
      `${name} preset`,
    );
  });

  it("carries what the preset tunes", async () => {
    const plain = await resolved({ base: "factory" }, "primary");
    const tinted = await resolved({ base: "factory", brandColor: "#e11d48" }, "primary");
    expect(tinted).not.toBe(plain);

    const model = await presetTokenModel({ base: "stripe", radius: "full" });
    const base = indexTokenModel(await presetTokenModel({ base: "stripe" }));
    const index = indexTokenModel(model);
    const changed = model.tokens.filter(
      (token) =>
        token.cssVar.startsWith("radius") &&
        index.resolve(token.cssVar, "light") !== base.resolve(token.cssVar, "light"),
    );
    expect(changed.length).toBeGreaterThan(0);
  });

  it("adds recipe.css when the caller has it, and only then", async () => {
    const recipeCss = ":root { --btn-default-bg: hsl(var(--primary)); }";
    const without = indexTokenModel(await presetTokenModel({ base: "factory" }));
    const withRecipe = indexTokenModel(await presetTokenModel({ base: "factory" }, { recipeCss }));
    expect(without.byVar.has("btn-default-bg")).toBe(false);
    expect(withRecipe.byVar.get("btn-default-bg")?.origins.light).toBe("recipe");
  });

  it("never leaves an alias without its target", async () => {
    const model = await presetTokenModel({ base: "vercel", neutral: "warm", mode: "dark" });
    const index = indexTokenModel(model);
    for (const token of model.tokens) {
      for (const mode of TOKEN_MODES) {
        const value = token.values[mode];
        if (value.kind === "alias") expect(index.byVar.has(value.target), token.cssVar).toBe(true);
        expect(index.resolve(token.cssVar, mode), token.cssVar).not.toBeNull();
      }
    }
  });
});

describe("presetExportFile", () => {
  it("names files as the design site does and writes every format", async () => {
    const model = await presetTokenModel({ base: "raycast", radius: "sm" });

    const resolver = await presetExportFile(model, "dtcg", "both");
    expect(resolver.name).toBe("raycast-preset.resolver.json");
    const doc = JSON.parse(resolver.text) as DtcgResolverDocument;
    for (const mode of TOKEN_MODES) expect(readDtcgResolver(doc, mode).size).toBeGreaterThan(100);

    const figma = await presetExportFile(model, "figma", "dark");
    expect(figma.name).toBe("raycast-preset.dark.figma.json");
    expect(figma.mime).toBe("application/json");
    const variables = (JSON.parse(figma.text) as FigmaVariablesDocument).variables;
    expect(variables.length).toBeGreaterThan(100);

    const css = await presetExportFile(model, "css", "both");
    expect(css.name).toBe("raycast-preset.css");
    const read = readCssVariables(css.text);
    for (const token of model.tokens)
      expect(read.dark.get(token.cssVar)).toBe(token.values.dark.css);

    const tailwind = await presetExportFile(model, "tailwind", "light");
    expect(tailwind.name).toBe("raycast-preset.light.tailwind.css");
    expect(tailwind.text).toContain("@theme");
  });
});
