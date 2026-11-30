# agent-runtime — Capability Map

> Codename: `agent-runtime`. Multi-tenant TS runtime grammar (`@nebutra/agent-runtime`)
> with fail-closed external-sandbox delegation (`ExternalSandbox`).
> Source identity is conversation-only; nothing here leaks a brand.

## Decision legend

- **SKIP** — Sailor already has an equivalent. Reuse, do not rebuild.
- **WRAP** — Sailor has the primitive; add a domain module that calls it.
- **PORT** — genuinely differentiated/absent; re-express in Sailor grammar
  (multi-tenant TS), three-level staging isolation before landing.

---

## Runtime grammar — what lands in this repo

| # | Capability (source subsystem) | Verdict | Sailor anchor (reuse) | Action |
|---|---|---|---|---|
| 1 | Multi-tenancy | **SKIP** | `@nebutra/tenant` (`runWithTenant`, `withRls`) | thread tenant ctx through; nothing built |
| 2 | DB / pgvector infra | **SKIP** | `@nebutra/db` (`getTenantDb`), pgvector ready | back trace/state on this |
| 3 | Gateway host | **SKIP** | `backends/gateway` `routes/agents` | extend existing route, no new service |
| 4 | LLM provider / routing / fallback / telemetry | **SKIP** | `@nebutra/agents` (`runWithFallback`, `configure`, `VercelAIAgent`, Langfuse) | reuse; do not re-port model-provider crate |
| 5 | App-server protocol (`app-server-protocol`, transport) | **WRAP** | `@nebutra/agent-runtime` | re-express JSON-RPC method registry + **serialization-scope → tenant/thread scope** + server-initiated approval RPC + event-stream notifications over WS/SSE |
| 6 | Thread / Turn / Item model + event lifecycle | **WRAP** | `@nebutra/agent-runtime` | discriminated-union item taxonomy, `started/updated/completed/failed` SM, per-turn config snapshot+override |
| 7 | Rollout / session trace (event-sourced) | **WRAP** | `@nebutra/audit` providers + `@nebutra/db` | append-only typed log + replay-to-state + first-class **compaction marker** + per-item durability/sanitization policy; tenant-scoped table (not jsonl) |
| 8 | Approval & sandbox **policy** layer | **WRAP** | `@nebutra/permissions` (CASL, in-process only — OpenFGA deleted per ADR 2026-09-24) | two-axis model (approval tier × capability policy), `Decision`/`ReviewDecision` enums, execpolicy-as-data, declarative writable-roots. Policy only — enforcement is the boundary |
| 9 | Tool / MCP abstraction | **WRAP** | `@nebutra/mcp` (`mcpClient`, `serverRegistry`, middleware) | activate; `ToolDefinition` + Responses-API tool union + deferred discovery; registry→router→orchestrator w/ hooks; MCP-as-adapter behind uniform tool iface |
| 10 | Durable / resumable turn | **WRAP** | `@nebutra/queue` (`defineQueueJob`) | durable-turn job + state store on top of replay model |
| 11 | **Sandboxed untrusted-code execution** | **PORT (seam)** | `ExternalSandbox` + `createHttpSandbox` | Seam + fail-closed `REFUSING_SANDBOX` in Sailor; enforcement lives in an external isolator |

### Build status (honest ledger)

- **Done (built + tested):** #5 contract types, #6 model, #7 rollout
  model+replay (in-mem ref store only), #8 policy, #9 tool/MCP abstraction,
  #11 **seam** + fail-closed default (`REFUSING_SANDBOX`, `createHttpSandbox`,
  `registerCommandExecTool`), **plus the agent loop runner** (`runTurn` —
  model→tool→approval→rollout, bounded, single-threaded, resumable by replay).
- **Done (built + tested, runtime closure):** #10 durable/resumable turn
  (`createDurableTurn`), protocol dispatcher (`ProtocolDispatcher`,
  per-scope serialization — WS/SSE socket adapter still out of scope), MCP
  activation (`activateMcpTools` via injectable catalog port), production
  tenant-scoped rollout store (`PersistentRolloutStore` via injectable
  persistence port).
- **Done (live wiring):** gateway route `POST /api/v1/agent-runtime/turns`
  — tenant-scoped `runTurn` streamed over SSE, behind `requireAuth` +
  off-by-default `agent-runtime-demo` flag; `ModelInvoker` bridges
  `@nebutra/agents`.
- **Done (adapters + durable store):** `@nebutra/agent-runtime/adapters/*`
  (`mcp-catalog`, `dispatcher-sse`, `prisma-rollout`); `AgentRolloutLine`
  Prisma model + ADR 2026-05-19; gateway store env-gated
  (`AGENT_ROLLOUT_DURABLE=1` → Postgres, default in-memory).
- **Optional (product UI):** rich HITL surface beyond the API bridge.

---

## The one governance fork (item #11)

Untrusted exec never runs in the multi-tenant web process. `@nebutra/agent-runtime`
holds **policy + delegation seam** (`ExternalSandbox`) only, defaulting fail-closed
to `REFUSING_SANDBOX`.
