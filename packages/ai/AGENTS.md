# AGENTS.md — packages/ai

Parent execution contract for Nebutra AI packages.

## Layering

`packages/ai` holds only the minimal generic AI base:

| Role | Canonical package | Boundary |
| --- | --- | --- |
| Model execution runtime | `@nebutra/agents` | The canonical model-execution runtime. It owns Vercel AI SDK integration, provider selection, fallback, embeddings, and observability hooks. |
| Provider metadata | `@nebutra/ai-providers` | Metadata only. It owns provider IDs, categories, status flags, env-var requirements, and scaffolding templates. Do not add runtime SDK calls here. |
| Tool protocol | `@nebutra/mcp` | MCP host/client/server protocol seams, consent, and audit boundaries. |
| Public API gateway | `backends/gateway` + `@nebutra/gateway-core` | External `sk-sailor-*` auth, tenant usage metering, upstream pool routing, and response accounting. |

The complete surface registry lives in `packages/ai/PACKAGE_MAP.md`. Every
`@nebutra/*` package under `packages/ai` must declare `nebutra.featureId` and
`nebutra.surface` in `package.json`.

## Consolidation Rules

1. Do not add speculative vertical AI packages or mock provider stubs under `packages/ai`.
2. Model execution lives in `@nebutra/agents`; provider metadata lives in `@nebutra/ai-providers`; MCP tooling lives in `@nebutra/mcp`.
3. Product-specific AI orchestration belongs inside that product's app or gateway module, not as an uncalled workspace package.

## Import Rules

- New model execution code imports from `@nebutra/agents`.
- `@nebutra/ai-providers` must remain metadata only and dependency-light.
- `@nebutra/mcp` must stay decoupled from vertical app code.

## Validation

```bash
pnpm exec vitest run tests/architecture/ai-package-governance.test.ts
```
