import { describe, expect, it } from "vitest";
import { clientSetups } from "./clients";

const NAME = "acme-design";
const URL = "https://design.example.com/mcp";
const setups = clientSetups(NAME, URL);
const setup = (id: string) => {
  const found = setups.find((s) => s.id === id);
  if (!found) throw new Error(`no setup ${id}`);
  return found;
};

/** The server entry of a JSON config, wherever the client nests it. */
function serverEntry(code: string, key: string): Record<string, unknown> {
  const parsed = JSON.parse(code) as Record<string, Record<string, Record<string, unknown>>>;
  const entry = parsed[key]?.[NAME];
  if (!entry) throw new Error(`no ${key}.${NAME}`);
  return entry;
}

describe("clientSetups", () => {
  it("covers the five clients the page documents, once each", () => {
    expect(setups.map((s) => s.id)).toEqual([
      "claude-code",
      "codex",
      "cursor",
      "vscode",
      "windsurf",
    ]);
  });

  it("gives every client a config file that names the server and the endpoint", () => {
    for (const s of setups) {
      expect(s.file.code, s.id).toContain(NAME);
      expect(s.file.code, s.id).toContain(URL);
      expect(s.file.path, s.id).toBeTruthy();
    }
  });

  it("writes JSON each client reads, with the key it expects for a remote server", () => {
    expect(serverEntry(setup("claude-code").file.code, "mcpServers")).toEqual({
      type: "http",
      url: URL,
    });
    expect(serverEntry(setup("cursor").file.code, "mcpServers")).toEqual({ url: URL });
    expect(serverEntry(setup("vscode").file.code, "servers")).toEqual({ type: "http", url: URL });
    expect(serverEntry(setup("windsurf").file.code, "mcpServers")).toEqual({ serverUrl: URL });
  });

  it("writes Codex config as a TOML table", () => {
    const codex = setup("codex");
    expect(codex.file.language).toBe("toml");
    expect(codex.file.code).toBe(`[mcp_servers.${NAME}]\nurl = "${URL}"\n`);
  });

  it("has a one-line command where the client has one", () => {
    expect(setup("claude-code").command).toBe(`claude mcp add --transport http ${NAME} ${URL}`);
    expect(setup("codex").command).toBe(`codex mcp add ${NAME} --url ${URL}`);
    const vscode = setup("vscode").command ?? "";
    expect(vscode.startsWith("code --add-mcp ")).toBe(true);
    const json = vscode.slice("code --add-mcp ".length).replace(/^'|'$/gu, "");
    expect(JSON.parse(json)).toEqual({ name: NAME, type: "http", url: URL });
    expect(setup("cursor").command).toBeNull();
    expect(setup("windsurf").command).toBeNull();
  });
});
