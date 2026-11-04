import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LATEST_PROTOCOL_VERSION } from "@modelcontextprotocol/sdk/types.js";
import { beforeAll, describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";
import * as route from "../../app/mcp/route";
import { buildCatalog } from "./catalog";
import { createMcpRoute, MAX_BODY_BYTES } from "./http";
import { CatalogUnavailableError, readSnapshot, SNAPSHOT_FILE } from "./load";
import type { Catalog } from "./schema";
import { TOOLS } from "./tools";

const URL = "http://localhost/mcp";
const ACCEPT = "application/json, text/event-stream";

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: ACCEPT,
      "mcp-protocol-version": LATEST_PROTOCOL_VERSION,
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const initialize = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: LATEST_PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: "http-test", version: "0.0.0" },
  },
};

let catalog: Catalog;

beforeAll(() => {
  catalog = buildCatalog();
}, 60_000);

describe("the /mcp route over HTTP", () => {
  it("initializes, lists tools and calls one, statelessly", async () => {
    const init = await route.POST(post(initialize));
    expect(init.status).toBe(200);
    expect(init.headers.get("content-type")).toMatch(/^application\/json/u);
    expect(init.headers.get("mcp-session-id")).toBeNull();
    expect(init.headers.get("access-control-allow-origin")).toBe("*");
    const initBody = await init.json();
    expect(initBody.result.protocolVersion).toBe(LATEST_PROTOCOL_VERSION);
    expect(initBody.result.serverInfo.name).toBe("nebutra-design");

    const initialized = await route.POST(
      post({ jsonrpc: "2.0", method: "notifications/initialized" }),
    );
    expect(initialized.status).toBe(202);

    const list = await route.POST(post({ jsonrpc: "2.0", id: 2, method: "tools/list" }));
    const listBody = await list.json();
    expect(listBody.result.tools.map((t: { name: string }) => t.name)).toEqual(
      TOOLS.map((t) => t.name),
    );

    const call = await route.POST(
      post({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "get_component", arguments: { name: "button" } },
      }),
    );
    const callBody = await call.json();
    expect(callBody.result.isError).toBeFalsy();
    expect(callBody.result.structuredContent.slug).toBe("button");
  }, 60_000);

  it("answers an older client in the version it asked for", async () => {
    const response = await route.POST(
      post({ ...initialize, params: { ...initialize.params, protocolVersion: "2025-03-26" } }),
    );
    expect((await response.json()).result.protocolVersion).toBe("2025-03-26");
  });

  it("rejects an unsupported protocol version header after initialization", async () => {
    const response = await route.POST(
      post(
        { jsonrpc: "2.0", id: 4, method: "tools/list" },
        { "mcp-protocol-version": "1999-01-01" },
      ),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toMatch(/protocol version/iu);
  });

  it("answers a tool error as a result, and an unknown method as a JSON-RPC error", async () => {
    const missing = await route.POST(
      post({
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: { name: "delete_everything", arguments: {} },
      }),
    );
    expect(missing.status).toBe(200);
    expect((await missing.json()).result.isError).toBe(true);

    const unknown = await route.POST(post({ jsonrpc: "2.0", id: 6, method: "sampling/whatever" }));
    expect(unknown.status).toBe(200);
    expect((await unknown.json()).error.code).toBe(-32601);
  });

  it("is POST only: GET and DELETE are 405 with an Allow header", async () => {
    for (const handler of [route.GET, route.DELETE]) {
      const response = await handler();
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("POST, OPTIONS");
      expect((await response.json()).error.code).toBe(-32000);
    }
  });

  it("answers a CORS preflight for browser clients", async () => {
    const response = await route.OPTIONS();
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-methods")).toBe("POST, OPTIONS");
    expect(response.headers.get("access-control-allow-headers")).toContain("mcp-protocol-version");
  });

  it("enforces Accept, Content-Type, size and JSON, with CORS on the errors", async () => {
    const accept = await route.POST(post(initialize, { accept: "application/json" }));
    expect(accept.status).toBe(406);
    expect(accept.headers.get("access-control-allow-origin")).toBe("*");

    const type = await route.POST(post(initialize, { "content-type": "text/plain" }));
    expect(type.status).toBe(415);

    const big = await route.POST(post({ ...initialize, padding: "x".repeat(MAX_BODY_BYTES) }));
    expect(big.status).toBe(413);

    const garbage = await route.POST(post("{not json"));
    expect(garbage.status).toBe(400);
    expect((await garbage.json()).error.code).toBe(-32700);
  });

  it("bounds tool arguments", async () => {
    const response = await route.POST(
      post({
        jsonrpc: "2.0",
        id: 7,
        method: "tools/call",
        params: {
          name: "search_docs",
          arguments: { query: "x", extra: Array.from({ length: 100 }, (_, i) => i) },
        },
      }),
    );
    const body = await response.json();
    expect(body.result.isError).toBe(true);
  });
});

describe("a server without its catalog", () => {
  it("answers 503 with a JSON-RPC error rather than crashing", async () => {
    const handler = createMcpRoute({
      load: () => Promise.reject(new CatalogUnavailableError("no snapshot")),
    });
    const response = await handler.POST(post(initialize));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error.code).toBe(-32603);
    expect(body.error.message).not.toContain("no snapshot");
  });
});

describe("the production snapshot", () => {
  it("reads back to the catalog it was written from", () => {
    const dir = mkdtempSync(join(tmpdir(), "mcp-catalog-"));
    const file = join(dir, "catalog.json");
    writeFileSync(file, JSON.stringify(catalog));
    expect(readSnapshot(file)).toEqual(catalog);
  });

  it("refuses a missing or stale snapshot with a typed error", () => {
    expect(() => readSnapshot(null)).toThrow(CatalogUnavailableError);
    const dir = mkdtempSync(join(tmpdir(), "mcp-catalog-"));
    const file = join(dir, "catalog.json");
    writeFileSync(file, JSON.stringify({ schema: 0 }));
    expect(() => readSnapshot(file)).toThrow(CatalogUnavailableError);
  });

  it("is traced into the standalone tree", () => {
    const includes = Object.values(nextConfig.outputFileTracingIncludes ?? {}).flat();
    expect(includes).toContain(`./${SNAPSHOT_FILE.replace(/^apps\/design\//u, "")}`);
  });
});
