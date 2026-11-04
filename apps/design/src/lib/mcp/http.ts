import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { ErrorCode } from "@modelcontextprotocol/sdk/types.js";
import { MAX_BODY_BYTES } from "./meta";
import type { Catalog } from "./schema";
import { createDesignMcpServer } from "./server";

/**
 * The /mcp endpoint: MCP over Streamable HTTP, stateless and read-only.
 *
 * Stateless means no `Mcp-Session-Id`: every POST gets a fresh server and
 * transport, answers, and is closed, so any instance can serve any request and
 * nothing accumulates. The SDK transport does the protocol work — Accept and
 * Content-Type checks, the body cap, JSON-RPC parsing, protocol-version
 * negotiation and the `MCP-Protocol-Version` header check — and answers in
 * plain JSON rather than an event stream, which a stateless server has no use
 * for. What is left here is what the transport cannot know: there is no
 * stream to open on GET and no session to end on DELETE, browsers need CORS,
 * and a deploy without its catalog is a 503, not a crash.
 *
 * CORS is open (`*`) because everything served is public, the server reads no
 * cookies or credentials, and no tool writes anything.
 */

export { MAX_BODY_BYTES };

const ALLOW = "POST, OPTIONS";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": ALLOW,
  "Access-Control-Allow-Headers":
    "content-type, accept, mcp-protocol-version, mcp-session-id, last-event-id",
  "Access-Control-Max-Age": "86400",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(CORS)) headers.set(name, value);
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonRpcError(
  status: number,
  code: number,
  message: string,
  headers: Record<string, string> = {},
): Response {
  return withCors(
    new Response(JSON.stringify({ jsonrpc: "2.0", error: { code, message }, id: null }), {
      status,
      headers: { "Content-Type": "application/json", ...headers },
    }),
  );
}

function methodNotAllowed(): Response {
  return jsonRpcError(
    405,
    ErrorCode.ConnectionClosed,
    "Method not allowed. This server is stateless: POST JSON-RPC messages; there is no event stream or session.",
    { Allow: ALLOW },
  );
}

export interface McpRouteOptions {
  load: () => Promise<Catalog>;
}

export function createMcpRoute({ load }: McpRouteOptions) {
  async function POST(request: Request): Promise<Response> {
    let catalog: Catalog;
    try {
      catalog = await load();
    } catch {
      // The reason is for the operator's logs, not the caller.
      return jsonRpcError(
        503,
        ErrorCode.InternalError,
        "The design catalog is not available on this server.",
        { "Retry-After": "60" },
      );
    }

    const server = createDesignMcpServer(catalog);
    // No `sessionIdGenerator`: without one the transport is stateless and
    // issues no Mcp-Session-Id.
    const transport = new WebStandardStreamableHTTPServerTransport({
      enableJsonResponse: true,
      maxRequestBodySize: MAX_BODY_BYTES,
    });
    try {
      await server.connect(transport);
      return withCors(await transport.handleRequest(request));
    } catch {
      // The transport answers malformed input itself; reaching this is a bug here.
      return jsonRpcError(500, ErrorCode.InternalError, "Internal error.");
    } finally {
      await server.close();
    }
  }

  return {
    POST,
    GET: methodNotAllowed,
    DELETE: methodNotAllowed,
    OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
  };
}
