/**
 * How each coding agent is pointed at a remote MCP server, as the copyable
 * snippets /develop/mcp shows.
 *
 * Generated from the server name and URL rather than written per client, so
 * a change of origin changes every snippet. The shapes follow each client's
 * own documentation for a Streamable HTTP server; they differ in the key that
 * holds the URL, which is the part people get wrong.
 */

export type ClientId = "claude-code" | "codex" | "cursor" | "vscode" | "windsurf";

export interface ClientSetup {
  id: ClientId;
  label: string;
  /** A one-line command that adds the server, where the client has one. */
  command: string | null;
  /** The config file that does the same by hand. */
  file: { path: string; language: "json" | "toml"; code: string };
  /** One or two sentences; `backticks` mark literal text. */
  note: string;
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function clientSetups(name: string, url: string): ClientSetup[] {
  return [
    {
      id: "claude-code",
      label: "Claude Code",
      command: `claude mcp add --transport http ${name} ${url}`,
      file: {
        path: ".mcp.json",
        language: "json",
        code: json({ mcpServers: { [name]: { type: "http", url } } }),
      },
      note: "The command adds it for you in this project. Add `--scope user` for every project, or `--scope project` to write `.mcp.json` for the team.",
    },
    {
      id: "codex",
      label: "Codex",
      command: `codex mcp add ${name} --url ${url}`,
      file: {
        path: "~/.codex/config.toml",
        language: "toml",
        code: `[mcp_servers.${name}]\nurl = "${url}"\n`,
      },
      note: "The CLI and the IDE extension share this file.",
    },
    {
      id: "cursor",
      label: "Cursor",
      command: null,
      file: {
        path: ".cursor/mcp.json",
        language: "json",
        code: json({ mcpServers: { [name]: { url } } }),
      },
      note: "In the project, or in `~/.cursor/mcp.json` for every project.",
    },
    {
      id: "vscode",
      label: "VS Code",
      command: `code --add-mcp '${JSON.stringify({ name, type: "http", url })}'`,
      file: {
        path: ".vscode/mcp.json",
        language: "json",
        code: json({ servers: { [name]: { type: "http", url } } }),
      },
      note: "The command adds it to your user profile. The file shares it with the workspace. Copilot uses the tools in agent mode.",
    },
    {
      id: "windsurf",
      label: "Windsurf",
      command: null,
      file: {
        path: "~/.codeium/windsurf/mcp_config.json",
        language: "json",
        code: json({ mcpServers: { [name]: { serverUrl: url } } }),
      },
      note: "Windsurf reads the remote address from `serverUrl`, not `url`. Refresh the MCP servers in Cascade after saving.",
    },
  ];
}
