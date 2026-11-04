import * as AllIcons from "@nebutra/icons";
import { LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import { beforeAll, describe, expect, it } from "vitest";
import { GUIDANCE } from "@/lib/components/guidance";
import { COMPONENTS, GROUPS } from "@/lib/components/registry";
import { buildLlmsTxt } from "@/lib/llms";
import { PATTERNS } from "@/lib/pattern-data";
import { LANDING_ORIGIN, SITE_ORIGIN } from "@/lib/site";
import { buildCatalog } from "./catalog";
import { type Catalog, CatalogSchema } from "./schema";

let catalog: Catalog;

beforeAll(() => {
  catalog = buildCatalog();
}, 60_000);

const component = (slug: string) => {
  const found = catalog.components.find((entry) => entry.slug === slug);
  if (!found) throw new Error(`no ${slug}`);
  return found;
};

describe("buildCatalog", () => {
  it("matches its own schema, so the snapshot and the tool output schemas agree", () => {
    expect(CatalogSchema.safeParse(catalog).success).toBe(true);
  });

  it("survives a JSON round trip unchanged, which is what production reads", () => {
    expect(JSON.parse(JSON.stringify(catalog))).toEqual(catalog);
  });

  it("documents every registered component, in registry order", () => {
    expect(catalog.components.map((entry) => entry.slug)).toEqual(COMPONENTS.map((c) => c.slug));
    expect(catalog.groups.map((group) => group.id)).toEqual(GROUPS.map((group) => group.id));
  });

  it("writes the import line the component page shows", () => {
    expect(component("button").importLine).toBe(
      'import { Button, ButtonLink } from "@nebutra/ui/primitives";',
    );
    expect(component("button").install).toBe("pnpm add @nebutra/ui");
    expect(component("button").url).toBe(`${SITE_ORIGIN}/components/button`);
  });

  it("reads the props API from the types, with cva defaults folded in", () => {
    const button = component("button");
    const root = button.api.find((block) => block.name === "Button");
    const variant = root?.props.find((prop) => prop.name === "variant");
    expect(variant?.default).not.toBeNull();
    expect(variant?.type).toContain('"');
    expect(root?.inherited.length).toBeGreaterThan(0);
    expect(root?.inherited.every((group) => group.count > 0)).toBe(true);
  });

  it("lists variant axes with their values and defaults", () => {
    const variant = component("button").variants.find((axis) => axis.axis === "variant");
    expect(variant?.values.length).toBeGreaterThan(1);
    expect(variant?.values).toContain(variant?.default);
  });

  it("carries the page's guidance, examples and registry demos", () => {
    const button = component("button");
    expect(button.dos.length).toBe(GUIDANCE.button?.dos?.length ?? 0);
    expect(button.donts.length).toBe(GUIDANCE.button?.donts?.length ?? 0);
    expect(button.examples.length).toBeGreaterThan(0);
    expect(button.examples[0]?.url).toMatch(/\/components\/button#/u);
    const demo = button.registry.find((item) => item.name === "button-demo");
    expect(demo?.url).toBe(`${LANDING_ORIGIN}/r/button-demo.json`);
    expect(demo?.install).toBe(`npx shadcn@latest add ${LANDING_ORIGIN}/r/button-demo.json`);
  });

  it("ranks components by import sites, the way the Used in section does", () => {
    const ranks = catalog.components.map((entry) => entry.usedIn.rank).sort((a, b) => a - b);
    expect(ranks[0]).toBe(1);
    expect(component("badge").usedIn.of).toBe(COMPONENTS.length);
  });

  it("reports exports without a page as gaps, per group", () => {
    const covered = new Set(COMPONENTS.flatMap((entry) => entry.covers));
    expect(catalog.gaps.every((gap) => !covered.has(gap.name))).toBe(true);
  });

  it("carries every pattern, with its cast checked against the barrels", () => {
    expect(catalog.patterns.map((p) => p.slug)).toEqual(PATTERNS.map((p) => p.slug));
    const modality = catalog.patterns.find((p) => p.slug === "modality");
    const dialog = modality?.cast.find((member) => member.name === "Dialog");
    expect(dialog?.exists).toBe(true);
    expect(dialog?.url).toBe(`${SITE_ORIGIN}/components/dialog`);
  });

  it("lists the design languages of the theme registry, with tokens for both modes", () => {
    const ids = LANGUAGE_REGISTRY.languages.map((language) => language.id);
    expect(catalog.languages.entries.map((language) => language.id)).toEqual(ids);
    expect(catalog.languages.default).toBe(LANGUAGE_REGISTRY.defaultLanguage);
    for (const id of ids) {
      expect(catalog.tokens[id]?.light.length, id).toBeGreaterThan(0);
      expect(catalog.tokens[id]?.dark.length, id).toBeGreaterThan(0);
    }
  });

  it("lists every icon the package exports, with how it is drawn", () => {
    const names = Object.keys(AllIcons).filter((name) => name !== "IconProps");
    expect(catalog.icons.entries.map((icon) => icon.name)).toEqual(names);
    expect(catalog.icons.package).toBe("@nebutra/icons");
  });

  it("indexes pages, components, patterns and token names for search", () => {
    const kinds = new Set(catalog.search.map((entry) => entry.kind));
    for (const kind of ["component", "pattern", "page", "token"] as const) {
      expect(kinds.has(kind), kind).toBe(true);
    }
    expect(catalog.search.every((entry) => /^https?:\/\//u.test(entry.url))).toBe(true);
    const badge = catalog.search.find((entry) => entry.url === `${SITE_ORIGIN}/components/badge`);
    expect(badge?.kind).toBe("component");
    expect(badge?.summary).toBe(COMPONENTS[0]?.blurb);
  });

  it("embeds the site's llms.txt as the site renders it", () => {
    expect(catalog.llms).toBe(buildLlmsTxt());
    expect(catalog.site.mcpUrl).toBe(`${SITE_ORIGIN}/mcp`);
  });
});
