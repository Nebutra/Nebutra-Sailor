import { describe, expect, it } from "vitest";
import { curlFor, parseArguments, readResponse, toolCallRequest } from "./explorer";

describe("parseArguments", () => {
  it("accepts a JSON object, and empty text as no arguments", () => {
    expect(parseArguments('{ "name": "dialog" }')).toEqual({ ok: true, value: { name: "dialog" } });
    expect(parseArguments("  ")).toEqual({ ok: true, value: {} });
  });

  it("rejects anything that is not a JSON object, with a reason", () => {
    for (const text of ["[1]", "3", "null", '"x"', "{ name: dialog }"]) {
      const out = parseArguments(text);
      expect(out.ok, text).toBe(false);
      expect(out.ok ? "" : out.message, text).toMatch(/object|JSON/u);
    }
  });
});

describe("toolCallRequest", () => {
  it("is a JSON-RPC tools/call", () => {
    expect(toolCallRequest(7, "get_component", { name: "dialog" })).toEqual({
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: { name: "get_component", arguments: { name: "dialog" } },
    });
  });
});

describe("curlFor", () => {
  it("posts the request with the headers the transport requires", () => {
    const command = curlFor(
      "https://design.example.com/mcp",
      toolCallRequest(1, "search_docs", { query: "modal" }),
      "2025-11-25",
    );
    expect(command).toContain("curl -sS -X POST https://design.example.com/mcp");
    expect(command).toContain("-H 'content-type: application/json'");
    expect(command).toContain("-H 'accept: application/json, text/event-stream'");
    expect(command).toContain("-H 'mcp-protocol-version: 2025-11-25'");
    expect(command).toContain(
      `-d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_docs","arguments":{"query":"modal"}}}'`,
    );
  });

  it("survives a single quote in the arguments", () => {
    const command = curlFor(
      "https://x.test/mcp",
      toolCallRequest(1, "search_docs", { query: "don't" }),
      "v",
    );
    expect(command).toContain(`"query":"don'\\''t"`);
  });
});

describe("readResponse", () => {
  it("shows the structured result of a successful call", () => {
    const body = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      result: { content: [{ type: "text", text: "{}" }], structuredContent: { total: 2 } },
    });
    expect(readResponse(200, body)).toEqual({
      outcome: "result",
      shown: JSON.stringify({ total: 2 }, null, 2),
    });
  });

  it("shows the text of a tool error", () => {
    const body = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      result: {
        isError: true,
        content: [{ type: "text", text: 'No component page matches "x".' }],
      },
    });
    expect(readResponse(200, body)).toEqual({
      outcome: "tool-error",
      shown: 'No component page matches "x".',
    });
  });

  it("shows a protocol error with its code", () => {
    const body = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      error: { code: -32602, message: "Invalid arguments" },
    });
    expect(readResponse(200, body)).toEqual({
      outcome: "protocol-error",
      shown: "-32602 Invalid arguments",
    });
  });

  it("passes through a body that is not JSON", () => {
    expect(readResponse(502, "Bad gateway")).toEqual({
      outcome: "protocol-error",
      shown: "Bad gateway",
    });
  });
});
