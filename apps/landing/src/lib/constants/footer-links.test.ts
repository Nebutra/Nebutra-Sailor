import { describe, expect, it } from "vitest";
import { createPublicDocsUrl } from "@/lib/docs-links";
import { FOOTER_COLUMNS } from "./footer-links";

describe("landing footer columns", () => {
  it("exposes the public documentation link and omits retired Forge/Ideas links", () => {
    const product = FOOTER_COLUMNS.find((column) => column.titleKey === "product");
    const resources = FOOTER_COLUMNS.find((column) => column.titleKey === "resources");
    const docs = product?.links.find((link) => link.labelKey === "docs");

    expect(docs).toEqual({
      labelKey: "docs",
      href: createPublicDocsUrl(),
      external: true,
    });
    expect(product?.links.find((link) => link.labelKey === "forge")).toBeUndefined();
    expect(resources?.links.find((link) => link.labelKey === "ideas")).toBeUndefined();
  });
});
