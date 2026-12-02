# @nebutra/marketing

## 0.1.8

### Patch Changes

- [#841](https://github.com/Nebutra/Nebutra-Sailor/pull/841) [`58e1d5a`](https://github.com/Nebutra/Nebutra-Sailor/commit/58e1d5ae82d0ef642dec7244959ff70a549a06d4) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Upgrade `better-auth` and `@better-auth/core` to 1.7.14, which clears GHSA-965c-763c-88jm (critical), GHSA-q84f-53jg-9ppm and GHSA-r4xp-prcw-77qf (high). Generic OAuth callbacks moved from `/api/auth/oauth2/callback/:id` to `/api/auth/callback/:id`: register `/api/auth/callback/feishu` with Feishu before enabling it, and re-run `scripts/register-admin-oidc-client.ts` for the dormant admin SSO client. Google and GitHub sign-in already used the new path.

  Stacking is chosen by role everywhere: every Tailwind `z-50`-and-above utility in apps and packages now names a `--layer-*` role (or a local `z-10`/`z-20`), and `lint-z-index` catches that spelling from now on. `Avatar` groups stack with a local `isolate` context instead of `z-10`…`z-60`.

- Updated dependencies [[`8c77238`](https://github.com/Nebutra/Nebutra-Sailor/commit/8c772384caec2c5a7cb7f259d397dc73e2df57e3), [`58e1d5a`](https://github.com/Nebutra/Nebutra-Sailor/commit/58e1d5ae82d0ef642dec7244959ff70a549a06d4), [`278985b`](https://github.com/Nebutra/Nebutra-Sailor/commit/278985b89a57587cd51177aa2d71626ee45e1be0), [`8057efc`](https://github.com/Nebutra/Nebutra-Sailor/commit/8057efcad270614dea958d45e96a0ff3754acb99), [`239944d`](https://github.com/Nebutra/Nebutra-Sailor/commit/239944d87ed9cba831384daa15f1df5fc06421fa), [`7bf8981`](https://github.com/Nebutra/Nebutra-Sailor/commit/7bf898129104dfede89c6fd870c593c07e5f7065), [`6a6451a`](https://github.com/Nebutra/Nebutra-Sailor/commit/6a6451ad1554b4e0a0f6358c5e943768b2fcfa6f), [`0bfb375`](https://github.com/Nebutra/Nebutra-Sailor/commit/0bfb3758e41f23e4db5314c0785150655db44030)]:
  - @nebutra/brand@5.0.0
  - @nebutra/ui@5.0.0

## 0.1.7

### Patch Changes

- Updated dependencies []:
  - @nebutra/ui@4.0.1
  - @nebutra/brand@4.0.1

## 0.1.6

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@4.0.0
  - @nebutra/ui@4.0.0

## 0.1.5

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@3.0.0
  - @nebutra/ui@3.0.0

## 0.1.4

### Patch Changes

- Updated dependencies [[`6162a58`](https://github.com/Nebutra/Nebutra-Sailor/commit/6162a585df12b3cd924092d2db15e61f6af2f61e)]:
  - @nebutra/brand@2.0.0
  - @nebutra/ui@2.0.0

## 0.1.3

### Patch Changes

- Updated dependencies []:
  - @nebutra/brand@0.1.2
  - @nebutra/ui@0.2.2

## 0.1.2

### Patch Changes

- Updated dependencies []:
  - @nebutra/ui@0.2.1

## 0.1.1

### Patch Changes

- Updated dependencies [[`34bd161`](https://github.com/Nebutra/Nebutra-Sailor/commit/34bd16140436c966896bf7a2276e8c20777c256f), [`d0b0e62`](https://github.com/Nebutra/Nebutra-Sailor/commit/d0b0e623a322e35f9ce2ae8d117e803b803b5e0b)]:
  - @nebutra/ui@0.2.0
