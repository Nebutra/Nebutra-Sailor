import {
  type FigmaVariablesDocument,
  serializeTokens,
} from "@nebutra/design-sync/serialize/formats";
import { describe, expect, it } from "vitest";
import { languageTokenModel } from "../../../../(tokens)/tokens/export/_lib/export-model";
import { figmaPreview } from "./figma-preview";

const vercel = languageTokenModel("vercel");
const linear = languageTokenModel("linear");
if (!vercel || !linear) throw new Error("no token model");

const both = serializeTokens(vercel, "figma", "both");
const light = serializeTokens(vercel, "figma", "light");
const parsed = (text: string) => JSON.parse(text) as FigmaVariablesDocument;

/** A two-collection file small enough to count by hand. */
function tiny(): FigmaVariablesDocument {
  const doc = parsed(both);
  const variable = (
    id: string,
    collectionId: "base" | "theme",
    resolvedType: "COLOR" | "FLOAT" | "STRING",
    scopes: string[],
    value: unknown,
  ) => ({
    id,
    name: id.replace(/-/gu, "/"),
    collectionId,
    resolvedType,
    description: "",
    scopes,
    codeSyntax: { WEB: `var(--${id})` },
    valuesByMode: collectionId === "base" ? { value } : { light: value, dark: value },
  });
  const red = { r: 1, g: 0, b: 0, a: 1 };
  return {
    ...doc,
    language: { id: "tiny", name: "Tiny" },
    variables: [
      variable("color-red", "base", "COLOR", [], red),
      variable("color-blue", "base", "COLOR", [], red),
      variable("space-1", "base", "FLOAT", ["GAP"], 4),
      variable("font-sans", "base", "STRING", ["FONT_FAMILY"], "Geist"),
      variable("brand-primary", "theme", "COLOR", ["ALL_FILLS"], {
        type: "VARIABLE_ALIAS",
        id: "color-red",
      }),
      variable("radius-md", "theme", "FLOAT", ["CORNER_RADIUS"], 8),
    ] as FigmaVariablesDocument["variables"],
    skipped: [
      { cssVar: "--ease-out", name: "easing.out", type: "cubicBezier", reason: "easing" },
      { cssVar: "--shadow-sm", name: "shadow.sm", type: "shadow", reason: "shadow" },
      { cssVar: "--shadow-md", name: "shadow.md", type: "shadow", reason: "shadow" },
    ],
  };
}

describe("figmaPreview", () => {
  it("counts every collection by type, aliases and hidden variables", () => {
    const preview = figmaPreview(JSON.stringify(tiny()));
    expect(preview?.language).toEqual({ id: "tiny", name: "Tiny" });
    expect(preview?.total).toBe(6);
    expect(preview?.collections).toEqual([
      {
        id: "base",
        name: "Base",
        modes: ["Value"],
        total: 4,
        byType: { COLOR: 2, FLOAT: 1, STRING: 1 },
        aliases: 0,
        hidden: 2,
      },
      {
        id: "theme",
        name: "Theme",
        modes: ["Light", "Dark"],
        total: 2,
        byType: { COLOR: 1, FLOAT: 1, STRING: 0 },
        aliases: 1,
        hidden: 0,
      },
    ]);
  });

  it("gives each variable its Figma name, type, scopes, code syntax and collection", () => {
    const rows = figmaPreview(JSON.stringify(tiny()))?.rows ?? [];
    expect(rows[4]).toEqual({
      id: "brand-primary",
      name: "brand/primary",
      collection: "Theme",
      type: "COLOR",
      scopes: ["ALL_FILLS"],
      codeSyntax: "var(--brand-primary)",
      alias: true,
    });
    expect(rows.map((row) => row.alias)).toEqual([false, false, false, false, true, false]);
  });

  it("samples the first variable of each top-level group, in file order", () => {
    const preview = figmaPreview(JSON.stringify(tiny()));
    expect(preview?.sample.map((row) => row.name)).toEqual([
      "color/red",
      "space/1",
      "font/sans",
      "brand/primary",
      "radius/md",
    ]);
    expect(preview?.groups).toBe(5);
  });

  it("groups the skipped tokens by reason, most common first", () => {
    const preview = figmaPreview(JSON.stringify(tiny()));
    expect(preview?.skippedTotal).toBe(3);
    expect(preview?.skipped).toEqual([
      { reason: "shadow", vars: ["--shadow-sm", "--shadow-md"] },
      { reason: "easing", vars: ["--ease-out"] },
    ]);
  });

  it("agrees with a real export in both modes", () => {
    const doc = parsed(both);
    const preview = figmaPreview(both);
    expect(preview?.language).toEqual(doc.language);
    expect(preview?.total).toBe(doc.variables.length);
    expect(preview?.rows).toHaveLength(doc.variables.length);
    expect(preview?.collections.map((collection) => collection.modes)).toEqual([
      ["Value"],
      ["Light", "Dark"],
    ]);
    for (const collection of preview?.collections ?? []) {
      const { COLOR, FLOAT, STRING } = collection.byType;
      expect(COLOR + FLOAT + STRING).toBe(collection.total);
    }
    expect(preview?.collections.reduce((sum, collection) => sum + collection.total, 0)).toBe(
      doc.variables.length,
    );
    expect(preview?.skippedTotal).toBe(doc.skipped.length);
    expect(preview?.skippedTotal).toBeGreaterThan(0);
    const tops = new Set(doc.variables.map((variable) => variable.name.split("/")[0]));
    expect(preview?.sample).toHaveLength(tops.size);
    expect(new Set(preview?.sample.map((row) => row.name.split("/")[0])).size).toBe(tops.size);
  });

  it("reads a one-mode file as a Theme with that mode", () => {
    expect(figmaPreview(light)?.collections.map((collection) => collection.modes)).toEqual([
      ["Value"],
      ["Light"],
    ]);
  });

  it("tells two languages apart", () => {
    const other = figmaPreview(serializeTokens(linear, "figma", "both"));
    expect(other?.language.id).toBe("linear");
    expect(other?.total).not.toBe(figmaPreview(both)?.total);
  });

  it("returns null for anything that is not a Figma Variables file", () => {
    expect(figmaPreview("not json")).toBeNull();
    expect(figmaPreview("null")).toBeNull();
    expect(figmaPreview("{}")).toBeNull();
    expect(figmaPreview(serializeTokens(vercel, "dtcg", "light"))).toBeNull();
    expect(figmaPreview(JSON.stringify({ ...tiny(), format: "something-else" }))).toBeNull();
    expect(figmaPreview(JSON.stringify({ ...tiny(), variables: "x" }))).toBeNull();
  });
});
