import { z } from "zod";

/**
 * The shape of everything the MCP server answers with.
 *
 * One set of zod schemas does three jobs: it is the type of the build-time
 * snapshot, the `outputSchema` each tool advertises (so a client can validate
 * `structuredContent`), and the contract the tests hold the catalog to. Every
 * field is JSON-safe — null rather than undefined — because the snapshot is
 * written as JSON and read back in production, and the two must be equal.
 */

export const PropSchema = z.object({
  name: z.string(),
  /** The display type, shortened when it is very long. */
  type: z.string(),
  /** The whole type when `type` was shortened. */
  typeFull: z.string().nullable(),
  required: z.boolean(),
  description: z.string(),
  default: z.string().nullable(),
  /** The `@deprecated` message; an empty string when deprecated without one. */
  deprecated: z.string().nullable(),
});

const BlockFields = {
  name: z.string(),
  kind: z.enum(["component", "function"]),
  description: z.string(),
  props: z.array(PropSchema),
  /** Props taken from a dependency (React, Radix, Base UI), counted by source. */
  inherited: z.array(z.object({ source: z.string(), count: z.number().int() })),
  signatures: z.array(z.string()),
  members: z.array(PropSchema),
};

export const ApiPartSchema = z.object(BlockFields);

export const ApiBlockSchema = z.object({
  ...BlockFields,
  /** Compound parts hung off the root (`Table.Head`), flattened to one level. */
  parts: z.array(ApiPartSchema),
});

export const RuleSchema = z.object({
  title: z.string(),
  body: z.string(),
  code: z.string().nullable(),
});

export const ExampleSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** What the example shows and what to look for. */
  note: z.string().nullable(),
  /** The failure the example is on the page to catch. */
  breaks: z.string().nullable(),
  /** The copyable snippet; null when the example has none. */
  code: z.string().nullable(),
  /** The example on its page. */
  url: z.string(),
});

export const RegistryItemSchema = z.object({
  name: z.string(),
  url: z.string(),
  install: z.string(),
});

export const ComponentSchema = z.object({
  slug: z.string(),
  name: z.string(),
  group: z.string(),
  groupLabel: z.string(),
  importPath: z.string(),
  url: z.string(),
  blurb: z.string(),
  install: z.string(),
  importLine: z.string(),
  /** Every export this page is the documented home of, compound parts included. */
  covers: z.array(z.string()),
  variants: z.array(
    z.object({ axis: z.string(), values: z.array(z.string()), default: z.string().nullable() }),
  ),
  api: z.array(ApiBlockSchema),
  /** Names the page covers that did not resolve to a component or function. */
  unresolved: z.array(z.string()),
  examples: z.array(ExampleSchema),
  /** Whether the page has a live playground. */
  playground: z.boolean(),
  keyboard: z.array(z.object({ keys: z.array(z.string()), does: z.string() })),
  accessibility: z.array(z.object({ title: z.string(), body: z.string() })),
  dos: z.array(RuleSchema),
  donts: z.array(RuleSchema),
  usedIn: z.object({
    importSites: z.number().int(),
    rank: z.number().int(),
    of: z.number().int(),
    measured: z.string(),
    method: z.string(),
  }),
  /** Catalog demos of this component in the shadcn-format registry. */
  registry: z.array(RegistryItemSchema),
  sourceFile: z.string(),
});

export const GapSchema = z.object({
  name: z.string(),
  group: z.string(),
  importPath: z.string(),
});

export const PatternSchema = z.object({
  slug: z.string(),
  title: z.string(),
  url: z.string(),
  intro: z.string(),
  columns: z.array(z.string()),
  rows: z.array(z.object({ subject: z.string(), use: z.string(), not: z.string().nullable() })),
  note: z.string().nullable(),
  cast: z.array(
    z.object({
      name: z.string(),
      /** Whether the library exports it today; checked against the barrels. */
      exists: z.boolean(),
      /** Its component page, when it has one. */
      url: z.string().nullable(),
    }),
  ),
});

export const LanguageSchema = z.object({
  id: z.string(),
  name: z.string(),
  shortName: z.string(),
  tagline: z.string().nullable(),
  description: z.string(),
  darkDefault: z.boolean(),
  proves: z.array(z.string()),
  scaffold: z.string(),
  apply: z.string(),
  cssImport: z.string().nullable(),
});

export const TokenVariableSchema = z.object({
  name: z.string(),
  value: z.string(),
  format: z.enum(["hsl-channels", "css"]),
});

export const TokenSectionSchema = z.object({
  section: z.string(),
  variables: z.array(TokenVariableSchema),
});

export const SearchEntrySchema = z.object({
  label: z.string(),
  url: z.string(),
  kind: z.enum(["component", "pattern", "page", "token", "external"]),
  group: z.string(),
  summary: z.string().nullable(),
  keywords: z.string().nullable(),
});

export const IconEntrySchema = z.object({
  name: z.string(),
  /** How the glyph is painted, read from the element tree the component renders. */
  drawing: z.enum(["fill", "stroke", "color"]),
});

export const CatalogSchema = z.object({
  schema: z.literal(1),
  site: z.object({
    name: z.string(),
    origin: z.string(),
    version: z.string(),
    mcpUrl: z.string(),
    llmsUrl: z.string(),
    registryUrl: z.string(),
    studioUrl: z.string(),
    /** The token export page, when this build has one. */
    tokenExportUrl: z.string().nullable(),
    uiPackage: z.string(),
  }),
  groups: z.array(
    z.object({ id: z.string(), label: z.string(), importPath: z.string(), note: z.string() }),
  ),
  components: z.array(ComponentSchema),
  gaps: z.array(GapSchema),
  patterns: z.array(PatternSchema),
  languages: z.object({ default: z.string(), entries: z.array(LanguageSchema) }),
  /** language id → mode → sections. */
  tokens: z.record(
    z.string(),
    z.object({ light: z.array(TokenSectionSchema), dark: z.array(TokenSectionSchema) }),
  ),
  icons: z.object({
    package: z.string(),
    categories: z.array(z.object({ id: z.string(), label: z.string() })),
    drawings: z.array(z.object({ id: z.string(), label: z.string() })),
    entries: z.array(IconEntrySchema),
  }),
  search: z.array(SearchEntrySchema),
  llms: z.string(),
});

export type Catalog = z.infer<typeof CatalogSchema>;
export type ComponentDoc = z.infer<typeof ComponentSchema>;
export type ApiBlockDoc = z.infer<typeof ApiBlockSchema>;
export type PatternDoc = z.infer<typeof PatternSchema>;
export type LanguageDoc = z.infer<typeof LanguageSchema>;
export type SearchEntry = z.infer<typeof SearchEntrySchema>;
export type TokenSectionDoc = z.infer<typeof TokenSectionSchema>;
export type PropDoc = z.infer<typeof PropSchema>;
export type IconEntry = z.infer<typeof IconEntrySchema>;
