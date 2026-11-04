import { LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import { tokenValue } from "@nebutra/tokens/values";
import { describe, expect, it } from "vitest";
import { languageTokens, parseSkinCss, valueFormat } from "./tokens";

const FIXTURE = `/* catalog header */
html[data-brand="demo"] {
  /* ── Color roles (carrier) ── */
  --role-canvas: 0 0% 100%;

  /* ── shadcn bridge (primary = action CTA) ── */
  --background: 0 0% 100%;
  --primary: 64 89% 54%;

  /* Shape slots */
  --radius-button: 6px;
  --elevation-card: 0 1px 2px
    rgba(0, 0, 0, 0.1);
}

html.dark[data-brand="demo"] {
  /* ── shadcn bridge (primary = action CTA) ── */
  --background: 210 11% 4%;
}

html[data-brand="other"] {
  --background: 1 1% 1%;
}
`;

describe("parseSkinCss", () => {
  const skins = parseSkinCss(FIXTURE);

  it("reads one entry per language, with the light block and the dark overrides apart", () => {
    expect([...skins.keys()]).toEqual(["demo", "other"]);
    expect(skins.get("demo")?.light.map((d) => d.name)).toEqual([
      "role-canvas",
      "background",
      "primary",
      "radius-button",
      "elevation-card",
    ]);
    expect(skins.get("demo")?.dark).toEqual([
      { name: "background", value: "210 11% 4%", section: "shadcn bridge" },
    ]);
    expect(skins.get("other")?.dark).toEqual([]);
  });

  it("names each declaration after the comment above it, without the aside", () => {
    const sections = skins.get("demo")?.light.map((d) => d.section);
    expect(sections).toEqual([
      "Color roles",
      "shadcn bridge",
      "shadcn bridge",
      "Shape slots",
      "Shape slots",
    ]);
    // A declaration before any comment still has a section.
    expect(skins.get("other")?.light[0]?.section).toBe("Variables");
  });

  it("collapses a value that spans lines", () => {
    const card = skins.get("demo")?.light.find((d) => d.name === "elevation-card");
    expect(card?.value).toBe("0 1px 2px rgba(0, 0, 0, 0.1)");
  });
});

describe("valueFormat", () => {
  it("tells bare HSL channels from complete CSS values", () => {
    expect(valueFormat("64 89% 54%")).toBe("hsl-channels");
    expect(valueFormat("210 11.1% 5.3%")).toBe("hsl-channels");
    expect(valueFormat("hsl(64 89% 54%)")).toBe("css");
    expect(valueFormat("6px")).toBe("css");
  });
});

describe("languageTokens", () => {
  it("answers for every language in the registry, in both modes", () => {
    for (const language of LANGUAGE_REGISTRY.languages) {
      for (const mode of ["light", "dark"] as const) {
        const sections = languageTokens(language.id, mode);
        expect(sections, `${language.id} ${mode}`).not.toBeNull();
        const names = sections?.flatMap((s) => s.variables.map((v) => v.name)) ?? [];
        expect(names, `${language.id} ${mode}`).toContain("--background");
        expect(names, `${language.id} ${mode}`).toContain("--primary");
      }
    }
  });

  it("reads Factory from the token values the stylesheet is generated into", () => {
    for (const mode of ["light", "dark"] as const) {
      const all = languageTokens("factory", mode)?.flatMap((s) => s.variables) ?? [];
      expect(all.find((v) => v.name === "--background")?.value).toBe(
        tokenValue("--background", mode),
      );
    }
  });

  it("applies a skin's dark block over its light block", () => {
    const value = (mode: "light" | "dark") =>
      languageTokens("linear", mode)
        ?.flatMap((s) => s.variables)
        .find((v) => v.name === "--background")?.value;
    expect(value("light")).toBeDefined();
    expect(value("dark")).toBeDefined();
    expect(value("dark")).not.toBe(value("light"));
  });

  it("returns null for a language that does not exist", () => {
    expect(languageTokens("comic-sans", "light")).toBeNull();
  });
});
