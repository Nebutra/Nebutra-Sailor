import { describe, expect, it } from "vitest";
import { commandEntries, navSections } from "@/lib/nav";
import { groupForPath } from "@/lib/nav-groups";
import { TEMPLATES } from "@/lib/templates";

const sections = navSections();

/** The hrefs a rail section lists, found by the section's label within a group. */
function hrefsIn(group: string, label: string): string[] {
  const section = sections.find((entry) => entry.group === group && entry.label === label);
  expect(section, `${group} / ${label}`).toBeDefined();
  return section?.items.map((item) => item.href) ?? [];
}

describe("navSections", () => {
  it("lists the new routes where a reader would look for them", () => {
    expect(hrefsIn("design", "Foundations")).toContain("/tokens/export");
    expect(hrefsIn("develop", "Develop")).toEqual(
      expect.arrayContaining(["/templates", "/develop/mcp", "/changelog"]),
    );
    expect(hrefsIn("ecosystem", "Ecosystem")).toContain("/templates");
    expect(hrefsIn("resources", "For machines and agents")).toContain("/develop/mcp");
    expect(hrefsIn("resources", "Downloads")).toContain("/tokens/export");
  });

  it("lists the Figma plugin, then ConfigProvider, after the MCP server, so their breadcrumbs name them", () => {
    const develop = hrefsIn("develop", "Develop");
    const mcp = develop.indexOf("/develop/mcp");
    expect(develop.indexOf("/develop/figma")).toBe(mcp + 1);
    expect(develop.indexOf("/develop/config-provider")).toBe(mcp + 2);
    const item = sections
      .find((entry) => entry.group === "develop" && entry.label === "Develop")
      ?.items.find((entry) => entry.href === "/develop/figma");
    expect(item?.label).toBe("Figma plugin");
    expect(item?.keywords).toMatch(/variables/);
  });

  it("puts the Figma plugin in the site map, after the MCP server", () => {
    const map = hrefsIn("map", "Develop");
    expect(map.indexOf("/develop/figma")).toBe(map.indexOf("/develop/mcp") + 1);
  });

  it("gives every app route in the rail a group, so it has a rail of its own", () => {
    for (const section of sections) {
      for (const item of section.items) {
        if (item.kind) continue;
        expect(groupForPath(item.href), item.href).not.toBeNull();
      }
    }
  });

  it("puts every group's routes in the site map shown on the home page", () => {
    const map = new Set(
      sections
        .filter((section) => section.group === "map")
        .flatMap((s) => s.items.map((i) => i.href)),
    );
    for (const href of ["/tokens/export", "/templates", "/develop/mcp", "/changelog"]) {
      expect(map.has(href), href).toBe(true);
    }
  });
});

describe("commandEntries", () => {
  const entries = commandEntries().filter((entry) => !entry.demo);

  it("lists each page once", () => {
    const hrefs = entries.map((entry) => entry.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("files a page listed in two rails under the group that owns its URL", () => {
    const groupOf = (href: string) => entries.find((entry) => entry.href === href)?.group ?? "";
    expect(groupOf("/templates")).toMatch(/^Ecosystem/);
    expect(groupOf("/develop/mcp")).toMatch(/^Develop/);
    expect(groupOf("/tokens/export")).toMatch(/^Design/);
    expect(groupOf("/changelog")).toMatch(/^Develop/);
  });

  it("finds the new pages by the words people search with", () => {
    const find = (href: string) => entries.find((entry) => entry.href === href);
    expect(find("/develop/mcp")?.keywords).toMatch(/agent/);
    expect(find("/tokens/export")?.keywords).toMatch(/download/);
    expect(find("/changelog")?.keywords).toMatch(/release/);
    expect(find("/templates")?.keywords).toMatch(/starter|page/);
  });

  it("makes every Pro template searchable, by its title, category and the components it uses", () => {
    for (const template of TEMPLATES) {
      const entry = entries.find((candidate) => candidate.href === `/templates/${template.slug}`);
      expect(entry, template.slug).toBeDefined();
      expect(entry?.label).toBe(`${template.title} template`);
      expect(entry?.group).toBe("Ecosystem · Pro templates");
      expect(entry?.keywords).toContain(template.category);
      for (const use of template.uses) expect(entry?.keywords, use.name).toContain(use.name);
    }
  });

  it("lists the templates after the pages and before the showcase demos", () => {
    const all = commandEntries();
    const firstTemplate = all.findIndex((entry) => entry.href.startsWith("/templates/"));
    const lastPage = all.reduce(
      (last, entry, index) => (!entry.demo && !entry.href.startsWith("/templates/") ? index : last),
      -1,
    );
    const firstDemo = all.findIndex((entry) => entry.demo);
    expect(firstTemplate).toBeGreaterThan(lastPage);
    expect(firstDemo).toBeGreaterThan(firstTemplate);
  });

  it("names each entry's group and section by id, so a translated palette can relabel it", () => {
    for (const entry of commandEntries()) {
      const [group, section] = entry.group.split(" · ");
      expect(entry.groupId, entry.href).toBeDefined();
      expect(group?.toLowerCase(), entry.href).toBe(entry.groupId);
      expect(Boolean(entry.sectionId), entry.group).toBe(Boolean(section));
    }
    const template = commandEntries().find((entry) => entry.href.startsWith("/templates/"));
    expect(template).toMatchObject({ groupId: "ecosystem", sectionId: "templates" });
    expect(template?.template).toBe(TEMPLATES[0]?.title);
  });
});
