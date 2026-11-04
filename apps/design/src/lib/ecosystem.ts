// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { NPM_UI_URL, REGISTRY_URL, STUDIO_URL } from "@/lib/site";

/**
 * What surrounds the library, and how finished each piece is.
 *
 * This list is editorial and the statuses are claims, so each one carries the
 * reason it holds. The rule for editing it: a piece is `live` only if a person
 * can use it today from the link given; `beta` if it exists and is changing;
 * `planned` if nothing of it ships yet. A planned item has no link on purpose —
 * there is nothing to link to, and a placeholder would read as a promise.
 */

export type EcosystemStatus = "live" | "beta" | "planned";

export type Audience = "design" | "develop" | "agent";

export interface EcosystemItem {
  id: string;
  name: string;
  /** The name on a tab, where the full one does not fit ("MCP server"). */
  shortName?: string;
  audience: readonly Audience[];
  status: EcosystemStatus;
  /** A few words for a tab or a menu: what it is, not what it does. */
  tagline?: string;
  /** What it does for the person using it, in a sentence. */
  summary: string;
  /** Why the status is what it is. */
  basis: string;
  /** Absent for planned items. */
  href?: string;
  external?: boolean;
  /** The verb on the way in ("Open Palette"); defaults to "Open <name>". */
  action?: string;
}

export const STATUS_LABEL: Record<EcosystemStatus, string> = {
  live: "Live",
  beta: "Beta",
  planned: "Planned",
};

export const ECOSYSTEM: readonly EcosystemItem[] = [
  {
    id: "ui",
    name: "@nebutra/ui",
    audience: ["develop"],
    status: "live",
    summary:
      "The component library: primitives, composed components, patterns and layouts, themed by tokens.",
    basis: "Published on npm; every component page on this site renders from its source.",
    href: NPM_UI_URL,
    external: true,
  },
  {
    id: "studio",
    name: "Sailor Studio",
    shortName: "Studio",
    audience: ["design", "develop"],
    status: "live",
    tagline: "A whole look as one preset",
    summary:
      "Pick a design language, brand colour, radius and fonts, review them on real components, and take the result as one preset code.",
    basis:
      "Served from the Nebutra site; the same preset is read by create-sailor and the nebutra CLI.",
    href: STUDIO_URL,
    external: true,
    action: "Open Studio",
  },
  {
    id: "registry",
    name: "Component registry",
    audience: ["develop", "agent"],
    status: "live",
    summary:
      "Every catalog demo as a shadcn-format registry item, so a tool can fetch an example instead of guessing it.",
    basis: "Served as JSON from the Nebutra site; generated from the same catalog as Studio.",
    href: REGISTRY_URL,
    external: true,
  },
  {
    id: "icons",
    name: "IconBox",
    audience: ["design", "develop"],
    status: "live",
    tagline: "Search, style and export every icon",
    summary:
      "Search every icon in @nebutra/icons by name or synonym, set size, colour and (on stroked icons) width, cap and join, then copy JSX or SVG, or download SVG, PNG or a sprite.",
    basis:
      "A page of this site, counted from the package's exports; search, settings and exports are unit-tested.",
    href: "/icons",
    action: "Open IconBox",
  },
  {
    id: "palette",
    name: "Palette",
    audience: ["design"],
    status: "live",
    tagline: "A colour ladder from one seed",
    summary:
      "Generate OKLCH light and dark ladders and semantic roles from one seed, check WCAG and APCA contrast, and export them.",
    basis:
      "A page of this site; the generator, contrast, gamut, colour-vision and export code is covered by unit tests in lib/color.",
    href: "/palette",
    action: "Open Palette",
  },
  {
    id: "motion-lab",
    name: "Motion Lab",
    audience: ["design", "develop"],
    status: "beta",
    tagline: "Motion tokens as behaviour",
    summary:
      "Run the motion tokens as behaviour — durations, easings and presets on live elements — not as a table of values.",
    basis: "New on this site and still changing.",
    href: "/motion-lab",
    action: "Open Motion Lab",
  },
  {
    id: "templates",
    name: "Pro templates",
    shortName: "Templates",
    audience: ["develop", "design"],
    status: "beta",
    tagline: "Whole pages to start from",
    summary:
      "Complete product pages composed from the library, to start a screen from instead of a blank file. They wear whichever language is active.",
    basis:
      "Registry built and checked locally: schema-tested, shadcn view on all 12 items, and all templates added to a fresh Next 16 app against 4.1.0 release-candidate packages with tsc clean. Not live until @nebutra/ui, icons and tokens 4.1.0 are on npm.",
    href: "/templates",
    action: "Browse templates",
  },
  {
    id: "token-export",
    name: "Token export",
    audience: ["design", "develop"],
    status: "beta",
    tagline: "The tokens as a file",
    summary:
      "Download the design tokens the components read, as a file for another codebase or a design tool.",
    basis:
      "A page of this site that serialises the same token source the components read; new and still changing.",
    href: "/tokens/export",
    action: "Export tokens",
  },
  {
    id: "blocks",
    name: "Showcase and Blocks",
    audience: ["design", "develop"],
    status: "beta",
    summary:
      "Components and larger blocks at the size they render in a product, grouped by how much a product leans on them.",
    basis: "The showcase exists; its block tier is being filled in.",
    href: "/showcase",
  },
  {
    id: "adoption",
    name: "Adoption",
    audience: ["develop"],
    status: "beta",
    summary:
      "Which components the Nebutra products actually use, so you can tell what is settled from what is only offered.",
    basis: "New on this site and still changing.",
    href: "/adoption",
  },
  {
    id: "skill",
    name: "Agent skills",
    audience: ["agent"],
    status: "beta",
    summary:
      "Skills that teach a coding agent to scaffold a Sailor project and to set its look through Studio.",
    basis: "Shipped in the repository; install and behaviour are still evolving.",
  },
  {
    id: "llms",
    name: "llms.txt",
    audience: ["agent"],
    status: "live",
    summary:
      "One plain-text index of this site: components, token pages, guides and machine-readable endpoints.",
    basis: "Generated at build time from the same data as the sidebar.",
    href: "/llms.txt",
  },
  {
    id: "mcp",
    name: "Design-system MCP server",
    shortName: "MCP server",
    audience: ["agent"],
    status: "beta",
    tagline: "The system, for agents",
    summary:
      "Connect a coding agent over MCP so it can look up components and tokens instead of scraping pages.",
    basis:
      "Served from this site at /mcp with read-only tools; the tool set is new and still changing.",
    href: "/develop/mcp",
    action: "Connect an agent",
  },
  {
    id: "figma-plugin",
    name: "Figma plugin",
    audience: ["design", "develop"],
    status: "beta",
    summary:
      "Import a design language into a Figma file as variables, with light and dark modes, scopes and code syntax.",
    basis:
      "Builds from apps/figma-plugin and loads as a development plugin; tested against a stand-in for the Figma API and every export file, not yet run in Figma or listed in the Community.",
    href: "/develop/figma",
    action: "Set up the plugin",
  },
  {
    id: "figma",
    name: "Figma library",
    audience: ["design"],
    status: "planned",
    summary: "The tokens and components as a Figma library that stays in step with the code.",
    basis:
      "Not started: there is no Figma file. The Figma plugin imports variables into your own file; components are not covered.",
  },
  {
    id: "code-connect",
    name: "Figma Code Connect",
    audience: ["design", "develop"],
    status: "planned",
    summary: "Show the real import and props in Figma's Dev Mode beside each component.",
    basis: "Not started; it depends on the Figma library.",
  },
];

