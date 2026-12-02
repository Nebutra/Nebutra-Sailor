# @nebutra/legal

## 0.1.7

### Patch Changes

- [#841](https://github.com/Nebutra/Nebutra-Sailor/pull/841) [`58e1d5a`](https://github.com/Nebutra/Nebutra-Sailor/commit/58e1d5ae82d0ef642dec7244959ff70a549a06d4) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Upgrade `better-auth` and `@better-auth/core` to 1.7.14, which clears GHSA-965c-763c-88jm (critical), GHSA-q84f-53jg-9ppm and GHSA-r4xp-prcw-77qf (high). Generic OAuth callbacks moved from `/api/auth/oauth2/callback/:id` to `/api/auth/callback/:id`: register `/api/auth/callback/feishu` with Feishu before enabling it, and re-run `scripts/register-admin-oidc-client.ts` for the dormant admin SSO client. Google and GitHub sign-in already used the new path.

  Stacking is chosen by role everywhere: every Tailwind `z-50`-and-above utility in apps and packages now names a `--layer-*` role (or a local `z-10`/`z-20`), and `lint-z-index` catches that spelling from now on. `Avatar` groups stack with a local `isolate` context instead of `z-10`…`z-60`.

- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3)]:
  - @nebutra/brand@5.0.0
  - @nebutra/db@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@4.0.1
  - @nebutra/db@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@4.0.0
  - @nebutra/db@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@3.0.0
  - @nebutra/db@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies [[`0ea06f4`](https://github.com/Nebutra/Nebutra-Sailor/commit/0ea06f4b7ca492d20911a3d68a8c4da16c680dc0), [`6162a58`](https://github.com/Nebutra/Nebutra-Sailor/commit/6162a585df12b3cd924092d2db15e61f6af2f61e), [`a29746f`](https://github.com/Nebutra/Nebutra-Sailor/commit/a29746fdd9eabdfb9c1692a2dc43fc7d5810779c), [`025abf8`](https://github.com/Nebutra/Nebutra-Sailor/commit/025abf8b94aad96ffe56f50632a094782a30b968)]:
  - @nebutra/db@0.1.3
  - @nebutra/brand@2.0.0

## 0.1.2

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@0.1.2
  - @nebutra/db@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/db@0.1.1
