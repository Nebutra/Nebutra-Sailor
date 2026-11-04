import { describe, expect, it } from "vitest";
import { componentTokens, cssIndex, languageOverrides, TOKENLESS } from "./component-tokens-source";
import { COMPONENTS, COMPONENTS_BY_SLUG } from "./registry";

function entry(slug: string) {
  const found = COMPONENTS_BY_SLUG.get(slug);
  if (!found) throw new Error(`no registry entry ${slug}`);
  return found;
}

describe("component tokens, read from the real library", () => {
  it("indexes the real stylesheet chain", () => {
    const index = cssIndex();
    expect(index.theme.get("--color-primary")?.value).toBe("hsl(var(--primary))");
    expect(index.rules.get("btn-brand-default")?.map((read) => read.name)).toContain(
      "--btn-default-bg",
    );
  });

  it("every catalog component reads a token, or is listed as tokenless with a reason", () => {
    const unexplained = COMPONENTS.filter(
      (component) =>
        componentTokens(component).tokens.length === 0 && !(component.slug in TOKENLESS),
    ).map((component) => component.slug);
    expect(unexplained).toEqual([]);
  });

  it("keeps the tokenless list honest: listed components really read nothing", () => {
    for (const [slug, reason] of Object.entries(TOKENLESS)) {
      expect(reason.length, slug).toBeGreaterThan(20);
      expect(
        componentTokens(entry(slug)).tokens.map((token) => token.name),
        slug,
      ).toEqual([]);
    }
  });

  it("follows Button into its variants and recipe class", () => {
    const { tokens, files } = componentTokens(entry("button"));
    const names = tokens.map((token) => token.name);
    expect(files[0]).toBe("packages/design/ui/src/primitives/button.tsx");
    expect(files).toContain("packages/design/ui/src/primitives/button-variants.ts");
    expect(names).toEqual(
      expect.arrayContaining([
        "--btn-default-bg",
        "--btn-default-radius",
        "--control-height-md",
        "--destructive",
      ]),
    );
  });

  it("does not credit a component with the tokens of another component it renders", () => {
    const { files } = componentTokens(entry("dialog"));
    expect(files).not.toContain("packages/design/ui/src/primitives/button.tsx");
  });

  it("reports which languages declare a token, and the default declares none", () => {
    const overrides = languageOverrides(["--primary", "--not-a-real-token"]);
    const factory = overrides.find((language) => language.id === "factory");
    const linear = overrides.find((language) => language.id === "linear");
    expect(factory?.declares).toEqual([]);
    expect(linear?.declares).toEqual(["--primary"]);
  });
});
