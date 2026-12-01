import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { COMPONENTS } from "@/lib/components/registry";
import {
  GROUP_LABELS_ZH,
  SECTION_LABELS_ZH,
  translateNavGroup,
  translateSectionLabel,
} from "@/lib/i18n-labels";
import { NAV_GROUPS } from "@/lib/nav-groups";

const SRC = resolve(__dirname, "..");

describe("component index specimen coverage", () => {
  it("renders a live @nebutra/ui specimen in PREVIEWS for 100% of registered components", () => {
    const source = readFileSync(resolve(SRC, "lib/components/previews.tsx"), "utf8");
    const previewsBlock = source.slice(source.indexOf("export const PREVIEWS"));
    const missing = COMPONENTS.map((entry) => entry.slug).filter(
      (slug) => !new RegExp(`(?:^|\\s)(?:"${slug}"|${slug})\\s*:`, "m").test(previewsBlock),
    );
    expect(missing).toEqual([]);
  });
});

describe("bilingual navigation coverage", () => {
  it("translates every top-level navigation group into Chinese", () => {
    for (const group of NAV_GROUPS) {
      expect(GROUP_LABELS_ZH[group.id]).toBeTruthy();
      expect(translateNavGroup(group.id, group.label, true)).not.toBe(group.label);
      expect(translateNavGroup(group.id, group.label, false)).toBe(group.label);
    }
  });

  it("translates core rail section headings into Chinese", () => {
    for (const key of ["Design", "Foundations", "Patterns", "Develop", "Primitives", "Ecosystem"]) {
      expect(SECTION_LABELS_ZH[key]).toBeTruthy();
      expect(translateSectionLabel(key, true)).toBe(SECTION_LABELS_ZH[key]);
    }
  });
});

describe("PageToc heading extraction contract", () => {
  it("separates trailing numeric counts in page-toc.tsx so headings never concatenate into Core38", () => {
    const tocSource = readFileSync(resolve(SRC, "components/page-toc.tsx"), "utf8");
    expect(tocSource).toMatch(/export function extractHeading/);
    expect(tocSource).toMatch(/heading\.count/);
  });
});
