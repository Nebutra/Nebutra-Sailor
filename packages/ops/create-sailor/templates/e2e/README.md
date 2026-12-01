# e2e

Playwright end-to-end tests for `{PRODUCT_NAME}`.

| Folder | Scope |
|--------|-------|
| `smoke/` | Fast smoke tests — must pass on every PR |
| `golden/` | Critical-path "golden" flows (signup → first action → billing) |

Run with `pnpm exec playwright test --config=playwright.config.ts`.
