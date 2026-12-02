# @nebutra/mcp

## 5.0.0

### Minor Changes

- Overhaul the Nebutra Sailor CLI ecosystem (`nebutra`, `create-sailor`, `@nebutra/ui/agent`, `@nebutra/mcp`):
  - Back `@nebutra/ui/agent` and `nebutra ui search|component|validate|migrate` directly from `@nebutra/ui/catalog` with zero-config outside-monorepo execution and rebrand-safe URLs.
  - Implement `nebutra studio pull --latest`, `nebutra theme apply <id>`, `nebutra doctor --json` Studio preset reporting, recursive `nebutra schema` subcommand introspection, `ui` shell completions, and `studio_list` in `@nebutra/mcp`.
  - Fix `nebutra generate`, `brand`, `i18n`, `ai`, `secrets`, `dev`, `test`, `link`, and `unlink` drift, and target Node.js 22.
  - Sync `create-sailor` governance lints, `packages/platform/db` Prisma seed target, compliance placeholder interpolation, local template swaps, and Studio URL/JSON `--preset` support.

### Patch Changes

- [`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Relicense to Apache-2.0. Every package now declares `"license": "Apache-2.0"` and ships the Apache-2.0 LICENSE text (previously MIT). `create-sailor` writes an Apache-2.0 LICENSE and a NOTICE into each generated project and prints `Skip to production.` in its banner. See ADR 2026-10-16 apache-2-relicense.

- [#804](https://github.com/Nebutra/Nebutra-Sailor/pull/804) [`cd7d2f6`](https://github.com/Nebutra/Nebutra-Sailor/commit/cd7d2f6c862ef2d8d7098807a714c91a362a6fbd) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Require MCP SDK 1.32.0 so published consumers receive the session-isolation and
  request-validation security fixes as well as workspace consumers.
- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3), [`58e1d5a`](https://github.com/Nebutra/Nebutra-Sailor/commit/58e1d5ae82d0ef642dec7244959ff70a549a06d4), [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0), [`685f4d0`](https://github.com/Nebutra/Nebutra-Sailor/commit/685f4d071e767b72f02819487e83843e1b493ee0), [`8057efc`](https://github.com/Nebutra/Nebutra-Sailor/commit/8057efcad270614dea958d45e96a0ff3754acb99), [`a6e0bc9`](https://github.com/Nebutra/Nebutra-Sailor/commit/a6e0bc9425bbd742714b50735b67b5318e1640d1), [`239944d`](https://github.com/Nebutra/Nebutra-Sailor/commit/239944d87ed9cba831384daa15f1df5fc06421fa), [`7bf8981`](https://github.com/Nebutra/Nebutra-Sailor/commit/7bf898129104dfede89c6fd870c593c07e5f7065), [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f), [`0bfb375`](https://github.com/Nebutra/Nebutra-Sailor/commit/0bfb3758e41f23e4db5314c0785150655db44030)]:
  - @nebutra/brand@5.0.0
  - @nebutra/capability-kit@5.0.0
  - @nebutra/errors@5.0.0
  - @nebutra/event-log@5.0.0
  - @nebutra/tokens@5.0.0
  - @nebutra/trace-store@5.0.0
  - @nebutra/ui@5.0.0

## 4.0.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/ui@4.0.1
  - @nebutra/capability-kit@4.0.1
  - @nebutra/errors@4.0.1
  - @nebutra/event-log@4.0.1
  - @nebutra/trace-store@4.0.1

## 4.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/capability-kit@4.0.0
  - @nebutra/errors@4.0.0
  - @nebutra/event-log@4.0.0
  - @nebutra/trace-store@4.0.0
  - @nebutra/ui@4.0.0

## 3.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/capability-kit@3.0.0
  - @nebutra/errors@3.0.0
  - @nebutra/event-log@3.0.0
  - @nebutra/trace-store@3.0.0
  - @nebutra/ui@3.0.0

## 2.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/ui@2.0.0
  - @nebutra/capability-kit@2.0.0
  - @nebutra/errors@2.0.0
  - @nebutra/event-log@2.0.0
  - @nebutra/trace-store@2.0.0

## 0.1.3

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
  - @nebutra/event-log@0.1.2
  - @nebutra/ui@0.2.2
  - @nebutra/capability-kit@0.2.2
  - @nebutra/errors@0.1.2
  - @nebutra/trace-store@0.1.2

## 0.1.2

### Patch Changes

- Publish registry package metadata under the MIT license.

- Updated dependencies []:
  - @nebutra/capability-kit@0.2.1
  - @nebutra/errors@0.1.1
  - @nebutra/event-log@0.1.1
  - @nebutra/trace-store@0.1.1

## 0.1.1

### Patch Changes

- [`5d3d7e6`](https://github.com/Nebutra/Nebutra-Sailor/commit/5d3d7e6c59cae5aa242bb988b75a9888cfd0db39) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Harden production-readiness seams for published platform packages.
  - Billing entitlement checks now account for pending requested usage before allowing quota-bound operations.
  - Tenant JWT resolution now supports bearer-token extraction and typed request-compatible resolver inputs.
  - Permissions OpenFGA support now targets store-scoped REST endpoints with auth token support and fail-closed checks.
  - Queue QStash support now exposes an injectable dead-letter fetcher seam without assuming unstable provider SDK APIs.
  - Webhooks custom delivery now supports injectable dead-letter storage so exhausted deliveries can be persisted outside process memory.
  - Notifications direct delivery now supports bounded retry attempts with delivery-attempt telemetry hooks.
  - MCP context server primitives now expose a usable registry and plan-aware tool execution seam instead of a placeholder-only server.
