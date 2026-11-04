/**
 * The pure half of the /develop/mcp explorer: turning the form into a
 * JSON-RPC call, and the response into something to show. The component
 * only holds state and calls fetch.
 */

export type ParsedArguments =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; message: string };

export function parseArguments(text: string): ParsedArguments {
  if (!text.trim()) return { ok: true, value: {} };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { ok: false, message: `Not valid JSON: ${reason}` };
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, message: "The arguments must be a JSON object, like {}." };
  }
  return { ok: true, value: value as Record<string, unknown> };
}

export interface ToolCallRequest {
  jsonrpc: "2.0";
  id: number;
  method: "tools/call";
  params: { name: string; arguments: Record<string, unknown> };
}

export function toolCallRequest(
  id: number,
  name: string,
  args: Record<string, unknown>,
): ToolCallRequest {
  return { jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } };
}

/** The headers the Streamable HTTP transport requires on a POST. */
export function mcpHeaders(protocolVersion: string): Record<string, string> {
  return {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": protocolVersion,
  };
}

/** POSIX single-quoting: close the quote, emit an escaped quote, reopen. */
const quote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

/** The same call as a curl command, on one line so it pastes as one command. */
export function curlFor(url: string, request: ToolCallRequest, protocolVersion: string): string {
  const headers = Object.entries(mcpHeaders(protocolVersion)).map(
    ([name, value]) => `-H ${quote(`${name}: ${value}`)}`,
  );
  return [`curl -sS -X POST ${url}`, ...headers, `-d ${quote(JSON.stringify(request))}`].join(" ");
}

export type Outcome = "result" | "tool-error" | "protocol-error";

interface RpcMessage {
  result?: {
    isError?: boolean;
    structuredContent?: unknown;
    content?: { type: string; text?: string }[];
  };
  error?: { code: number; message: string };
}

/**
 * What a person wants to see from a response: the structured result, a tool's
 * own error text, or the protocol error. The text block of a result is a copy
 * of the structured content, so it is not shown twice.
 */
export function readResponse(status: number, text: string): { outcome: Outcome; shown: string } {
  let message: RpcMessage;
  try {
    message = JSON.parse(text) as RpcMessage;
  } catch {
    return { outcome: "protocol-error", shown: text };
  }
  if (message.error) {
    return { outcome: "protocol-error", shown: `${message.error.code} ${message.error.message}` };
  }
  const result = message.result;
  if (result?.isError) {
    const shown = (result.content ?? []).map((block) => block.text ?? "").join("\n");
    return { outcome: "tool-error", shown };
  }
  if (result) {
    return {
      outcome: "result",
      shown: JSON.stringify(result.structuredContent ?? result, null, 2),
    };
  }
  return {
    outcome: status >= 400 ? "protocol-error" : "result",
    shown: JSON.stringify(message, null, 2),
  };
}
