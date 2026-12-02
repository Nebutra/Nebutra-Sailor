# packages/ai Package Map

`packages/ai` is governed by package surface, not by implementation fashion or
upstream project names. The `nebutra.surface` field in each `package.json` is
the machine-readable source of truth; this file is the human map.

> **90-Day Focus & Scope Freeze (2026-12-03 → 2027-03-03):** Active investment in
> `packages/ai` is concentrated on the Sailor production-harness core
> (`@nebutra/agents`, `@nebutra/ai-providers`, `@nebutra/mcp`, and
> `@nebutra/agent-runtime`). Experimental `labs` surfaces (`generation-capability`,
> `media-graph`, `creative-surface`, `product-orchestration`, `play-product`,
> `ecosystem-product`, and Forge tool-station capabilities) are **frozen for new
> features** during this window — bug/security fixes only, no new apps or
> domain packages.

## Surface Families

| Surface | Packages | Rule |
| --- | --- | --- |
| `model-runtime` | `@nebutra/agents` | Owns model execution helpers and provider SDK integration. Other packages inject it or call it through explicit adapters. |
| `provider-metadata` | `@nebutra/ai-providers` | Metadata only. No runtime SDK calls. |
| `agent-runtime` | `@nebutra/agent-runtime` | Owns Thread/Turn/Item, policy, approval, pause/resume, rollout, and runtime grammar. No concrete execution or generation package imports. |
| `tool-protocol` | `@nebutra/mcp` | Owns MCP host/client/server protocol seams. |
| `tool-registry` | `@nebutra/tool-registry` | Owns SKILL.md parsing, discovery, validation, and progressive loading. |
| `execution-router` | `@nebutra/sandbox-runtime` | Owns sandbox provider routing and execution isolation. |
| `execution-capability` | `@nebutra/browser-control`, `@nebutra/code-execution`, `@nebutra/document-pipeline`, `@nebutra/forge-runtime`, `@nebutra/forge-dns-leak` | Tool-shaped execution abilities. No runtime state or model ownership. Forge owns tool-station registry/invoke + dual-surface page models. |
| `generation-capability` | `@nebutra/image-pipeline`, `@nebutra/video-pipeline`, `@nebutra/audio-pipeline`, `@nebutra/voice-realtime`, `@nebutra/3d-pipeline` | BrandContext-first media abilities. No runtime state or model ownership. |
| `support-contract` | `@nebutra/generation-context`, `@nebutra/execution-policy`, `@nebutra/local-embedding`, `@nebutra/ai-primitives`, `@nebutra/ecosystem-safety` | Shared typed contracts used across runtime, persistence, semantic-index, ecosystem, and capability packages. Must stay dependency-light. |
| `persistence` | `@nebutra/content-store`, `@nebutra/event-log` | File truth, frontmatter/chunking helpers, indexing, immutable event history, rollback, and branch state. |
| `semantic-index` | `@nebutra/code-index`, `@nebutra/knowledge-rag`, `@nebutra/knowledge-graph` | Retrieval/indexing and graph substrate grammar over injected embedding/vector/search/graph ports. |
| `knowledge-product` | `@nebutra/knowledge-base` | Company cognition over connector sync state, four memory classes, entity/relation graph, citations, and explainable search. |
| `media-graph` | `@nebutra/reel` | Typed media graph, storyboard shot/scene/plan primitives, IO envelope, and graph persistence. |
| `creative-surface` | `@nebutra/atelier-canvas` | Canvas/scene editing surface over lower graph/storage primitives. |
| `product-orchestration` | `@nebutra/cinema`, `@nebutra/play-loader`, `@nebutra/startup-os`, `@nebutra/workflow-runtime` | Declarative product workflows over lower runtime/tool/media surfaces. |
| `play-product` | `@nebutra/brand-genesis`, `@nebutra/landing-builder`, `@nebutra/outreach-engine`, `@nebutra/support-deflector` | Complete user-story Plays that compose lower capabilities. Owns orchestration and SKILL.md assets, not primitive generation. |
| `ecosystem-product` | `@nebutra/time-machine`, `@nebutra/idea-plaza`, `@nebutra/founder-cemetery`, `@nebutra/cofounder-match`, `@nebutra/play-marketplace` | Network-effect product surfaces over lower persistence, knowledge, and Play primitives. Owns explicit opt-in workflows, lineage, annotations, marketplace records, and consent gates. |

## Consolidation Rules

1. Do not merge packages across surfaces. A runtime package and a capability
   package have different owners even when their code is small.
