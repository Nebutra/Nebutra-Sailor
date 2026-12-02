# @nebutra/tokens

## 5.0.0

### Minor Changes

- [#809](https://github.com/Nebutra/Nebutra-Sailor/pull/809) [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Unify the design system's surface language around one 2026 contract. Static
  borders are hairlines (`border-hairline`, `shadow-border`) and a language's ink
  outline is opt-in through `--border-strong`; the radius ladder is control 8 /
  card 12 / chip 6; keyboard focus is one 2px ring with a 2px offset that keeps
  the control's corner; every interactive control transitions specific
  properties on the micro duration, with pressed feedback on buttons.

  Popover, menu, select, navigation menu, tooltip and command surfaces now share
  the card radius and the overlay shadow-border instead of a solid border plus a
  heavy shadow. Selected states use fills instead of solid ink blocks.

### Patch Changes

- [`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Relicense to Apache-2.0. Every package now declares `"license": "Apache-2.0"` and ships the Apache-2.0 LICENSE text (previously MIT). `create-sailor` writes an Apache-2.0 LICENSE and a NOTICE into each generated project and prints `Skip to production.` in its banner. See ADR 2026-10-16 apache-2-relicense.

- [#806](https://github.com/Nebutra/Nebutra-Sailor/pull/806) [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Document the component APIs used by the design site, including compound parts
  and the customized toast facade. Preserve form control geometry on keyboard
  focus by removing the global border radius override while retaining the focus
  outline.

  Add a shared portal container scope so popovers, tooltips, menus, selects,
  comboboxes, and dialogs inherit the theme of their preview pane in Split mode.
  Complete the design site's interactive playgrounds and state matrices, including
  contained horizontal scrolling on small screens.

- [#844](https://github.com/Nebutra/Nebutra-Sailor/pull/844) [`685f4d0`](https://github.com/Nebutra/Nebutra-Sailor/commit/685f4d071e767b72f02819487e83843e1b493ee0) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - The edge of an unchecked checkbox, radio and radio card is now 58% foreground in dark mode (50% in light). The old midpoint measured 2.5-3.0:1 against the dark card and muted surfaces on Factory and Vercel, and 2.9:1 on Notion, below the 3:1 WCAG 1.4.11 asks of a control boundary; every language now clears 3.3:1 on every surface.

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

- [#840](https://github.com/Nebutra/Nebutra-Sailor/pull/840) [`a6e0bc9`](https://github.com/Nebutra/Nebutra-Sailor/commit/a6e0bc9425bbd742714b50735b67b5318e1640d1) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Add `@nebutra/fonts/next/display`, a home for display italics that the upright-only registry cannot hold, starting with Fraunces Italic (Latin subset, SIL OFL 1.1, `preload: false`). `@nebutra/tokens/fonts/registry` now also exports `fontDisplayClassName`. The design site sets "Design" in its header in that face.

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

- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3), [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0), [`a6e0bc9`](https://github.com/Nebutra/Nebutra-Sailor/commit/a6e0bc9425bbd742714b50735b67b5318e1640d1)]:
  - @nebutra/brand@5.0.0
  - @nebutra/design-tokens@5.0.0
  - @nebutra/fonts@5.0.0

## 4.0.1

### Patch Changes

- Updated dependencies [[`076251c`](https://github.com/Nebutra/Nebutra-Sailor/commit/076251c6f5a1d74bf98192727d0b1895d88fe607)]:
  - @nebutra/fonts@4.0.1
  - @nebutra/design-tokens@4.0.1

## 4.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/design-tokens@4.0.0
  - @nebutra/fonts@4.0.0

## 3.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/design-tokens@3.0.0
  - @nebutra/fonts@3.0.0

## 2.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/design-tokens@2.0.0
  - @nebutra/fonts@2.0.0

## 0.1.2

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
  - @nebutra/design-tokens@0.1.2

## 0.1.1

### Patch Changes

- Publish registry package metadata under the MIT license.

- Updated dependencies []:
  - @nebutra/design-tokens@0.1.1
