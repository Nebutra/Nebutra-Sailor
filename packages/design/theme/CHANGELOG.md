# @nebutra/theme

## 5.0.0

### Patch Changes

- [`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Relicense to Apache-2.0. Every package now declares `"license": "Apache-2.0"` and ships the Apache-2.0 LICENSE text (previously MIT). `create-sailor` writes an Apache-2.0 LICENSE and a NOTICE into each generated project and prints `Skip to production.` in its banner. See ADR 2026-10-16 apache-2-relicense.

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

- [#809](https://github.com/Nebutra/Nebutra-Sailor/pull/809) [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Unify the design system's surface language around one 2026 contract. Static
  borders are hairlines (`border-hairline`, `shadow-border`) and a language's ink
  outline is opt-in through `--border-strong`; the radius ladder is control 8 /
  card 12 / chip 6; keyboard focus is one 2px ring with a 2px offset that keeps
  the control's corner; every interactive control transitions specific
  properties on the micro duration, with pressed feedback on buttons.

  Popover, menu, select, navigation menu, tooltip and command surfaces now share
  the card radius and the overlay shadow-border instead of a solid border plus a
  heavy shadow. Selected states use fills instead of solid ink blocks.

- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3), [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0), [`685f4d0`](https://github.com/Nebutra/Nebutra-Sailor/commit/685f4d071e767b72f02819487e83843e1b493ee0), [`8057efc`](https://github.com/Nebutra/Nebutra-Sailor/commit/8057efcad270614dea958d45e96a0ff3754acb99), [`a6e0bc9`](https://github.com/Nebutra/Nebutra-Sailor/commit/a6e0bc9425bbd742714b50735b67b5318e1640d1), [`7bf8981`](https://github.com/Nebutra/Nebutra-Sailor/commit/7bf898129104dfede89c6fd870c593c07e5f7065), [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f)]:
  - @nebutra/tokens@5.0.0

## 4.0.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@4.0.1

## 4.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@4.0.0

## 3.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@3.0.0

## 2.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@2.0.0

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@0.1.2

## 0.1.1

### Patch Changes

- Publish registry package metadata under the MIT license.