2. Merge or demote packages when two packages in the same surface own the same
   fact or public concept. One owner wins; the loser becomes a subpath export or
   is deleted.
3. Shared facts become `support-contract` packages only when at least two
   capability families need them. `@nebutra/generation-context` is the current
   example: it owns `BrandContext` so media packages do not drift.
4. Capability packages expose deterministic APIs, doctors, debug logs, examples,
   and adapter ports. They do not own prompts, agents, provider routing,
   tenant billing, approval lifecycle, or runtime state.
5. Cross-capability DX primitives live in the platform package
   `@nebutra/capability-kit`: capability errors, doctor/debug CLI dispatch, and
   `.nebutra/debug/<capability>.jsonl` storage. AI packages depend on it instead
   of each owning a local path, append, or tail-read copy. Package-specific
   `readXDebug` compatibility wrappers may exist only as thin delegates.
6. Capability tenant fallback selection lives in `@nebutra/capability-kit`.
   This is only the local primitive for explicit request `tenantId` vs
   constructor/open default `tenantId`. `@nebutra/tenant` remains the owner for
   request-scoped tenant context, tenant resolution strategies, database/RLS
   isolation, and identity-facing tenancy contracts.
7. Media storyboards are owned by `@nebutra/reel/storyboard`. Generation
   packages such as `@nebutra/video-pipeline` consume those types instead of
   maintaining parallel scene/plan contracts.
8. Command permission matching and shell approval defaults are owned by
   `@nebutra/execution-policy`. Runtime packages own approval lifecycle;
   execution packages only evaluate the shared rules.
9. File-truth frontmatter and paragraph chunking are owned by
   `@nebutra/content-store`. Parser packages such as
   `@nebutra/document-pipeline` consume those helpers instead of maintaining
   parallel Markdown frontmatter semantics.
10. Deterministic zero-config embeddings are owned by
    `@nebutra/local-embedding`. `@nebutra/content-store` and
    `@nebutra/knowledge-rag` may configure dimensions, but the hashing/token
    semantics stay single-owner.
11. Pure AI support primitives are owned by `@nebutra/ai-primitives`:
    deterministic `sha256`, numeric `clamp`, policy-parameterized cosine
    similarity, tenant/source scoped-key derivation, and cheap token estimates.
    Domain packages keep their branded types, public wrappers, and fail-loud
    error classes; they must not redefine the underlying pure helpers.
12. Public-disclosure sensitive-field scanning is owned by
    `@nebutra/ecosystem-safety`. Plaza and Cemetery may own their publication
    state machines, but they must not define local email/secret regexes or
    parallel PII scanner types.
13. SKILL.md parsing is owned by `@nebutra/tool-registry`. `@nebutra/play-loader`
    extends the parsed document into Play DAG fields and must not parse
    frontmatter independently.
14. `@nebutra/agent-runtime` owns `RuntimeToolRegistry` for in-memory dispatch
    only. That dispatcher is not the SKILL.md package registry and should not be
    merged with `@nebutra/tool-registry`.
15. `@nebutra/knowledge-base` owns company cognition, not retrieval mechanics.
    It consumes `@nebutra/knowledge-rag`, `@nebutra/content-store`, and
    `@nebutra/document-pipeline` instead of defining local chunk/embed/vector
    primitives. Deterministic graph/entity-edge derivation belongs to
    `@nebutra/knowledge-graph`; `knowledge-base` may project those edges into
    product-facing entities, relations, citations, and explanations.
16. Play product packages such as `@nebutra/brand-genesis`,
    `@nebutra/landing-builder`, `@nebutra/outreach-engine`, and
    `@nebutra/support-deflector` may orchestrate lower capabilities and write
    SKILL.md Plays. They must not define new media providers, agent-loop state
    machines, BrandContext schemas, channel transports, sender credentials,
    deploy credentials, or parser primitives.
17. Ecosystem product packages may project lower-layer data into public,
    network-effect, or marketplace workflows. They must not redefine event-log,
    content-store, SKILL.md parsing, auth, billing, chat transport, public
    registry transport, or global moderation systems.
18. Plaza publish levels and Cemetery publish levels are intentionally separate:
    Plaza levels describe fork visibility depth (`surface`, `detail`,
    `cloneable`), while Cemetery levels describe memorial audience and
    permanence (`private`, `community`, `public`). Cofounder Match mutual
    interest is a separate bilateral consent gate. Do not merge these into a
    generic publication or consent enum for neatness alone.
19. Legacy experiments may remain only while marked WIP and blocked from new
   production consumers by architecture tests.
