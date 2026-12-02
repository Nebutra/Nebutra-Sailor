# @nebutra/design-sync

## 5.0.0

### Patch Changes

- [`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Relicense to Apache-2.0. Every package now declares `"license": "Apache-2.0"` and ships the Apache-2.0 LICENSE text (previously MIT). `create-sailor` writes an Apache-2.0 LICENSE and a NOTICE into each generated project and prints `Skip to production.` in its banner. See ADR 2026-10-16 apache-2-relicense.

- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3), [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0), [`685f4d0`](https://github.com/Nebutra/Nebutra-Sailor/commit/685f4d071e767b72f02819487e83843e1b493ee0), [`8057efc`](https://github.com/Nebutra/Nebutra-Sailor/commit/8057efcad270614dea958d45e96a0ff3754acb99), [`a6e0bc9`](https://github.com/Nebutra/Nebutra-Sailor/commit/a6e0bc9425bbd742714b50735b67b5318e1640d1), [`7bf8981`](https://github.com/Nebutra/Nebutra-Sailor/commit/7bf898129104dfede89c6fd870c593c07e5f7065), [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f)]:
  - @nebutra/logger@5.0.0
  - @nebutra/tokens@5.0.0

## 4.0.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@4.0.1
  - @nebutra/logger@4.0.1

## 4.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/logger@4.0.0
  - @nebutra/tokens@4.0.0

## 3.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/logger@3.0.0
  - @nebutra/tokens@3.0.0

## 2.0.0

### Patch Changes

- Updated dependencies []:
  - @nebutra/logger@2.0.0
  - @nebutra/tokens@2.0.0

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
  - @nebutra/tokens@0.1.2
  - @nebutra/logger@0.1.2

## 0.1.1

### Patch Changes

- Publish registry package metadata under the MIT license.

- Updated dependencies []:
  - @nebutra/logger@0.1.1
