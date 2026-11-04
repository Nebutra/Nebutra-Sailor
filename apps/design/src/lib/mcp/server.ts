import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpError } from "@modelcontextprotocol/sdk/types.js";
import { SITE_NAME } from "@/lib/site";
import { componentMarkdown } from "./markdown";
import { BUILD_PAGE, componentUri, RESOURCES, REVIEW_USAGE, SERVER_NAME } from "./meta";
import type { Catalog, ComponentDoc } from "./schema";
import { findComponent, TOOLS } from "./tools";

/**
 * The design-system MCP server: the tools in `tools.ts`, two resources and two
 * prompts (named in `meta.ts`), over one catalog.
 *
 * A fresh server is made per HTTP request (the route is stateless), so this
 * only wires handlers to data; nothing here holds state between calls.
 */

/** The MCP spec's code for a resource that does not exist; the SDK enum has no name for it. */
export const RESOURCE_NOT_FOUND = -32002;

/** Caps the elements in one call's arguments, so a call cannot ask for unbounded work. */
export const MAX_TOOL_INPUT_ELEMENTS = 32;

function instructions(catalog: Catalog): string {
  return [
    `Read-only access to ${SITE_NAME}: ${catalog.components.length} documented React components from ${catalog.site.uiPackage}, ${catalog.patterns.length} composition patterns, the design tokens of ${catalog.languages.entries.length} design languages, and the icon set.`,
    "Find things with search_docs or list_components. Call get_component before using a component: it has the import line, the props from the TypeScript types, and the page's do and don't.",
    "Style with the token variables from get_tokens, not literal values. Before choosing between similar components (a Dialog or a Sheet, say), read the pattern with get_pattern.",
    `Everything here is what ${catalog.site.origin} renders, built from the same source at version ${catalog.site.version}.`,
  ].join("\n");
}

