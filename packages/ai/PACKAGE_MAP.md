# packages/ai Package Map

`packages/ai` holds the minimal generic AI base. The `nebutra.surface` field in
each `package.json` is the machine-readable source of truth; this file is the
human map.

## Surface Families

| Surface | Packages | Rule |
| --- | --- | --- |
| `model-runtime` | `@nebutra/agents` | Owns model execution helpers and Vercel AI SDK provider integration. |
| `provider-metadata` | `@nebutra/ai-providers` | Metadata only. No runtime SDK calls. |
| `tool-protocol` | `@nebutra/mcp` | Owns MCP host/client/server protocol seams. |

## Consolidation Rules

1. Keep `packages/ai` strictly scoped to generic AI infrastructure (`agents`, `ai-providers`, `mcp`).
2. Do not reintroduce mock media/capability pipelines or assumed-domain AI verticals.
