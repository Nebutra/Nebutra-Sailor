# @nebutra/ui

## 5.0.0

### Minor Changes

- [#826](https://github.com/Nebutra/Nebutra-Sailor/pull/826) [`8057efc`](https://github.com/Nebutra/Nebutra-Sailor/commit/8057efcad270614dea958d45e96a0ff3754acb99) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Toggle now follows the active design language action colour when on (default,
  blue and cyan), with the thumb on --primary-foreground; success, warning and
  error stay opt-in status colours.

  Badge radius is declared per design language instead of falling back to a pill:
  a language that does not declare one follows its chip step. Linear, Factory,
  Notion and Stripe badges are no longer pills.

  Add playgrounds, state matrices and API tables for 28 more components, with
  JSDoc on their parts. Fix the disabled state of MenubarTrigger, the click
  override on ToggleGroup and Collapsible, the unselected border and disabled
  state of RadioGroupCard, the keyboard focus ring on Resizable and Scroller,
  the vertical Resizable handle, and the end-side margin in CheckboxGroup.

- [#839](https://github.com/Nebutra/Nebutra-Sailor/pull/839) [`7bf8981`](https://github.com/Nebutra/Nebutra-Sailor/commit/7bf898129104dfede89c6fd870c593c07e5f7065) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Mirror the component library for right-to-left. Physical direction classes
  (ml/mr, pl/pr, left/right, text-left/right, border-l/r, rounded-l/r) are now
  logical (ms/me, ps/pe, start/end, text-start/end, border-s/e, rounded-s/e), a
  new `lint-logical-direction` guard keeps them that way, and the keyboard,
  arrow and drag behaviour of Scroller, Resizable, Tabs, ToggleGroup, Slider,
  Breadcrumb, Pagination, Calendar and the menu family follows `dir`.

  Sheet accepts `side="start"` and `side="end"` next to `left` and `right`.
  DropdownMenu and ContextMenu take a `dir` prop. CommandDialog takes `title`
  and `description`. Stepper and InputOTP gain an `error` state, Pagination a
  `linkLabel`.

  HoverCard now opens on keyboard focus, closes on blur and Escape, toggles on
  touch, and takes a controlled `open`. It also accepts the logical sides
  `inline-start` and `inline-end`.

  Drawer overlay and content sit on the same layer tokens as Sheet and Dialog,
  and DrawerHeader aligns by direction.

  Button `outline` and `ghost` set their own text colour, so they stay legible in
  a dark pane inside a light document (the HoverCard triggers in the Split
  preview were nearly invisible).

  Visible in left-to-right too: ContextMenu and Menubar submenus open towards
  the inline end by default, and Calendar reads the document direction.

- [#809](https://github.com/Nebutra/Nebutra-Sailor/pull/809) [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Unify the design system's surface language around one 2026 contract. Static
  borders are hairlines (`border-hairline`, `shadow-border`) and a language's ink
  outline is opt-in through `--border-strong`; the radius ladder is control 8 /
  card 12 / chip 6; keyboard focus is one 2px ring with a 2px offset that keeps
  the control's corner; every interactive control transitions specific
  properties on the micro duration, with pressed feedback on buttons.

  Popover, menu, select, navigation menu, tooltip and command surfaces now share
  the card radius and the overlay shadow-border instead of a solid border plus a
  heavy shadow. Selected states use fills instead of solid ink blocks.

- Overhaul the Nebutra Sailor CLI ecosystem (`nebutra`, `create-sailor`, `@nebutra/ui/agent`, `@nebutra/mcp`):
  - Back `@nebutra/ui/agent` and `nebutra ui search|component|validate|migrate` directly from `@nebutra/ui/catalog` with zero-config outside-monorepo execution and rebrand-safe URLs.
  - Implement `nebutra studio pull --latest`, `nebutra theme apply <id>`, `nebutra doctor --json` Studio preset reporting, recursive `nebutra schema` subcommand introspection, `ui` shell completions, and `studio_list` in `@nebutra/mcp`.
  - Fix `nebutra generate`, `brand`, `i18n`, `ai`, `secrets`, `dev`, `test`, `link`, and `unlink` drift, and target Node.js 22.
  - Sync `create-sailor` governance lints, `packages/platform/db` Prisma seed target, compliance placeholder interpolation, local template swaps, and Studio URL/JSON `--preset` support.

### Patch Changes

- [`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Relicense to Apache-2.0. Every package now declares `"license": "Apache-2.0"` and ships the Apache-2.0 LICENSE text (previously MIT). `create-sailor` writes an Apache-2.0 LICENSE and a NOTICE into each generated project and prints `Skip to production.` in its banner. See ADR 2026-10-16 apache-2-relicense.

- [#841](https://github.com/Nebutra/Nebutra-Sailor/pull/841) [`58e1d5a`](https://github.com/Nebutra/Nebutra-Sailor/commit/58e1d5ae82d0ef642dec7244959ff70a549a06d4) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Upgrade `better-auth` and `@better-auth/core` to 1.7.14, which clears GHSA-965c-763c-88jm (critical), GHSA-q84f-53jg-9ppm and GHSA-r4xp-prcw-77qf (high). Generic OAuth callbacks moved from `/api/auth/oauth2/callback/:id` to `/api/auth/callback/:id`: register `/api/auth/callback/feishu` with Feishu before enabling it, and re-run `scripts/register-admin-oidc-client.ts` for the dormant admin SSO client. Google and GitHub sign-in already used the new path.

  Stacking is chosen by role everywhere: every Tailwind `z-50`-and-above utility in apps and packages now names a `--layer-*` role (or a local `z-10`/`z-20`), and `lint-z-index` catches that spelling from now on. `Avatar` groups stack with a local `isolate` context instead of `z-10`…`z-60`.

- [#806](https://github.com/Nebutra/Nebutra-Sailor/pull/806) [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Document the component APIs used by the design site, including compound parts
  and the customized toast facade. Preserve form control geometry on keyboard
  focus by removing the global border radius override while retaining the focus
  outline.

  Add a shared portal container scope so popovers, tooltips, menus, selects,
  comboboxes, and dialogs inherit the theme of their preview pane in Split mode.
  Complete the design site's interactive playgrounds and state matrices, including
  contained horizontal scrolling on small screens.

- [#841](https://github.com/Nebutra/Nebutra-Sailor/pull/841) [`239944d`](https://github.com/Nebutra/Nebutra-Sailor/commit/239944d87ed9cba831384daa15f1df5fc06421fa) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Tooltip, Popover, Select, Combobox and HoverCard popups now follow the reading
  direction of their trigger. They render in a portal outside the `dir="rtl"`
  subtree, so the positioner used to resolve `inline-start`, `inline-end` and
  `align="start" | "end"` against left-to-right and the popup text reverted to
  left-to-right. Each popup now measures the `dir` around its trigger (else the
  nearest Base UI `DirectionProvider`), hands it to Base UI and sets it on the
  positioner.

  Tooltip and Popover take a `dir` prop like DropdownMenu does, Select takes one
  on the compound form, and `TooltipContent` accepts the logical sides
  `inline-start` and `inline-end`. Left-to-right pages render the same as before.

- [#804](https://github.com/Nebutra/Nebutra-Sailor/pull/804) [`0bfb375`](https://github.com/Nebutra/Nebutra-Sailor/commit/0bfb3758e41f23e4db5314c0785150655db44030) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Refresh the UI package's Storybook development toolchain to the patched 8.6.19
  v8 release. The workspace also updates OpenNext Cloudflare and Vitest for
  development security advisories; runtime behavior is unchanged.
- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3), [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0), [`685f4d0`](https://github.com/Nebutra/Nebutra-Sailor/commit/685f4d071e767b72f02819487e83843e1b493ee0), [`8057efc`](https://github.com/Nebutra/Nebutra-Sailor/commit/8057efcad270614dea958d45e96a0ff3754acb99), [`a6e0bc9`](https://github.com/Nebutra/Nebutra-Sailor/commit/a6e0bc9425bbd742714b50735b67b5318e1640d1), [`7bf8981`](https://github.com/Nebutra/Nebutra-Sailor/commit/7bf898129104dfede89c6fd870c593c07e5f7065), [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f)]:
  - @nebutra/brand@5.0.0
  - @nebutra/graph-model@5.0.0
  - @nebutra/icons@5.0.0
  - @nebutra/tokens@5.0.0

## 4.0.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@4.0.1
  - @nebutra/brand@4.0.1
  - @nebutra/graph-model@4.0.1
  - @nebutra/icons@4.0.1

## 4.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@4.0.0
  - @nebutra/graph-model@4.0.0
  - @nebutra/icons@4.0.0
  - @nebutra/tokens@4.0.0

## 3.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@3.0.0
  - @nebutra/graph-model@3.0.0
  - @nebutra/icons@3.0.0
  - @nebutra/tokens@3.0.0

## 2.0.0

### Patch Changes

- Updated dependencies [[`6162a58`](https://github.com/Nebutra/Nebutra-Sailor/commit/6162a585df12b3cd924092d2db15e61f6af2f61e)]:
  - @nebutra/brand@2.0.0
  - @nebutra/graph-model@2.0.0
  - @nebutra/icons@2.0.0
  - @nebutra/tokens@2.0.0

## 0.2.2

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
  - @nebutra/brand@0.1.2
  - @nebutra/icons@0.1.2
  - @nebutra/tokens@0.1.2
  - @nebutra/graph-model@0.2.2

## 0.2.1

### Patch Changes

- Publish registry package metadata under the MIT license.

- Updated dependencies []:
  - @nebutra/brand@0.1.1
  - @nebutra/graph-model@0.2.1
  - @nebutra/icons@0.1.1
  - @nebutra/tokens@0.1.1

## 0.2.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [[`d0b0e62`](https://github.com/Nebutra/Nebutra-Sailor/commit/d0b0e623a322e35f9ce2ae8d117e803b803b5e0b)]:
  - @nebutra/graph-model@0.2.0