export function ecosystemItem(id: string): EcosystemItem {
  const item = ECOSYSTEM.find((entry) => entry.id === id);
  if (!item) throw new Error(`[apps/design] unknown ecosystem item "${id}"`);
  return item;
}

/**
 * The products shown as tabs with a live preview, in tab order. Each one is
 * something a person can open today; the previews are keyed by these ids, so
 * the tab set and the preview set are the same list.
 */
export const ECOSYSTEM_PRODUCTS = [
  "studio",
  "palette",
  "icons",
  "motion-lab",
  "templates",
  "mcp",
  "token-export",
] as const;

export type EcosystemProductId = (typeof ECOSYSTEM_PRODUCTS)[number];

export function tabLabel(item: EcosystemItem): string {
  return item.shortName ?? item.name;
}

// ─── The MCP preview's reply reader ─────────────────────────────────────────

/**
 * One JSON-RPC reply out of a Streamable HTTP response. The server may answer a
 * POST with plain JSON or with an event stream that carries the reply (and
 * possibly notifications) as `data:` lines, so both are read, and only the
 * message whose id matches the request counts as the answer.
 */
export type McpReply = { ok: true; result: unknown } | { ok: false; error: string };

function messagesIn(body: string, contentType: string | null): unknown[] {
  const chunks = contentType?.includes("text/event-stream")
    ? body.split(/\r?\n\r?\n/).map((event) =>
        event
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).replace(/^ /, ""))
          .join("\n"),
      )
    : [body];
  const messages: unknown[] = [];
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    try {
      const parsed: unknown = JSON.parse(chunk);
      messages.push(...(Array.isArray(parsed) ? parsed : [parsed]));
    } catch {
      /* not JSON: skipped, and reported below if nothing else answers */
    }
  }
  return messages;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export function readMcpReply(body: string, contentType: string | null, id: number): McpReply {
  const reply = messagesIn(body, contentType).find(
    (message) => isRecord(message) && message.jsonrpc === "2.0" && message.id === id,
  );
  if (!isRecord(reply)) return { ok: false, error: "The reply was not JSON-RPC." };
  if (isRecord(reply.error)) {
    const message = typeof reply.error.message === "string" ? reply.error.message : "Unknown error";
    return {
      ok: false,
      error: typeof reply.error.code === "number" ? `${message} (${reply.error.code})` : message,
    };
  }
  return { ok: true, result: reply.result };
}

export interface McpTool {
  name: string;
  description?: string;
}

/** The named tools of a `tools/list` result; anything malformed is left out. */
export function mcpTools(result: unknown): McpTool[] {
  if (!isRecord(result) || !Array.isArray(result.tools)) return [];
  return result.tools.flatMap((tool): McpTool[] => {
    if (!isRecord(tool) || typeof tool.name !== "string" || tool.name === "") return [];
    return [
      typeof tool.description === "string"
        ? { name: tool.name, description: tool.description }
        : { name: tool.name },
    ];
  });
}
