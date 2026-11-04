import { describe, expect, it } from "vitest";
import { derive, deriveVariants, importLineFor } from "./derive";
import { COMPONENTS, COMPONENTS_BY_SLUG, type ComponentEntry } from "./registry";

const entry = (overrides: Partial<ComponentEntry>): ComponentEntry => ({
  ...(COMPONENTS_BY_SLUG.get("button") as ComponentEntry),
  ...overrides,
});

describe("importLineFor", () => {
  it("imports what the page covers, minus the cva helpers", () => {
    const line = importLineFor(entry({ covers: ["Badge", "badgeVariants"] }), "@nebutra/ui/x");
    expect(line).toContain("Badge");
    expect(line).not.toContain("badgeVariants");
    expect(line).toContain('"@nebutra/ui/x"');
  });

  it("falls back to the headline name for a long list", () => {
    const line = importLineFor(
      entry({ name: "Menu", covers: ["MenuA", "MenuB", "MenuC", "MenuD", "MenuE"] }),
      "@nebutra/ui",
    );
    expect(line).toContain("Menu");
    expect(line).not.toContain("MenuA");
  });
});

describe("deriveVariants", () => {
  it("finds every cva map and axis the registry asks for", () => {
    for (const component of COMPONENTS) {
      const { cva, axes } = deriveVariants(component);
      expect(Object.keys(cva).sort(), component.slug).toEqual(
        (component.cva ?? []).map((request) => request.as).sort(),
      );
      expect(Object.keys(axes).sort(), component.slug).toEqual(
        (component.axes ?? []).map((request) => request.as).sort(),
      );
    }
  });

  it("reads the button's variants out of the source", () => {
    const button = deriveVariants(COMPONENTS_BY_SLUG.get("button") as ComponentEntry);
    expect(Object.keys(button.cva.button?.variants ?? {}).length).toBeGreaterThan(0);
  });
});

describe("derive", () => {
  it("adds the source file to the variants", () => {
    const button = COMPONENTS_BY_SLUG.get("button") as ComponentEntry;
    const derived = derive(button);
    expect(derived.sourceFile).toBe(`packages/design/ui/src/${button.entry}`);
    expect(derived.cva).toEqual(deriveVariants(button).cva);
  });
});