function oneOf(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// ── prompts ─────────────────────────────────────────────────────────────────

function firstSentence(text: string): string {
  const match = /^.*?[.!?](?=\s|$)/u.exec(text);
  return match ? match[0] : text;
}

function buildPagePrompt(catalog: Catalog, goal: string): string {
  const groups = catalog.groups.map((g) => `- \`${g.importPath}\`: ${g.note}`);
  const components = catalog.components.map(
    (c) => `- ${c.name} (\`${c.importPath}\`, get_component "${c.slug}"): ${c.blurb}`,
  );
  const patterns = catalog.patterns.map(
    (p) => `- ${p.title} (get_pattern "${p.slug}"): ${firstSentence(p.intro)}`,
  );
  return [
    `Build this with ${SITE_NAME}: ${goal}`,
    "",
    "Work from the design system, not from memory:",
    "1. Pick the components from the index below. For each one you use, call get_component and follow its import line, props and do and don't.",
    "2. Where the index offers two surfaces for the same job, read the pattern first (get_pattern).",
    "3. Style with the token variables from get_tokens. Do not write literal colours, sizes or shadows.",
    "4. If nothing documented fits, say so instead of inventing an API: list_components with status gap shows exports that exist without a page.",
    "",
    "Entry points:",
    ...groups,
    "",
    "Components:",
    ...components,
    "",
    "Patterns:",
    ...patterns,
  ].join("\n");
}

interface ImportedName {
  name: string;
  from: string;
}

/** Named imports from the ui package, `type` imports and aliases resolved to the exported name. */
export function uiImports(code: string, uiPackage: string): ImportedName[] {
  const escaped = uiPackage.replace(/[.*+?^${}()|[\]\\/]/gu, "\\$&");
  const statement = new RegExp(
    `import\\s+(?:type\\s+)?\\{([^}]*)\\}\\s*from\\s*["'](${escaped}(?:/[a-z-]+)?)["']`,
    "gu",
  );
  const out: ImportedName[] = [];
  for (const match of code.matchAll(statement)) {
    const from = match[2] ?? uiPackage;
    for (const raw of (match[1] ?? "").split(",")) {
      const name = raw
        .trim()
        .replace(/^type\s+/u, "")
        .split(/\s+as\s+/u)[0]
        ?.trim();
      if (name) out.push({ name, from });
    }
  }
  return out;
}

function guidanceFor(component: ComponentDoc): string[] {
  const out = [
    `## ${component.name}`,
    "",
    `${component.url}`,
    `Import: ${component.importLine}`,
    "",
  ];
  const list = (heading: string, items: { title: string; body: string }[]) => {
    if (!items.length) return;
    out.push(`${heading}:`, ...items.map((item) => `- ${item.title} ${item.body}`), "");
  };
  list("Do", component.dos);
  list("Don't", component.donts);
  list("Accessibility", component.accessibility);
  if (component.keyboard.length) {
    out.push(
      "Keyboard:",
      ...component.keyboard.map((row) => `- ${row.keys.join(" or ")}: ${row.does}`),
      "",
    );
  }
  return out;
}

function reviewPrompt(catalog: Catalog, code: string): string {
  const imports = uiImports(code, catalog.site.uiPackage);
  const matched = new Map<string, ComponentDoc>();
  const notes: string[] = [];
  for (const item of imports) {
    const component = findComponent(catalog, item.name);
    if (component) {
      matched.set(component.slug, component);
      if (item.from !== component.importPath && item.from !== catalog.site.uiPackage) {
        notes.push(
          `- ${item.name} is imported from \`${item.from}\`; its documented entry point is \`${component.importPath}\`.`,
        );
      }
      continue;
    }
    const gap = catalog.gaps.find((g) => g.name === item.name);
    notes.push(
      gap
        ? `- ${item.name} is exported from \`${gap.importPath}\` but has no page, so there is no guidance to check it against.`
        : `- ${item.name} is not a documented component or a known undocumented export. Check that it exists (it may be a helper or a type).`,
    );
  }

  return [
    `Review this code against ${SITE_NAME}'s guidance for the components it imports. For each finding, quote the line, name the rule it breaks, and give the fix. Check the import lines, the props against the documented API (get_component), the do and don't below, and the keyboard and accessibility notes.`,
    "",
    "```tsx",
    code,
    "```",
    "",
    ...(notes.length ? ["Imports to check:", ...notes, ""] : []),
    ...(matched.size
      ? [...matched.values()].flatMap(guidanceFor)
      : [
          `The code imports no documented ${catalog.site.uiPackage} component, so there is no component guidance to apply. Look for hand-rolled controls that a documented component replaces (list_components).`,
        ]),
  ].join("\n");
}

// ── the server ──────────────────────────────────────────────────────────────

export function createDesignMcpServer(catalog: Catalog): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, title: SITE_NAME, version: catalog.site.version },
    {
      capabilities: { tools: {}, resources: {}, prompts: {}, completions: {} },
      instructions: instructions(catalog),
      maxToolInputElements: MAX_TOOL_INPUT_ELEMENTS,
    },
  );

  for (const tool of TOOLS) tool.register(server, catalog);

  const { llms, component: page } = RESOURCES;
  server.registerResource(
    llms.name,
    llms.uri,
    { title: llms.title, description: llms.description, mimeType: llms.mimeType },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: llms.mimeType, text: catalog.llms }] }),
  );

  server.registerResource(
    page.name,
    new ResourceTemplate(page.uri, {
      list: () => ({
        resources: catalog.components.map((c) => ({
          uri: componentUri(c.slug),
          name: c.slug,
          title: c.name,
          description: c.blurb,
          mimeType: page.mimeType,
        })),
      }),
      complete: {
        slug: (value) => {
          const prefix = value.toLowerCase();
          return catalog.components.map((c) => c.slug).filter((slug) => slug.startsWith(prefix));
        },
      },
    }),
    { title: page.title, description: page.description, mimeType: page.mimeType },
    (uri, variables) => {
      const slug = oneOf(variables.slug);
      const component = catalog.components.find((c) => c.slug === slug);
      if (!component) {
        throw new McpError(RESOURCE_NOT_FOUND, `Resource not found: ${uri.href}`, {
          uri: uri.href,
        });
      }
      return {
        contents: [{ uri: uri.href, mimeType: page.mimeType, text: componentMarkdown(component) }],
      };
    },
  );

  server.registerPrompt(
    BUILD_PAGE.name,
    { title: BUILD_PAGE.title, description: BUILD_PAGE.description, argsSchema: BUILD_PAGE.args },
    ({ goal }) => ({
      messages: [{ role: "user", content: { type: "text", text: buildPagePrompt(catalog, goal) } }],
    }),
  );

  server.registerPrompt(
    REVIEW_USAGE.name,
    {
      title: REVIEW_USAGE.title,
      description: REVIEW_USAGE.description,
      argsSchema: REVIEW_USAGE.args,
    },
    ({ code }) => ({
      messages: [{ role: "user", content: { type: "text", text: reviewPrompt(catalog, code) } }],
    }),
  );

  // Registering anything makes the SDK advertise listChanged. Nothing here
  // changes once built, and a stateless server has no stream to notify on.
  server.server.registerCapabilities({
    tools: { listChanged: false },
    resources: { listChanged: false },
    prompts: { listChanged: false },
  });

  return server;
}
