import { serializeTokens } from "@nebutra/design-sync/serialize/formats";
import { describe, expect, it } from "vitest";
import { languageTokenModel } from "./export-model";
import { groupSkipped, skippedTokens } from "./export-skipped";

const factory = languageTokenModel("factory");
if (!factory) throw new Error("no factory model");

describe("skippedTokens", () => {
  it("reads the list from every JSON shape the exports write", () => {
    const resolver = skippedTokens(serializeTokens(factory, "dtcg", "both"));
    const single = skippedTokens(serializeTokens(factory, "dtcg", "light"));
    const figma = skippedTokens(serializeTokens(factory, "figma", "both"));
    expect(resolver.length).toBeGreaterThan(0);
    expect(single.length).toBeGreaterThan(0);
    expect(figma.length).toBeGreaterThan(0);
    for (const entry of [...resolver, ...single, ...figma]) {
      expect(entry.cssVar).toMatch(/^--[\w-]+$/u);
      expect(entry.reason.length).toBeGreaterThan(0);
    }
  });

  it("finds nothing in the CSS formats or in text that is not JSON", () => {
    expect(skippedTokens(serializeTokens(factory, "css", "both"))).toEqual([]);
    expect(skippedTokens(serializeTokens(factory, "tailwind", "dark"))).toEqual([]);
    expect(skippedTokens("null")).toEqual([]);
    expect(skippedTokens('{"skipped":[{"cssVar":1}]}')).toEqual([]);
  });

  it("groups by reason, largest group first", () => {
    const grouped = groupSkipped([
      { cssVar: "--a", reason: "one" },
      { cssVar: "--b", reason: "two" },
      { cssVar: "--c", reason: "two" },
    ]);
    expect(grouped).toEqual([
      { reason: "two", vars: ["--b", "--c"] },
      { reason: "one", vars: ["--a"] },
    ]);
  });
});
