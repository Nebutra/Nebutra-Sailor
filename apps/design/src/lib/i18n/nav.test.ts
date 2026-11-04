import { describe, expect, it } from "vitest";
import { shellMessages } from "@/lib/i18n/messages";
import {
  localizeEntries,
  localizeSections,
  ZH_NAV_LABELS,
  ZH_SECTION_LABELS,
} from "@/lib/i18n/nav";
import { commandEntries, navSections } from "@/lib/nav";
import { PATTERNS } from "@/lib/pattern-data";
import { TEMPLATES } from "@/lib/templates";

const sections = navSections();
const zh = localizeSections(sections, "zh-CN");

describe("the Chinese navigation labels", () => {
  it("translate every label outside the component index", () => {
    // Component names are code (Button, Dialog) and stay as they are.
    for (const section of sections.filter((entry) => entry.level !== 2)) {
      for (const item of section.items) {
        expect(ZH_NAV_LABELS[item.label], `${section.id} / ${item.label}`).toBeTruthy();
      }
    }
  });

  it("translate every section, and the palette's own sections", () => {
    for (const section of sections) {
      expect(ZH_SECTION_LABELS[section.id], section.id).toBeTruthy();
    }
    for (const entry of commandEntries()) {
      if (entry.sectionId) expect(ZH_SECTION_LABELS[entry.sectionId], entry.sectionId).toBeTruthy();
    }
  });

  it("cover every pattern title", () => {
    for (const pattern of PATTERNS) expect(ZH_NAV_LABELS[pattern.title], pattern.slug).toBeTruthy();
  });
});

describe("localizeSections", () => {
  it("leaves English untouched", () => {
    expect(localizeSections(sections, "en")).toBe(sections);
  });

  it("points a translated page at its Chinese URL and leaves the rest on English ones", () => {
    const items = zh.flatMap((section) => section.items);
    expect(items.find((item) => item.href === "/zh/design")?.label).toBe("设计原则");
    expect(items.find((item) => item.href === "/zh/develop")?.label).toBe("快速上手");
    expect(items.some((item) => item.href === "/design")).toBe(false);
    expect(items.find((item) => item.href === "/tokens/color")?.label).toBe("色彩");
  });

  it("marks English pages once per section when the whole section is English", () => {
    const foundations = zh.find((section) => section.id === "foundations");
    expect(foundations?.label).toBe("设计基础");
    expect(foundations?.english).toBe(true);
    expect(foundations?.items.some((item) => item.english)).toBe(false);

    const primitives = zh.find((section) => section.id === "primitives");
    expect(primitives?.english).toBe(true);
  });

  it("marks each English page in a section that mixes the two", () => {
    const develop = zh.find((section) => section.id === "develop" && section.group === "develop");
    expect(develop?.english).toBeUndefined();
    const byHref = new Map(develop?.items.map((item) => [item.href, item]));
    expect(byHref.get("/zh/develop")?.english).toBeUndefined();
    expect(byHref.get("/components")?.english).toBe(true);
  });

  it("never marks a file or another site as an English page", () => {
    for (const item of zh.flatMap((section) => section.items)) {
      if (item.kind) expect(item.english, item.href).toBeUndefined();
    }
  });
});

describe("localizeEntries", () => {
  const entries = commandEntries();
  const m = shellMessages("zh-CN");
  const local = localizeEntries(entries, "zh-CN", m);

  it("leaves English untouched", () => {
    expect(localizeEntries(entries, "en", shellMessages("en"))).toBe(entries);
  });

  it("relabels rows and groups, and keeps the English words searchable", () => {
    const color = local.find((entry) => entry.href === "/tokens/color");
    expect(color).toMatchObject({ label: "色彩", group: "设计 · 设计基础", english: true });
    expect(color?.keywords).toMatch(/^Color/);

    const develop = local.find((entry) => entry.href === "/zh/develop");
    expect(develop).toMatchObject({ label: "快速上手", group: "开发" });
    expect(develop?.english).toBeUndefined();
  });

  it("names a template in Chinese and keeps its title", () => {
    const first = TEMPLATES[0];
    const row = local.find((entry) => entry.href === `/templates/${first?.slug}`);
    expect(row?.label).toBe(`${first?.title} 模板`);
    expect(row?.group).toBe("生态 · Pro 模板");
    expect(row?.keywords).toContain(`${first?.title} template`);
  });

  it("does not mark files or other sites as English pages", () => {
    for (const entry of local.filter((row) => row.external)) {
      expect(entry.english, entry.href).toBeUndefined();
    }
  });
});
