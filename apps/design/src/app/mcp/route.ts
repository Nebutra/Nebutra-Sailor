import { createMcpRoute } from "@/lib/mcp/http";
import { loadCatalog } from "@/lib/mcp/load";

/**
 * `/mcp` — the design system as an MCP server (Streamable HTTP, stateless,
 * read-only). The protocol handling is in `lib/mcp/http.ts`, the tools in
 * `lib/mcp/tools.ts`; /develop/mcp documents connecting to it.
 *
 * Node, not edge: production reads the catalog snapshot from disk.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = createMcpRoute({ load: () => loadCatalog() });

export const POST = handlers.POST;
export const GET = handlers.GET;
export const DELETE = handlers.DELETE;
export const OPTIONS = handlers.OPTIONS;
