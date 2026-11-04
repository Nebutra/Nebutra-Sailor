import { CATALOG_CATEGORIES } from "@nebutra/ui/catalog";
import { describe, expect, it } from "vitest";
import { ECOSYSTEM, ecosystemItem } from "@/lib/ecosystem";
import {
  ecosystemSource,
  fingerprint,
  localizeEcosystemItem,
  patternBlurb,
  patternSource,
  ZH_CATEGORY_TITLES,
  ZH_ECOSYSTEM,
  ZH_PATTERNS,
} from "@/lib/i18n/content";
import { PATTERNS } from "@/lib/pattern-data";

describe("fingerprint", () => {
  it("is stable, short, and changes with the text", () => {
    expect(fingerprint("a")).toBe(fingerprint("a"));
    expect(fingerprint("a")).not.toBe(fingerprint("b"));
    expect(fingerprint("a")).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe("the Chinese ecosystem", () => {
  it("translates every item", () => {
    expect(Object.keys(ZH_ECOSYSTEM).sort()).toEqual(ECOSYSTEM.map((item) => item.id).sort());
  });

  it("was translated from the English that is there now", () => {
    // When this fails, the English changed: update the Chinese, then its source.
    for (const item of ECOSYSTEM) {
      expect(ZH_ECOSYSTEM[item.id]?.source, item.id).toBe(fingerprint(ecosystemSource(item)));
    }
  });

  it("has a short name, tagline and action exactly where the English does", () => {
    for (const item of ECOSYSTEM) {
      const zh = ZH_ECOSYSTEM[item.id];
      expect(Boolean(zh?.shortName), `${item.id} shortName`).toBe(Boolean(item.shortName));
      expect(Boolean(zh?.tagline), `${item.id} tagline`).toBe(Boolean(item.tagline));
      expect(Boolean(zh?.action), `${item.id} action`).toBe(Boolean(item.action));
    }
  });

  it("keeps status, audience and links, and translates the prose", () => {
    const english = ecosystemItem("palette");
    const zh = localizeEcosystemItem(english, "zh-CN");
    expect(zh).toMatchObject({ status: english.status, href: "/palette", name: "Palette" });
    expect(zh.summary).not.toBe(english.summary);
    expect(zh.english).toBeUndefined();
    expect(localizeEcosystemItem(english, "en")).toBe(english);
  });

  it("falls back to the English, marked, when the English has moved on", () => {
    const changed = { ...ecosystemItem("palette"), summary: "Something new." };
    expect(localizeEcosystemItem(changed, "zh-CN")).toMatchObject({
      summary: "Something new.",
      english: true,
    });
  });
});

describe("the Chinese pattern blurbs", () => {
  it("cover every pattern and match its current intro", () => {
    expect(Object.keys(ZH_PATTERNS).sort()).toEqual(PATTERNS.map((p) => p.slug).sort());
    for (const pattern of PATTERNS) {
      expect(ZH_PATTERNS[pattern.slug]?.source, pattern.slug).toBe(
        fingerprint(patternSource(pattern)),
      );
    }
  });

  it("give the English first sentence in English and the Chinese one in Chinese", () => {
    const modality = PATTERNS.find((pattern) => pattern.slug === "modality");
    if (!modality) throw new Error("modality pattern missing");
    expect(patternBlurb(modality, "en")).toEqual({ text: patternSource(modality) });
    expect(patternBlurb(modality, "zh-CN").text).toMatch(/浮层/);
  });
});

describe("the Chinese catalog categories", () => {
  it("name every category", () => {
    for (const category of CATALOG_CATEGORIES) {
      expect(ZH_CATEGORY_TITLES[category.id], category.id).toBeTruthy();
    }
  });
});
