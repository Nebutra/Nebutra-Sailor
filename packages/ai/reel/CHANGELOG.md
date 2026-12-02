# @nebutra/reel

## 5.0.0

### Patch Changes

- [`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Relicense to Apache-2.0. Every package now declares `"license": "Apache-2.0"` and ships the Apache-2.0 LICENSE text (previously MIT). `create-sailor` writes an Apache-2.0 LICENSE and a NOTICE into each generated project and prints `Skip to production.` in its banner. See ADR 2026-10-16 apache-2-relicense.

- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3), [`58e1d5a`](https://github.com/Nebutra/Nebutra-Sailor/commit/58e1d5ae82d0ef642dec7244959ff70a549a06d4), [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0), [`8057efc`](https://github.com/Nebutra/Nebutra-Sailor/commit/8057efcad270614dea958d45e96a0ff3754acb99), [`239944d`](https://github.com/Nebutra/Nebutra-Sailor/commit/239944d87ed9cba831384daa15f1df5fc06421fa), [`7bf8981`](https://github.com/Nebutra/Nebutra-Sailor/commit/7bf898129104dfede89c6fd870c593c07e5f7065), [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f), [`0bfb375`](https://github.com/Nebutra/Nebutra-Sailor/commit/0bfb3758e41f23e4db5314c0785150655db44030)]:
  - @nebutra/agents@5.0.0
  - @nebutra/graph-model@5.0.0
  - @nebutra/icons@5.0.0
  - @nebutra/logger@5.0.0
  - @nebutra/tenant-store@5.0.0
  - @nebutra/ui@5.0.0

## 4.0.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/ui@4.0.1
  - @nebutra/agents@4.0.1
  - @nebutra/graph-model@4.0.1
  - @nebutra/icons@4.0.1
  - @nebutra/logger@4.0.1
  - @nebutra/tenant-store@4.0.1

## 4.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/agents@4.0.0
  - @nebutra/graph-model@4.0.0
  - @nebutra/icons@4.0.0
  - @nebutra/logger@4.0.0
  - @nebutra/tenant-store@4.0.0
  - @nebutra/ui@4.0.0

## 3.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/agents@3.0.0
  - @nebutra/graph-model@3.0.0
  - @nebutra/icons@3.0.0
  - @nebutra/logger@3.0.0
  - @nebutra/tenant-store@3.0.0
  - @nebutra/ui@3.0.0

## 2.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/ui@2.0.0
  - @nebutra/agents@2.0.0
  - @nebutra/graph-model@2.0.0
  - @nebutra/icons@2.0.0
  - @nebutra/logger@2.0.0
  - @nebutra/tenant-store@2.0.0

## 1.0.2

### Patch Changes

- Ship the MIT LICENSE file these packages have always declared but never included.

  Every one of these declares `"license": "MIT"` in its manifest, and npm shows
  that on the registry page — but the tarball carried no licence text at all.
  MIT's own terms require the notice to accompany "all copies or substantial
  portions of the Software", so a consumer vendoring one of these packages had
  nothing to comply with.

  No code changes. This is the licence text only, published so the tarballs
  match what the manifests have been claiming.

  `tests/architecture/release-surface.test.ts` now asserts the LICENSE _file_
  exists and is MIT, not just the manifest _field_ — the field-only check is how
  this went unnoticed, and is also how `create-sailor` shipped the full AGPL-3.0
  text under an MIT declaration for its entire published history.

- Updated dependencies []:
  - @nebutra/agents@1.1.2
  - @nebutra/icons@0.1.2
  - @nebutra/ui@0.2.2
  - @nebutra/graph-model@0.2.2
  - @nebutra/logger@0.1.2
  - @nebutra/tenant-store@0.2.2

## 1.0.1

### Patch Changes

- Publish registry package metadata under the MIT license.

- Updated dependencies []:
  - @nebutra/agents@1.1.1
  - @nebutra/graph-model@0.2.1
  - @nebutra/icons@0.1.1
  - @nebutra/logger@0.1.1
  - @nebutra/tenant-store@0.2.1
  - @nebutra/ui@0.2.1

## 1.0.0

### Minor Changes

- [`d0b0e62`](https://github.com/Nebutra/Nebutra-Sailor/commit/d0b0e623a322e35f9ce2ae8d117e803b803b5e0b) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Dependency-direction governance: generic UI no longer depends on a feature.
  - **New `@nebutra/graph-model`**: neutral structural DAG contract
    (`GraphNode`/`GraphEdge`/`Graph` + `inboundEdges`/`hasCycleFrom`/
    `wouldCreateCycle`).
  - **`@nebutra/ui` `NodeGraphCanvas` is now generic** over `graph-model`;
    domain bits (`edgeIdentity`, `makeEdge`, `renderNode`) are injected props.
    It no longer depends on `@nebutra/reel`. **Breaking for direct consumers**:
    use `<ReelCanvas>` from the new `@nebutra/reel-canvas` for the reel-bound
    editor.
  - **New `@nebutra/reel/canvas` subpath**: composition layer binding the
    generic editor to reel (depends on `@nebutra/ui` + `@nebutra/reel`).
  - **`@nebutra/reel`**: `ReelNode`/`ReelEdge` now extend the generic types;
    `inboundEdges`/`hasCycleFrom` delegate to graph-model with unchanged
    signatures — public contract preserved (25/25 reel tests green).

  Dependency direction is now always specific → generic. See
  `docs/capabilities/canvas/ANTI_PATTERNS.md` §7.

- [`4f5687f`](https://github.com/Nebutra/Nebutra-Sailor/commit/4f5687fd3fc55529486d6356e010bcaeffe131c8) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Add the Reel node-graph + storyboard generative-media capability.
  - `@nebutra/reel`: new package — a typed node+edge graph with the absorbed
    **NODE_IO_ENVELOPE v1.0** contract kept exactly (versioned, type-erased
    inter-node payload), pull-based input resolution, cycle detection, and a
    tenant-scoped `ReelGraphStore`. Sibling of `@nebutra/atelier-canvas`
    (free placement) — reuses its `withCanvasLock` + persist-then-broadcast
    primitives, not its schema.
  - `@nebutra/reel/transport`: unified http-json / http-sse / ws-stream
    executor + per-model capability schema + pre-flight contract validator,
    server-side and dependency-injected.
  - `@nebutra/reel/storyboard`: script/novel/custom + table-summary split
    prompts (re-expressed; output contract preserved), numeric-tolerant shot
    identity, the result-routing scheme, and the output-history ring; split
    decoupled via an injected completion fn.
  - `@nebutra/feature-flags`: new `FLAGS.REEL_STUDIO` (off by default).

  A flag-gated `/reel` demo route in `apps/web` exercises script → shots →
  typed node graph end-to-end with the mock provider (no AI key required).

### Patch Changes

- [`34bd161`](https://github.com/Nebutra/Nebutra-Sailor/commit/34bd16140436c966896bf7a2276e8c20777c256f) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Capability absorption — codename `canvas` (clean-room, architecture-translation only).
  - **New `@nebutra/tenant-store`** (Step-0 governance): neutral lower layer —
    `withTenantLock` + `InMemoryTenantStore` + `TenantScopedStore`. `reel` and
    `atelier-canvas` now both depend on it and no longer on each other;
    duplicated store mechanics removed. `withCanvasLock`/`_resetCanvasLocks`
    kept as deprecated back-compat aliases.
  - **New `@nebutra/knowledge-rag`**: multi-tenant hybrid RAG pipeline
    (recursive chunker, zero-config local + provider embedder, in-memory +
    pgvector stores, vector+keyword hybrid, reranker, `doctor()`, agent tool).
    WRAPs `@nebutra/search` and `@nebutra/agents`.
  - **New `@nebutra/collab`**: multi-tenant Yjs CRDT sync layer
    (tenant-partitioned rooms, snapshot via `withTenantLock`, pluggable
    store/transport seams, `doctor()`).
  - **`@nebutra/ui`**: new `NodeGraphCanvas` — interactive `@xyflow/react`
    editor bound verbatim to the `@nebutra/reel` model; DS `Button` +
    `@nebutra/icons` + token-themed xyflow.
  - **`@nebutra/feature-flags`**: `CANVAS_DEMO` flag (off by default) for the
    `apps/web` `/demo/canvas` route.

  Multi-tenant isolation enforced throughout; zero external product source
  copied; TDD with all suites green. See `docs/capabilities/canvas/`.

- Updated dependencies [[`092a1ce`](https://github.com/Nebutra/Nebutra-Sailor/commit/092a1ce810965e2d81767642e4bad05b80df81f4), [`34bd161`](https://github.com/Nebutra/Nebutra-Sailor/commit/34bd16140436c966896bf7a2276e8c20777c256f), [`d58d691`](https://github.com/Nebutra/Nebutra-Sailor/commit/d58d691f64cda31011f488f75a5a4ae425311704), [`d0b0e62`](https://github.com/Nebutra/Nebutra-Sailor/commit/d0b0e623a322e35f9ce2ae8d117e803b803b5e0b)]:
  - @nebutra/agents@1.1.0
  - @nebutra/tenant-store@0.2.0
  - @nebutra/ui@0.2.0
  - @nebutra/graph-model@0.2.0
