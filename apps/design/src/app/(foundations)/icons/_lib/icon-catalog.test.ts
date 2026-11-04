import * as AllIcons from "@nebutra/icons";
import { describe, expect, it } from "vitest";
import {
  ALIASES,
  buildCatalog,
  CATEGORIES,
  type CatalogEntry,
  categoryOf,
  KEYWORDS,
  kebab,
  searchCatalog,
  wordsFor,
} from "./icon-catalog";
import { drawingOf, iconTree } from "./icon-svg";

const NAMES = Object.keys(AllIcons).filter((name) => name !== "IconProps");
const CATALOG = buildCatalog(
  NAMES.map((name) => {
    const tree = iconTree((AllIcons as Record<string, unknown>)[name]);
    return { name, drawing: tree ? drawingOf(tree).kind : "fill" };
  }),
);
const ALL = { category: "all", drawing: "all" } as const;

const names = (entries: readonly CatalogEntry[]) => entries.map((entry) => entry.name);
const find = (query: string, filters: Parameters<typeof searchCatalog>[2] = ALL): string[] =>
  names(searchCatalog(CATALOG, query, filters).results);

describe("kebab", () => {
  it("splits PascalCase on capitals and keeps digits with their word", () => {
    expect(kebab("ArrowUpRight")).toBe("arrow-up-right");
    expect(kebab("Check")).toBe("check");
    expect(kebab("Forward10Seconds")).toBe("forward10-seconds");
    expect(kebab("LogoGithubSmall")).toBe("logo-github-small");
  });
});

describe("categoryOf", () => {
  const cases: [string, string][] = [
    ["ArrowUpRight", "arrows"],
    ["ChevronDown", "arrows"],
    ["CornerLeftUp", "arrows"],
    ["LogoVercel", "brands"],
    ["BrowserChrome", "brands"],
    ["FileText", "files"],
    ["GitBranch", "files"],
    ["Terminal", "files"],
    ["Speaker", "media"],
    ["Play", "media"],
    ["Image", "media"],
    ["ChartBarPeak", "data"],
    ["Database", "data"],
    ["Check", "status"],
    ["Warning", "status"],
    ["Bell", "status"],
    ["User", "people"],
    ["Message", "people"],
    ["Lock", "platform"],
    ["Globe", "platform"],
    ["Cloud", "platform"],
    ["TextBold", "layout"],
    ["Sidebar", "layout"],
    ["Plus", "interface"],
  ];

  it.each(cases)("%s -> %s", (name, expected) => {
    expect(categoryOf(name)).toBe(expected);
  });

  it("gives every icon in the package a known category", () => {
    const ids = new Set(CATEGORIES.map((category) => category.id));
    for (const name of NAMES) expect(ids.has(categoryOf(name)), name).toBe(true);
  });

  it("uses every category, and does not leave most of the set in the catch-all", () => {
    const counts = new Map<string, number>();
    for (const name of NAMES) counts.set(categoryOf(name), (counts.get(categoryOf(name)) ?? 0) + 1);
    for (const category of CATEGORIES) {
      expect(counts.get(category.id) ?? 0, category.id).toBeGreaterThan(3);
    }
    expect((counts.get("interface") ?? 0) / NAMES.length).toBeLessThan(0.4);
  });
});

describe("alias and keyword tables", () => {
  // A table entry that points at no icon is a search word that silently finds
  // nothing. Regenerating the set must not leave any behind.
  it.each([
    ["ALIASES", ALIASES],
    ["KEYWORDS", KEYWORDS],
  ] as const)("every %s fragment names at least one icon", (_label, table) => {
    const slugs = NAMES.map(kebab);
    for (const [word, fragments] of Object.entries(table)) {
      for (const fragment of fragments) {
        expect(
          slugs.some((slug) => slug.includes(fragment)),
          `${word} -> ${fragment}`,
        ).toBe(true);
      }
    }
  });

  it("lists the words that find an icon without being its name", () => {
    const words = wordsFor("Cross");
    expect(words.aliases).toEqual(expect.arrayContaining(["close", "dismiss", "x"]));
    expect(wordsFor("Bell").keywords).toContain("alert");
    expect(wordsFor("Check").keywords).toContain("success");
  });
});

