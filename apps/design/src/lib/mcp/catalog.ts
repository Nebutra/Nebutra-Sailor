import * as AllIcons from "@nebutra/icons";
import { LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import { CATALOG } from "@nebutra/ui/catalog";
import { CATEGORIES, DRAWINGS } from "@/app/(foundations)/icons/_lib/icon-catalog";
import { drawingOf, iconTree } from "@/app/(foundations)/icons/_lib/icon-svg";
import { type ApiBlock, type ApiProp, apiForEntry } from "@/lib/components/api-docs";
import { mergeCva } from "@/lib/components/api-merge";
import { deriveVariants, importLineFor } from "@/lib/components/derive";
import { LIVE_DOCS } from "@/lib/components/docs";
import { GUIDANCE, type Rule } from "@/lib/components/guidance";
import {
  COMPONENTS,
  CONSUMER_COUNT_MEASURED,
  type ComponentEntry,
  coveredNames,
  GROUPS,
} from "@/lib/components/registry";
import { componentExports } from "@/lib/components/ui-source";
import { buildLlmsTxt } from "@/lib/llms";
import { commandEntries } from "@/lib/nav";
import { PATTERNS } from "@/lib/pattern-data";
import { verifyCast } from "@/lib/patterns";
import { LANDING_ORIGIN, REGISTRY_URL, SITE_NAME, SITE_ORIGIN, STUDIO_URL } from "@/lib/site";
import { workspacePackage } from "@/lib/site-stats";
import { demoExamples } from "./examples";
import { MCP_URL } from "./meta";
import { findRepoFile } from "./repo";
import type {
  ApiBlockDoc,
  Catalog,
  ComponentDoc,
  LanguageDoc,
  PatternDoc,
  PropDoc,
  SearchEntry,
} from "./schema";
import { languageTokens } from "./tokens";

/**
 * Everything the MCP server knows, assembled from the modules the site renders.
 *
 * Nothing is restated: a component's API is what its page's API table reads,
 * its guidance is the page's guidance, the search index is the command
 * palette's, the tokens are the stylesheets the language switcher applies. A
 * page that changes changes what an agent is told on the next build.
 *
 * Building it reads the repo (the ui source, the TypeScript types, the demo
 * modules, the skins), so it runs at build time and under `next dev`. The
 * production server reads the JSON snapshot `scripts/mcp-catalog.mjs` writes
 * from this function in `prebuild` (see `load.ts`).
 */

const ICONS_PACKAGE = "@nebutra/icons";
const TOKEN_EXPORT_PAGE = "apps/design/src/app/(tokens)/tokens/export/page.tsx";

const absolute = (href: string) => (href.startsWith("/") ? `${SITE_ORIGIN}${href}` : href);

// ── components ──────────────────────────────────────────────────────────────

function propDoc(prop: ApiProp): PropDoc {
  return {
    name: prop.name,
    type: prop.type,
    typeFull: prop.typeFull ?? null,
    required: prop.required,
    description: prop.description,
    default: prop.defaultValue,
    deprecated: prop.deprecated,
  };
}

function partsOf(block: ApiBlock): ApiBlock[] {
  return block.parts.flatMap((part) => [part, ...partsOf(part)]);
}

function blockFields(block: ApiBlock) {
  return {
    name: block.name,
    kind: block.kind,
    description: block.description,
    props: block.props.map(propDoc),
    // Tens of thousands of DOM and Radix props in total: named by source and
    // counted, the way the page folds them, rather than listed.
    inherited: block.inherited.map((group) => ({
      source: group.source,
      count: group.props.length,
    })),
    signatures: [...block.signatures],
    members: block.members.map(propDoc),
  };
}

function apiDoc(block: ApiBlock): ApiBlockDoc {
  return { ...blockFields(block), parts: partsOf(block).map(blockFields) };
}

function rule(entry: Rule) {
  return { title: entry.title, body: entry.body, code: entry.code ?? null };
}

function componentDoc(
  entry: ComponentEntry,
  ranked: readonly ComponentEntry[],
  uiPackage: string,
): ComponentDoc {
  const group = GROUPS.find((g) => g.id === entry.group);
  const importPath = group?.importPath ?? uiPackage;
  const { cva, axes } = deriveVariants(entry);
  const { blocks, unresolved } = apiForEntry(entry, COMPONENTS);
  const guidance = GUIDANCE[entry.slug];
  const url = `${SITE_ORIGIN}/components/${entry.slug}`;

  const variants = [
    ...Object.values(cva).flatMap((spec) =>
      Object.entries(spec.variants).map(([axis, values]) => ({
        axis,
        values: [...values],
        default: spec.defaults[axis] ?? null,
      })),
    ),
    ...Object.entries(axes).map(([axis, values]) => ({ axis, values: [...values], default: null })),
  ];

  const registry = CATALOG.filter((item) => item.files.includes(entry.entry)).flatMap((item) =>
    item.demos.map((demo) => {
      const itemUrl = `${LANDING_ORIGIN}/r/${demo}.json`;
      return { name: demo, url: itemUrl, install: `npx shadcn@latest add ${itemUrl}` };
    }),
  );

  return {
    slug: entry.slug,
    name: entry.name,
    group: entry.group,
    groupLabel: group?.label ?? entry.group,
    importPath,
    url,
    blurb: entry.blurb,
    install: `pnpm add ${uiPackage}`,
    importLine: importLineFor(entry, importPath),
    covers: [...entry.covers],
    variants,
    api: blocks.map((block) => apiDoc(mergeCva(block, cva))),
    unresolved,
    examples: demoExamples(entry.slug).map((example) => ({
      ...example,
      url: `${url}#${example.id}`,
    })),
    playground: LIVE_DOCS.has(entry.slug),
    keyboard: (guidance?.keyboard ?? []).map((row) => ({ keys: [...row.keys], does: row.does })),
    accessibility: (guidance?.a11y ?? []).map((item) => ({ title: item.title, body: item.body })),
    dos: (guidance?.dos ?? []).map(rule),
    donts: (guidance?.donts ?? []).map(rule),
    usedIn: {
      importSites: entry.consumers,
      rank: ranked.findIndex((c) => c.slug === entry.slug) + 1,
      of: ranked.length,
      measured: entry.consumersMeasured ?? CONSUMER_COUNT_MEASURED,
      method: `Named imports from ${uiPackage} across the apps, counted by name; accurate to about ±2.`,
    },
    registry,
    sourceFile: `packages/design/ui/src/${entry.entry}`,
  };
}

// ── patterns ────────────────────────────────────────────────────────────────

function patternDocs(): PatternDoc[] {
  const pageFor = new Map<string, string>();
  for (const entry of COMPONENTS) {
    for (const name of entry.covers) {
      if (!pageFor.has(name)) pageFor.set(name, `${SITE_ORIGIN}/components/${entry.slug}`);
    }
  }
  return PATTERNS.map((pattern) => ({
    slug: pattern.slug,
    title: pattern.title,
    url: `${SITE_ORIGIN}/patterns/${pattern.slug}`,
    intro: pattern.intro,
    columns: [...pattern.columns],
    rows: pattern.rows.map((row) => ({ subject: row.subject, use: row.use, not: row.not ?? null })),
    note: pattern.note ?? null,
    cast: verifyCast(pattern.cast).map((member) => ({
      ...member,
      url: pageFor.get(member.name) ?? null,
    })),
  }));
}

// ── languages and tokens ────────────────────────────────────────────────────

function languageDocs(): LanguageDoc[] {
  return LANGUAGE_REGISTRY.languages.map((language) => ({
    id: language.id,
    name: language.name,
    shortName: language.shortName,
    tagline: language.tagline,
    description: language.description,
    darkDefault: language.darkDefault,
    proves: [...language.proves],
    scaffold: `npx create-sailor@latest my-app --preset ${language.id}`,
    apply: language.install.command,
    cssImport: language.install.cssImport,
  }));
}

function tokenDocs(): Catalog["tokens"] {
  const out: Catalog["tokens"] = {};
  for (const language of LANGUAGE_REGISTRY.languages) {
    out[language.id] = {
      light: languageTokens(language.id, "light") ?? [],
      dark: languageTokens(language.id, "dark") ?? [],
    };
  }
  return out;
}

// ── icons ───────────────────────────────────────────────────────────────────

function iconEntries(): Catalog["icons"]["entries"] {
  const exported = AllIcons as Record<string, unknown>;
  return Object.keys(exported)
    .filter((name) => name !== "IconProps")
    .map((name) => {
      const tree = iconTree(exported[name]);
      // The gallery treats a glyph it cannot read as filled; so does this.
      return { name, drawing: tree ? drawingOf(tree).kind : "fill" };
    });
}

// ── search ──────────────────────────────────────────────────────────────────

function kindOf(href: string, external: boolean): SearchEntry["kind"] {
  if (href.startsWith("/components/")) return "component";
  if (href.startsWith("/patterns/")) return "pattern";
  return external && !href.startsWith("/") ? "external" : "page";
}

function searchEntries(tokens: Catalog["tokens"], defaultLanguage: string): SearchEntry[] {
  const blurbs = new Map(COMPONENTS.map((entry) => [`/components/${entry.slug}`, entry.blurb]));
  const intros = new Map(PATTERNS.map((pattern) => [`/patterns/${pattern.slug}`, pattern.intro]));

  // The palette's index, without the showcase demos: they all point at one page.
  const pages = commandEntries()
    .filter((entry) => !entry.demo)
    .map((entry): SearchEntry => {
      const summary = blurbs.get(entry.href) ?? intros.get(entry.href) ?? null;
      const keywords = [entry.keywords, summary].filter(Boolean).join(" ");
      return {
        label: entry.label,
        url: absolute(entry.href),
        kind: kindOf(entry.href, entry.external === true),
        group: entry.group,
        summary,
        keywords: keywords || null,
      };
    });

  const tokenEntries = (tokens[defaultLanguage]?.light ?? []).flatMap((section) =>
    section.variables.map(
      (variable): SearchEntry => ({
        label: variable.name,
        url: `${SITE_ORIGIN}/tokens`,
        kind: "token",
        group: `Tokens · ${section.section}`,
        summary: `${variable.value} in ${defaultLanguage}, light mode. get_tokens has every language and mode.`,
        keywords: section.section,
      }),
    ),
  );

  return [...pages, ...tokenEntries];
}

// ── the catalog ─────────────────────────────────────────────────────────────

export function buildCatalog(): Catalog {
  const uiPackage = workspacePackage("packages/design/ui").name;
  const ranked = [...COMPONENTS].sort((a, b) => b.consumers - a.consumers);
  const covered = coveredNames();
  const tokens = tokenDocs();
  const defaultLanguage = LANGUAGE_REGISTRY.defaultLanguage;

  return {
    schema: 1,
    site: {
      name: SITE_NAME,
      origin: SITE_ORIGIN,
      version: workspacePackage("apps/design").version,
      mcpUrl: MCP_URL,
      llmsUrl: `${SITE_ORIGIN}/llms.txt`,
      registryUrl: REGISTRY_URL,
      studioUrl: STUDIO_URL,
      tokenExportUrl: findRepoFile(TOKEN_EXPORT_PAGE) ? `${SITE_ORIGIN}/tokens/export` : null,
      uiPackage,
    },
    groups: GROUPS.map((group) => ({
      id: group.id,
      label: group.label,
      importPath: group.importPath,
      note: group.note,
    })),
    components: COMPONENTS.map((entry) => componentDoc(entry, ranked, uiPackage)),
    gaps: GROUPS.flatMap((group) =>
      componentExports(group.barrel)
        .filter((item) => !covered.has(item.name))
        .map((item) => ({ name: item.name, group: group.id, importPath: group.importPath })),
    ),
    patterns: patternDocs(),
    languages: { default: defaultLanguage, entries: languageDocs() },
    tokens,
    icons: {
      package: ICONS_PACKAGE,
      categories: CATEGORIES.map((category) => ({ id: category.id, label: category.label })),
      drawings: DRAWINGS.map((drawing) => ({ id: drawing.id, label: drawing.label })),
      entries: iconEntries(),
    },
    search: searchEntries(tokens, defaultLanguage),
    llms: buildLlmsTxt(),
  };
}
