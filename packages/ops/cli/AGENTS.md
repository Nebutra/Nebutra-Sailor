# AGENTS.md — packages/ops/cli

Execution contract for Nebutra's published `nebutra` CLI package.

## Scope

Applies to everything under `packages/ops/cli/`.

This package owns the shipped command-line surface, command registration,
delegated process execution, and CLI-specific output behavior. It is the
top-level operator and developer interface, not a duplicate home for runtime
logic that belongs in owning workspace packages (`@nebutra/tokens`,
`@nebutra/theme`, `@nebutra/ui`, `@nebutra/preset`, `@nebutra/mcp`).

## Source Of Truth

- Published package surface and binary entry:
  `package.json`,
  `bin/nebutra.js`,
  `src/index.ts`,
  `tsup.config.ts` (targets Node.js >= 22)
- Canonical command tree and global flags:
  `src/index.ts`
- Structured command metadata for `nebutra schema`, `nebutra completions`, and `pnpm docs:cli`:
  `src/commands/metadata.ts` (enforced against `buildProgram()` by `tests/metadata-drift.test.ts`)
- Command implementations and subcommand wiring:
  `src/commands/*.ts` (`init`, `status`, `sync`, `apply`, `studio`, `theme`, `brand`, `ui`, `generate`, `dev`, `test`, `e2e`, `db`, `infra`, `env`, `i18n`, `ai`, `mcp-server`, `login`, `logout`, `whoami`, `link`, `unlink`, `admin`, `services`, `secrets`, `license`, `schema`, `completions`, `upgrade`)
- Shared delegation and project-root discovery helpers:
  `src/utils/delegate.ts`,
  `src/utils/capabilities.ts`
- Shared command error and exit-code semantics:
  `src/utils/command-error.ts`,
  `src/utils/exit-codes.ts`,
  `src/utils/errors.ts`
- CLI test harness:
  `tests/*.test.ts` and command-colocated `src/commands/*.test.ts`, `src/utils/*.test.ts`
- Published `@nebutra/*` caret ranges: re-export only from
  `packages/ops/preset/src/nebutra-package-versions.ts`
  via `src/utils/nebutra-versions.ts`. **Never** maintain a local version map.

When infrastructure package versions change, run `pnpm package-versions:sync`
(verified in CI via `pnpm package-versions:check`).

## Contract Boundaries

- Keep `src/index.ts` and `src/commands/metadata.ts` synchronized. Every
  top-level command registered on `buildProgram()` must be represented in
  `metadata.ts` and `completions.ts`.
- Read global Commander options (`--format`, `--yes`, `--quiet`, `--verbose`)
  from the second `.action((options, command: Command) => ...)` parameter via
  `command.optsWithGlobals()`, never `options.optsWithGlobals` (`options` is a
  plain object).
- Keep package-specific logic in its owning workspace package (`@nebutra/tokens/preset`
  for Sailor Studio presets, `@nebutra/theme/languages` for design languages,
  `@nebutra/ui/agent` + `@nebutra/ui/catalog` for UI component contracts).
- Preserve clean stdout when `--json` or `--format json` is passed: send
  banners, spinners, and update notifications exclusively to `stderr` or
  suppress them in JSON mode.
- Never return fabricated mock success for destructive or security-sensitive
  operations (such as secret storage); fail closed with `CommandError` and a
  specific `ExitCode` when required services or credentials are absent.
- `dist/` is derived build output produced by `tsup`. Always edit `src/` and
  rebuild.

## Validation

- Build CLI bundle and types:
  `pnpm --filter nebutra build`
- Run full CLI unit & contract test suite:
  `pnpm --filter nebutra test`
- Verify CLI documentation generation:
  `pnpm docs:cli --check` (or `pnpm docs:cli`)