describe("searchCatalog", () => {
  it("returns the whole set, in package order, for an empty query", () => {
    expect(find("")).toEqual(NAMES);
    expect(find("   ")).toEqual(NAMES);
  });

  it("puts the exact name first, then longer names that contain it", () => {
    const result = find("check");
    expect(result[0]).toBe("Check");
    expect(result).toContain("CheckCircle");
    expect(result.indexOf("Check")).toBeLessThan(result.indexOf("CheckCircleFill"));
  });

  it("matches case-insensitively, with or without hyphens", () => {
    expect(find("ARROWUP")[0]).toBe("ArrowUp");
    expect(find("arrow-up")).toContain("ArrowUpRight");
  });

  it("requires every word of a multi-word query", () => {
    const result = find("arrow up");
    expect(result[0]).toBe("ArrowUp");
    expect(result).not.toContain("ArrowDown");
    expect(result).not.toContain("ChevronUp");
  });

  it("finds icons by alias: what other sets call the same glyph", () => {
    expect(find("close")).toContain("Cross");
    expect(find("delete")[0]).toBe("Trash");
    expect(find("search")[0]).toBe("MagnifyingGlass");
    expect(find("cog")[0]).toBe("SettingsGear");
  });

  it("ranks a name match above an alias, and an alias above a keyword", () => {
    // FullscreenClose has "close" in its name; Cross is what other sets call close.
    const close = find("close");
    expect(close.indexOf("FullscreenClose")).toBeLessThan(close.indexOf("Cross"));
    // "notification" is a name (Notification) and a keyword of Bell.
    const notification = find("notification");
    expect(notification[0]).toBe("Notification");
    expect(notification).toContain("Bell");
    // "error" is a keyword only, so Warning is found but nothing outranks a name hit.
    expect(find("error")).toContain("Warning");
  });

  it("forgives one typo in a word of four letters or more", () => {
    expect(find("chevorn")).toContain("ChevronDown");
    expect(find("calender")[0]).toBe("Calendar");
    expect(find("serch")).toContain("MagnifyingGlass");
  });

  it("matches a loose subsequence, but only a tight one", () => {
    expect(find("arwup")[0]).toBe("ArrowUp");
    expect(find("arwup")).not.toContain("ArrowCircleUp");
  });

  it("returns nothing, not everything, when nothing matches", () => {
    expect(find("zzzzqqq")).toEqual([]);
  });

  it("intersects the query with the category and the drawing", () => {
    const brands = find("arrow", { category: "brands", drawing: "all" });
    expect(brands.every((name) => categoryOf(name) === "brands")).toBe(true);
    const stroked = searchCatalog(CATALOG, "", { category: "all", drawing: "stroke" }).results;
    expect(stroked.length).toBeGreaterThan(5);
    expect(stroked.every((entry) => entry.drawing === "stroke")).toBe(true);
  });

  it("counts each facet under the query and the other facet, not its own", () => {
    const { categories, drawings } = searchCatalog(CATALOG, "arrow", {
      category: "arrows",
      drawing: "fill",
    });
    const arrowHits = new Set(find("arrow"));
    const arrowFill = CATALOG.filter(
      (entry) => entry.drawing === "fill" && arrowHits.has(entry.name),
    );
    // Category counts ignore the category filter but respect the drawing one…
    expect(categories.all).toBe(arrowFill.length);
    expect(categories.arrows).toBe(arrowFill.filter((entry) => entry.category === "arrows").length);
    // …and drawing counts do the reverse.
    expect(drawings.all).toBe(find("arrow", { category: "arrows", drawing: "all" }).length);
    expect(drawings.fill + drawings.stroke + drawings.color).toBe(drawings.all);
  });

  it("reports totals equal to the package when nothing is filtered", () => {
    const { categories, drawings, results } = searchCatalog(CATALOG, "", ALL);
    expect(results).toHaveLength(NAMES.length);
    expect(categories.all).toBe(NAMES.length);
    expect(drawings.all).toBe(NAMES.length);
    const sum = CATEGORIES.reduce((total, category) => total + categories[category.id], 0);
    expect(sum).toBe(NAMES.length);
  });
});
