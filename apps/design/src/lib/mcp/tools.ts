import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { exportFileName, TOKEN_EXPORT_FORMATS } from "@nebutra/design-sync/serialize/formats";
import { LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import { z } from "zod";
import {
  buildCatalog as buildIconCatalog,
  CATEGORIES,
  type CatalogEntry as IconCatalogEntry,
  searchCatalog,
  wordsFor,
} from "@/app/(foundations)/icons/_lib/icon-catalog";
import { rank } from "@/lib/command-rank";
import { importLine } from "@/lib/components/code-gen";
import { GROUPS } from "@/lib/components/registry";
import { PATTERNS } from "@/lib/pattern-data";
import {
  type Catalog,
  type ComponentDoc,
  ComponentSchema,
  GapSchema,
  LanguageSchema,
  PatternSchema,
  type SearchEntry,
  SearchEntrySchema,
  TokenSectionSchema,
} from "./schema";

/**
 * The tools the /mcp server offers, as data.
 *
 * One list does two jobs: `server.ts` registers it, and the /develop/mcp page
 * renders its names, descriptions and parameters, so the documentation cannot
 * describe a tool that is not served. Every tool reads the catalog and nothing
 * else — no network, no filesystem, no state — which is what the read-only and
 * idempotent annotations claim. Inputs are bounded so a call cannot ask for
 * more than a page's worth of work.
 */

export const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

type Outcome<T> = { ok: true; value: T } | { ok: false; message: string };

export interface ToolSpec<I extends z.ZodObject, O extends z.ZodObject> {
  name: string;
  title: string;
  description: string;
  input: I;
  output: O;
  /** A call worth making first; the docs page's explorer starts from it, and a test calls it. */
  example: z.input<I>;
  /** Where the answer comes from, for the docs page; a claim, so keep it to what `catalog.ts` reads. */
  reads: string;
  run: (catalog: Catalog, args: z.output<I>) => Outcome<z.output<O>>;
}

export interface DesignTool {
  name: string;
  title: string;
  description: string;
  input: z.ZodObject;
  output: z.ZodObject;
  example: Record<string, unknown>;
  reads: string;
  register: (server: McpServer, catalog: Catalog) => void;
}

function result(outcome: Outcome<Record<string, unknown>>): CallToolResult {
  if (!outcome.ok) return { isError: true, content: [{ type: "text", text: outcome.message }] };
  return {
    // Clients that predate structured content read the text block.
    content: [{ type: "text", text: JSON.stringify(outcome.value) }],
    structuredContent: outcome.value,
  };
}

function defineTool<I extends z.ZodObject, O extends z.ZodObject>(
  spec: ToolSpec<I, O>,
): DesignTool {
  return {
    name: spec.name,
    title: spec.title,
    description: spec.description,
    input: spec.input,
    output: spec.output,
    example: spec.example as Record<string, unknown>,
    reads: spec.reads,
    register(server, catalog) {
      server.registerTool(
        spec.name,
        {
          title: spec.title,
          description: spec.description,
          inputSchema: spec.input,
          outputSchema: spec.output,
          annotations: { title: spec.title, ...READ_ONLY },
        },
        // The SDK parses the arguments with `spec.input` before this runs.
        ((args: z.output<I>) => result(spec.run(catalog, args))) as never,
      );
    },
  };
}

const ok = <T>(value: T): Outcome<T> => ({ ok: true, value });
const fail = (message: string): Outcome<never> => ({ ok: false, message });

const enumOf = <T extends string>(values: readonly T[]) => z.enum(values as [T, ...T[]]);

// ── ranking, shared by search_docs and the near-miss suggestions ────────────

/** Below this, `rank` is a loose subsequence of keywords: noise once keywords are a paragraph. */
const MIN_SCORE = 1;

function scoreText(label: string, keywords: string | null, query: string): number {
  const entry = { href: "", label, group: "", ...(keywords ? { keywords } : {}) };
  const words = query.split(/\s+/u).filter(Boolean);
  const whole = rank(entry, query);
  const joined = words.length > 1 ? rank(entry, words.join("")) : -1;
  let each = -1;
  if (words.length > 1) {
    const scores = words.map((word) => rank(entry, word));
    // Every word has to land; a loose hit on one word does not carry the rest.
    if (scores.every((score) => score >= MIN_SCORE)) {
      each = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    }
  }
  return Math.max(whole, joined, each);
}

function closestComponents(catalog: Catalog, query: string, count: number): ComponentDoc[] {
  const byName = catalog.components
    .map((component) => ({
      component,
      score: Math.max(
        scoreText(component.name, component.covers.join(" "), query),
        scoreText(component.slug, null, query),
      ),
    }))
    .filter((entry) => entry.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((entry) => entry.component);
  if (byName.length) return byName;

  // No name is close, so try what it means: the search index carries the
  // palette's keywords ("modal" for Dialog) and each page's blurb.
  const byUrl = new Map(catalog.components.map((component) => [component.url, component]));
  return catalog.search
    .filter((entry) => entry.kind === "component" && byUrl.has(entry.url))
    .map((entry) => ({ entry, score: scoreText(entry.label, entry.keywords, query) }))
    .filter((item) => item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .flatMap((item) => byUrl.get(item.entry.url) ?? []);
}

// ── list_components ─────────────────────────────────────────────────────────

const GROUP_IDS = GROUPS.map((group) => group.id);

const ComponentSummarySchema = z.object({
  slug: z.string(),
  name: z.string(),
  group: z.string(),
  importPath: z.string(),
  blurb: z.string(),
  url: z.string(),
  importSites: z.number().int(),
});

const listComponents = defineTool({
  name: "list_components",
  title: "List components",
  description:
    "The documented components, each with its import path, one-line purpose and page. status=gap lists the exports that have no page yet; status=all lists both. Filter by group to see one entry point.",
  input: z.object({
    group: enumOf(GROUP_IDS)
      .optional()
      .describe("One entry point: primitives, components, patterns or layout."),
    status: z
      .enum(["documented", "gap", "all"])
      .default("documented")
      .describe("documented: has a page. gap: exported but not documented."),
  }),
  output: z.object({
    components: z.array(ComponentSummarySchema),
    gaps: z.array(GapSchema),
    groups: z.array(z.object({ id: z.string(), importPath: z.string(), note: z.string() })),
  }),
  example: { group: "primitives" },
  reads: "The component registry, and the exports of each entry point that have no page.",
  run(catalog, { group, status }) {
    const inGroup = <T extends { group: string }>(item: T) => !group || item.group === group;
    return ok({
      components:
        status === "gap"
          ? []
          : catalog.components.filter(inGroup).map((c) => ({
              slug: c.slug,
              name: c.name,
              group: c.group,
              importPath: c.importPath,
              blurb: c.blurb,
              url: c.url,
              importSites: c.usedIn.importSites,
            })),
      gaps: status === "documented" ? [] : catalog.gaps.filter(inGroup),
      groups: catalog.groups
        .filter((g) => !group || g.id === group)
        .map((g) => ({ id: g.id, importPath: g.importPath, note: g.note })),
    });
  },
});

// ── get_component ───────────────────────────────────────────────────────────

export function findComponent(catalog: Catalog, name: string): ComponentDoc | null {
  const needle = name.trim().toLowerCase();
  const by = (test: (component: ComponentDoc) => boolean) => catalog.components.find(test) ?? null;
  return (
    by((c) => c.slug === needle) ??
    by((c) => c.name.toLowerCase() === needle) ??
    by((c) => c.covers.some((covered) => covered.toLowerCase() === needle)) ??
    by((c) => c.api.some((block) => block.parts.some((part) => part.name.toLowerCase() === needle)))
  );
}

const getComponent = defineTool({
  name: "get_component",
  title: "Get a component",
  description:
    "Everything a component page says: the import line, props with types, defaults and descriptions (read from the TypeScript source), variants, example code, do and don't, keyboard and accessibility notes, where it is used, and the registry command for its demos. Look up by page slug (date-picker) or by any export the page covers (DatePicker, ButtonLink).",
  input: z.object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .describe("A page slug or an export name, case-insensitive."),
  }),
  output: ComponentSchema,
  example: { name: "dialog" },
  reads:
    "The component page: the registry, the props read from the package's TypeScript source, the variants, the example states, the guidance and the import sites.",
  run(catalog, { name }) {
    const found = findComponent(catalog, name);
    if (found) return ok(found);

    const needle = name.toLowerCase();
    const gap = catalog.gaps.find((g) => g.name.toLowerCase() === needle);
    if (gap) {
      return fail(
        `${gap.name} is exported from ${gap.importPath} but has no page yet, so there is no documented API or guidance for it. Read its source in the package, or pick a documented component (list_components).`,
      );
    }
    const near = closestComponents(catalog, name, 5);
    const hint = near.length
      ? ` Closest: ${near.map((c) => `${c.name} (${c.slug})`).join(", ")}.`
      : " Use list_components or search_docs to find one.";
    return fail(`No component page matches "${name}".${hint}`);
  },
});

// ── search_docs ─────────────────────────────────────────────────────────────

const SEARCH_KINDS = SearchEntrySchema.shape.kind.options;

const searchDocs = defineTool({
  name: "search_docs",
  title: "Search the docs",
  description:
    "Search component pages, patterns, foundation and guide pages, and token names, ranked the way the site's command palette ranks them. Returns page URLs; follow up with get_component, get_pattern or get_tokens.",
  input: z.object({
    query: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .describe("What to look for, e.g. 'modal' or 'radius'."),
    kind: z.enum(SEARCH_KINDS).optional().describe("Only one kind of result."),
    limit: z.number().int().min(1).max(25).default(10).describe("How many results to return."),
  }),
  output: z.object({
    query: z.string(),
    total: z.number().int(),
    results: z.array(SearchEntrySchema.extend({ score: z.number() })),
  }),
  example: { query: "modal" },
  reads: "The command palette's index and ranking, with every token name added.",
  run(catalog, { query, kind, limit }) {
    const scored = catalog.search
      .filter((entry: SearchEntry) => !kind || entry.kind === kind)
      .map((entry, index) => ({
        entry,
        index,
        score: scoreText(entry.label, entry.keywords, query),
      }))
      .filter((item) => item.score >= MIN_SCORE)
      .sort((a, b) => b.score - a.score || a.index - b.index);
    return ok({
      query,
      total: scored.length,
      results: scored
        .slice(0, limit)
        .map((item) => ({ ...item.entry, score: Math.round(item.score * 100) / 100 })),
    });
  },
});

// ── get_tokens ──────────────────────────────────────────────────────────────

const LANGUAGE_IDS = LANGUAGE_REGISTRY.languages.map((language) => language.id);

const getTokens = defineTool({
  name: "get_tokens",
  title: "Get design tokens",
  description: `The CSS variables a design language sets, with their values, grouped as the stylesheet groups them. Mode defaults to the language's own default. Filter narrows to variables whose name or section contains the text. Also links the language's token files (${TOKEN_EXPORT_FORMATS.map((format) => format.label).join(", ")}) where the site serves them.`,
  input: z.object({
    language: enumOf(LANGUAGE_IDS)
      .default(LANGUAGE_REGISTRY.defaultLanguage)
      .describe("A design language id; list_design_languages lists them."),
    mode: z
      .enum(["light", "dark"])
      .optional()
      .describe("Light or dark values. Defaults to the language's own mode."),
    filter: z.string().trim().max(60).optional().describe("e.g. 'primary' or 'radius'."),
  }),
  output: z.object({
    language: z.string(),
    name: z.string(),
    mode: z.enum(["light", "dark"]),
    count: z.number().int(),
    sections: z.array(TokenSectionSchema),
    usage: z.string(),
    exportUrl: z.string().nullable(),
    exports: z
      .object({
        index: z.string(),
        files: z.array(
          z.object({
            format: z.string(),
            label: z.string(),
            mode: z.enum(["light", "dark", "both"]),
            url: z.string(),
          }),
        ),
      })
      .nullable(),
  }),
  example: { language: "linear", mode: "light", filter: "radius" },
  reads:
    "The variables each design language sets in light and dark, read from the theme stylesheet, and from the token package for the default language.",
  run(catalog, { language, mode, filter }) {
    const entry = catalog.languages.entries.find((l) => l.id === language);
    const tokens = catalog.tokens[language];
    if (!entry || !tokens) return fail(`No tokens for "${language}".`);
    const resolvedMode = mode ?? (entry.darkDefault ? "dark" : "light");
    const needle = filter?.toLowerCase() ?? "";
    const sections = tokens[resolvedMode]
      .map((section) => ({
        section: section.section,
        variables: section.section.toLowerCase().includes(needle)
          ? section.variables
          : section.variables.filter((v) => v.name.toLowerCase().includes(needle)),
      }))
      .filter((section) => section.variables.length > 0);
    const applied =
      language === catalog.languages.default
        ? `${entry.name} is the default and needs no attribute.`
        : `${entry.name} applies with data-brand="${language}" on <html>${entry.cssImport ? `, once ${entry.cssImport} is loaded` : ""}.`;
    return ok({
      language,
      name: entry.name,
      mode: resolvedMode,
      count: sections.reduce((sum, s) => sum + s.variables.length, 0),
      sections,
      usage: `Use the variables, not the values. format "hsl-channels" is a bare H S L triple, valid only wrapped in hsl(), as in hsl(var(--primary)); format "css" is a complete value, used inside var() directly. ${applied} Dark mode is the "dark" class on <html>.`,
      exportUrl: catalog.site.tokenExportUrl,
      exports: exportsFor(catalog.site.tokenExportUrl, language, resolvedMode),
    });
  },
});

/**
 * The export route's files for one language: this mode and both modes, in
 * every format. Named by the format registry the route itself parses, so a
 * URL here is a file the route serves. Null when the build has no route.
 */
function exportsFor(base: string | null, language: string, mode: "light" | "dark") {
  if (!base) return null;
  return {
    index: `${base}/index.json`,
    files: ([mode, "both"] as const).flatMap((choice) =>
      TOKEN_EXPORT_FORMATS.map((format) => ({
        format: format.id,
        label: format.label,
        mode: choice,
        url: `${base}/${exportFileName(language, format.id, choice)}`,
      })),
    ),
  };
}

// ── list_design_languages ───────────────────────────────────────────────────

const listDesignLanguages = defineTool({
  name: "list_design_languages",
  title: "List design languages",
  description:
    "The design languages the switcher offers: what each is, whether it defaults to dark, the command that scaffolds an app in it, and the command that applies it to an existing app.",
  input: z.object({}),
  output: z.object({ default: z.string(), languages: z.array(LanguageSchema) }),
  example: {},
  reads: "The design-language registry that drives the switcher.",
  run(catalog) {
    return ok({ default: catalog.languages.default, languages: catalog.languages.entries });
  },
});

// ── get_pattern ─────────────────────────────────────────────────────────────

const PATTERN_SLUGS = PATTERNS.map((pattern) => pattern.slug);

const getPattern = defineTool({
  name: "get_pattern",
  title: "Get a pattern",
  description: `A composition decision: which component to reach for, when, and when not, with the components it names checked against the library. Patterns: ${PATTERN_SLUGS.join(", ")}.`,
  input: z.object({ slug: enumOf(PATTERN_SLUGS).describe("The pattern's page slug.") }),
  output: PatternSchema,
  example: { slug: "modality" },
  reads: "The pattern pages, with every component they name checked against the library.",
  run(catalog, { slug }) {
    const pattern = catalog.patterns.find((p) => p.slug === slug);
    return pattern ? ok(pattern) : fail(`No pattern "${slug}".`);
  },
});

// ── search_icons ────────────────────────────────────────────────────────────

const iconCatalogs = new WeakMap<Catalog, IconCatalogEntry[]>();

function iconsOf(catalog: Catalog): IconCatalogEntry[] {
  let entries = iconCatalogs.get(catalog);
  if (!entries) {
    entries = buildIconCatalog(catalog.icons.entries);
    iconCatalogs.set(catalog, entries);
  }
  return entries;
}

const CATEGORY_IDS = CATEGORIES.map((category) => category.id);

const searchIcons = defineTool({
  name: "search_icons",
  title: "Search icons",
  description:
    "Search the icon package the way the site's icon workbench (IconBox) does: by name, by what other icon sets call the same glyph (close finds Cross), and by meaning (error finds Warning). Returns the import line for each. An empty query lists the category in package order.",
  input: z.object({
    query: z
      .string()
      .trim()
      .max(80)
      .default("")
      .describe("A name, another set's name for the glyph, or a meaning."),
    category: enumOf(CATEGORY_IDS).optional().describe("One category of the icon page."),
    drawing: z.enum(["fill", "stroke", "color"]).optional().describe("How the glyph is painted."),
    limit: z.number().int().min(1).max(100).default(24).describe("How many icons to return."),
  }),
  output: z.object({
    query: z.string(),
    total: z.number().int(),
    package: z.string(),
    results: z.array(
      z.object({
        name: z.string(),
        category: z.string(),
        drawing: z.string(),
        aliases: z.array(z.string()),
        keywords: z.array(z.string()),
        import: z.string(),
      }),
    ),
  }),
  example: { query: "close", limit: 6 },
  reads: "The icon package and the icon page's search.",
  run(catalog, { query, category, drawing, limit }) {
    const { results } = searchCatalog(iconsOf(catalog), query, {
      category: category ?? "all",
      drawing: drawing ?? "all",
    });
    return ok({
      query,
      total: results.length,
      package: catalog.icons.package,
      results: results.slice(0, limit).map((icon) => ({
        name: icon.name,
        category: icon.category,
        drawing: icon.drawing,
        ...wordsFor(icon.name),
        import: importLine([icon.name], catalog.icons.package),
      })),
    });
  },
});

export const TOOLS: readonly DesignTool[] = [
  listComponents,
  getComponent,
  searchDocs,
  getTokens,
  listDesignLanguages,
  getPattern,
  searchIcons,
];
