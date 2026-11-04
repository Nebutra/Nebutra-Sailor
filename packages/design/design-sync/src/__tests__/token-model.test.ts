import { describe, expect, it } from "vitest";
import { indexTokenModel, readModeBlocks } from "../serialize/token-model";
import { fixtureModel, fixtureRecipeCss, ref } from "./token-fixture";

const model = fixtureModel();
const index = indexTokenModel(model);
const token = (cssVar: string) => {
  const found = index.byVar.get(cssVar);
  if (!found) throw new Error(`no token --${cssVar}`);
  return found;
};

describe("token model: stylesheet blocks", () => {
  it("reads :root and .dark blocks, later declarations winning, at-rules and component rules ignored", () => {
    const blocks = readModeBlocks(fixtureRecipeCss);
    expect(blocks.light["control-border"]).toContain("black");
    expect(blocks.dark["control-border"]).toContain("white");
    expect(blocks.light["elevation-overlay"]).toBe(
      "var(--shadow-xl, 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1))",
    );
    expect(blocks.light["color-hairline"]).toBeUndefined();
    expect(blocks.light["not-a-token"]).toBeUndefined();
  });
});

describe("token model: the DTCG base", () => {
  it("keeps a DTCG alias as an alias, per mode", () => {
    expect(token("brand-primary").values.light).toEqual({
      kind: "alias",
      target: "blue-500",
      css: ref("blue-500"),
    });
    expect(token("brand-primary").values.dark).toEqual({
      kind: "alias",
      target: "blue-400",
      css: ref("blue-400"),
    });
    expect(token("radius").values.light).toMatchObject({ kind: "alias", target: "radius-md" });
  });

  it("inlines an alias to a build-only primitive", () => {
    expect(token("neutral-1").values.light).toEqual({ kind: "literal", css: "#ffffff" });
  });

  it("lets the last declaration of a variable name win", () => {
    expect(token("neutral-1").path).toEqual(["scale", "neutral", "1"]);
    expect(model.tokens.filter((t) => t.cssVar === "neutral-1")).toHaveLength(1);
  });

  it("runs the build's derive hooks on each mode tree", () => {
    expect(token("neutral-6").values.light.css).toBe("#cccccc");
  });

  it("types tokens from $type, refining DTCG strings by their value", () => {
    expect(token("primary")).toMatchObject({ type: "color", format: "hsl-channels" });
    expect(token("font-weight-heading").type).toBe("fontWeight");
    expect(token("layer-raised").type).toBe("number");
    expect(token("tracking-tight").type).toBe("string");
    expect(token("brand-gradient-logo").type).toBe("gradient");
    expect(token("elevation-sm").type).toBe("shadow");
    expect(token("font-sans").type).toBe("fontFamily");
  });

  it("borrows the description from whichever mode declares one", () => {
    expect(token("neutral-12").description).toBe("High-contrast text.");
    expect(token("brand-primary").description).toBe("Brand mark colour.");
  });
});

describe("token model: layers", () => {
  it("fill-only layers add missing variables and never override", () => {
    expect(token("neutral-1").values.light.css).toBe("#ffffff");
    expect(token("edge-faint")).toMatchObject({
      type: "color",
      origins: { light: "styles", dark: "styles" },
    });
    expect(token("edge-faint").values.dark.css).toBe("rgb(255 255 255 / 0.04)");
  });

  it("applies a skin's light block in dark unless the dark block restates it", () => {
    expect(token("primary").values.light.css).toBe("64 89% 54%");
    expect(token("primary").values.dark.css).toBe("64 89% 54%");
    expect(token("primary").origins).toEqual({ light: "language", dark: "language" });
    expect(token("role-canvas").values.dark.css).toBe("210 11% 4%");
    expect(token("radius-control").values.light.css).toBe("6px");
  });

  it("detects var() and hsl(var()) aliases in stylesheet values", () => {
    expect(token("radius-button").values.light).toMatchObject({
      kind: "alias",
      target: "radius-control",
    });
    expect(token("radius-button").type).toBe("dimension");
    expect(token("btn-default-bg").values.light).toMatchObject({
      kind: "alias",
      target: "primary",
    });
    expect(token("btn-default-hover-bg").values.light.kind).toBe("literal");
  });

  it("treats a var() whose target is undeclared as a literal with its fallback", () => {
    expect(token("elevation-overlay").values.light.kind).toBe("literal");
    expect(index.resolve("elevation-overlay", "light")).toBe(
      "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
    );
  });

  it("keeps colours it cannot evaluate typed as colours", () => {
    expect(token("category-1").type).toBe("color");
  });

  it("names layer-only variables by their first segment", () => {
    expect(token("role-canvas").path).toEqual(["role", "canvas"]);
    expect(token("edge-faint").name).toBe("edge.faint");
  });

  it("moves a name that would collide with a DTCG group out of the way", () => {
    expect(token("brand").path).toEqual(["css", "brand"]);
  });
});

describe("token model: reading", () => {
  it("resolves references per mode", () => {
    expect(index.resolve("brand-primary", "light")).toBe("#0033fe");
    expect(index.resolve("brand-primary", "dark")).toBe("#3366ff");
    expect(index.resolve("btn-default-bg", "dark")).toBe("hsl(64 89% 54%)");
  });

  it("calls a token mode-invariant only when its references are too", () => {
    expect(index.invariant("radius-md")).toBe(true);
    expect(index.invariant("radius-button")).toBe(true);
    expect(index.invariant("neutral-1")).toBe(false);
    expect(index.invariant("surface-alias")).toBe(false);
  });

  it("carries the language and its default mode", () => {
    expect(model.language).toEqual({ id: "demo", name: "Demo" });
    expect(model.defaultMode).toBe("dark");
  });
});
