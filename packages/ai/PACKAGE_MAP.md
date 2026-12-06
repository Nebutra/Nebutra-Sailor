# packages/ai Package Map

`packages/ai` is governed by package surface, not by implementation fashion or
upstream project names. The `nebutra.surface` field in each `package.json` is
the machine-readable source of truth; this file is the human map.

## Surface Families

| Surface | Packages | Rule |
| --- | --- | --- |
| `model-runtime` | `@nebutra/agents` | Owns model execution helpers and provider SDK integration. Other packages inject it or call it through explicit adapters. |
| `provider-metadata` | `@nebutra/ai-providers` | Metadata only. No runtime SDK calls. |
| `agent-runtime` | `@nebutra/agent-runtime` | Owns Thread/Turn/Item, policy, approval, pause/resume, rollout, and runtime grammar. No concrete execution or generation package imports. |
| `tool-protocol` | `@nebutra/mcp` | Owns MCP host/client/server protocol seams. |
| `execution-capability` | `@nebutra/forge-runtime`, `@nebutra/forge-dns-leak` | Tool-shaped execution abilities. No runtime state or model ownership. |
| `support-contract` | `@nebutra/execution-policy`, `@nebutra/ai-primitives` | Shared typed contracts used across runtime and capability packages. Must stay dependency-light. |
| `media-graph` | `@nebutra/reel` | Typed media graph, storyboard shot/scene/plan primitives, IO envelope, and graph persistence. |
| `creative-surface` | `@nebutra/atelier-canvas` | Canvas/scene editing surface over lower graph/storage primitives. |
| `product-orchestration` | `@nebutra/cinema`, `@nebutra/startup-os`, `@nebutra/workflow-runtime` | Declarative product workflows over lower runtime/tool/media surfaces. |

## Consolidation Rules

1. Do not merge packages across surfaces. A runtime package and a capability
   package have different owners even when their code is small.
2. Merge or demote packages when two packages in the same surface own the same
   fact or public concept. One owner wins; the loser becomes a subpath export or
   is deleted.
3. Command permission matching and shell approval defaults are owned by
   `@nebutra/execution-policy`.
4. Pure AI support primitives are owned by `@nebutra/ai-primitives`.
5. `@nebutra/agent-runtime` owns `RuntimeToolRegistry` for in-memory dispatch.
