# AGENTS.md — packages/ai

Parent execution contract for Nebutra AI packages. Package-local `AGENTS.md`
files may add stricter rules; this file owns the cross-package boundaries.

## Layering

`packages/ai` is split by responsibility, not by upstream project names:

| Role | Canonical package | Boundary |
| --- | --- | --- |
| Model execution runtime | `@nebutra/agents` | The canonical model-execution runtime. It owns Vercel AI SDK integration, provider selection, fallback, embeddings, generation helpers, and observability hooks. |
| Provider metadata | `@nebutra/ai-providers` | Metadata only. It owns provider IDs, categories, status flags, env-var requirements, and scaffolding templates. Do not add runtime SDK calls here. |
| Public API gateway | `backends/gateway` + `@nebutra/gateway-core` | External `sk-sailor-*` auth, tenant usage metering, upstream pool routing, and response accounting. |
| Agent protocol/runtime grammar | `@nebutra/agent-runtime` | Thread/turn/item model, policy, tool/MCP bridge, rollout, and sandbox seam. It must not own provider SDK execution. |
| Tool integration | `@nebutra/mcp` | MCP host/client/server protocol seams, consent, and audit boundaries. |
| Execution capability tools | `@nebutra/forge-runtime`, `@nebutra/forge-dns-leak` | Deterministic tool-station execution surfaces. They must not own Thread/Turn/Item state, prompt generation, model/provider execution, or approval lifecycle. |
| Shared support contracts | `@nebutra/execution-policy`, `@nebutra/ai-primitives` | Single TypeScript owners for shared contracts: command permission/approval primitives and pure AI support primitives. |
| Capability DX primitives | `@nebutra/capability-kit` | Platform package outside `packages/ai` that owns suggestion-bearing capability errors, doctor/debug CLI switching, package-local tenant fallback selection (`requireCapabilityTenant`), and `.nebutra/debug/<capability>.jsonl` helpers (`@nebutra/capability-kit/debug`). |
| Media & creative surfaces | `@nebutra/reel`, `@nebutra/atelier-canvas`, `@nebutra/cinema` | Product capabilities built on injected model/store/graph ports. |
| Product orchestration | `@nebutra/startup-os`, `@nebutra/workflow-runtime` | Declarative product workflows over lower runtime/tool surfaces. |

The complete surface registry lives in `packages/ai/PACKAGE_MAP.md`. Every
`@nebutra/*` package under `packages/ai` must declare `nebutra.featureId` and
`nebutra.surface` in `package.json`.

## Consolidation Rules

1. Do not merge packages across surfaces. A runtime grammar package and a
   deterministic tool package have different owners even when both are small.
2. If two packages in the same surface own the same fact or public concept,
   choose one owner and move the other behind a subpath export or delete it.
3. Shared facts used by multiple capability families must live in a
   `support-contract` package. Do not duplicate those types in each capability.
4. Command permission and shell approval defaults belong to
   `@nebutra/execution-policy`. Runtime packages decide when to ask a human;
   policy packages evaluate the shared rules.
5. Pure AI support primitives belong to `@nebutra/ai-primitives`: `sha256`,
   numeric `clamp`, policy-parameterized cosine similarity, tenant/source
   scoped-key derivation, and cheap token estimates.
6. Capability package tenant fallback selection (`requireCapabilityTenant`)
   belongs to `@nebutra/capability-kit`; `@nebutra/tenant` owns request-scoped
   tenant context, tenant resolution, and DB/RLS isolation. `@nebutra/agent-runtime`
   retains runtime-local tenant admission validation at channel/invocation seams.
7. Runtime tool dispatch belongs to `@nebutra/agent-runtime` as
   `RuntimeToolRegistry`.

## Import Rules

- New model execution code imports from `@nebutra/agents`. The local
  `@nebutra/llm-gateway` and `@nebutra/provider-registry` experiments have been
  retired; route through `@nebutra/agents` and the production gateway instead.
- `@nebutra/ai-providers` must remain metadata only and dependency-light.
- `@nebutra/agent-runtime` may bridge to MCP/tool contracts, but model calls
  stay injected or delegated to `@nebutra/agents`.
- AI packages must not hand-roll local `.nebutra/debug` JSONL file IO; use
  `@nebutra/capability-kit/debug` if debug logging is needed.
- Product capability packages should not own billing deduction, gateway auth, or
  provider-key selection.

## Validation

Run the cross-package boundary test after changing package exports, dependency
edges, provider routing, or package status metadata:

```bash
pnpm exec vitest run tests/architecture/ai-package-governance.test.ts
```

Run the touched package's own tests/typecheck next. Do not update generated
`dist/` output by hand.
