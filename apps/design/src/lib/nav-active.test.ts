import { describe, expect, it } from "vitest";
import { activeHref } from "@/lib/nav-active";

const items = [
  { href: "/ecosystem" },
  { href: "/palette" },
  { href: "/templates" },
  { href: "/tokens" },
  { href: "/tokens/color" },
];

describe("activeHref", () => {
  it("prefers the item for the page itself", () => {
    expect(activeHref(items, "/tokens/color")).toBe("/tokens/color");
    expect(activeHref(items, "/tokens")).toBe("/tokens");
  });

  it("falls back to the page's listed parent, so a detail page names where it lives", () => {
    expect(activeHref(items, "/templates/workplace")).toBe("/templates");
    expect(activeHref(items, "/tokens/color/contrast")).toBe("/tokens/color");
  });

  it("matches whole path segments only", () => {
    expect(activeHref(items, "/templatesque")).toBeUndefined();
    expect(activeHref(items, "/palettes/warm")).toBeUndefined();
  });

  it("finds nothing for a page outside every item", () => {
    expect(activeHref(items, "/components/button")).toBeUndefined();
  });
});
