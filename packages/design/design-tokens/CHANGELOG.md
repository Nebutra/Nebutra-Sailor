# @nebutra/design-tokens

## 5.0.0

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

## 4.0.1

## 4.0.0

## 3.0.0

## 2.0.0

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

## 0.1.1

### Patch Changes

- Publish registry package metadata under the MIT license.
