import { describe, expect, it } from "vitest";
import { isTemplatePreview } from "./template-preview";
import { previewHref, TEMPLATES } from "./templates";

describe("isTemplatePreview", () => {
  it("matches every preview URL the template model builds", () => {
    for (const template of TEMPLATES) {
      expect(isTemplatePreview(previewHref(template.slug))).toBe(true);
      for (const variant of template.variants ?? []) {
        expect(isTemplatePreview(previewHref(template.slug, variant.id))).toBe(true);
      }
    }
  });

  it("leaves the docs pages, the template pages included, in the shell", () => {
    for (const path of [
      "/",
      "/zh",
      "/templates",
      "/templates/workplace",
      "/templates/workplace/markdown",
      "/templates/previews",
    ]) {
      expect(isTemplatePreview(path)).toBe(false);
    }
  });
});
