/**
 * Renders `templates-source.generated.json`: every file in `src/templates/` as
 * a string, so the code view is bundled at build time and no route reads the
 * filesystem. `templates-source.test.ts` writes it with `-u` and fails when it
 * falls behind the files; from apps/design run
 * `pnpm exec vitest run src/lib/templates-source.test.ts -u`.
 *
 * JSON rather than a module: the formatter rewraps and requotes long string
 * literals in a .ts file, but leaves two-space JSON as written, so the output
 * stays byte-stable under `biome check --write`.
 */

export function renderTemplateSources(files: Readonly<Record<string, string>>): string {
  const sorted = Object.fromEntries(
    Object.keys(files)
      .sort()
      .map((name) => [name, files[name]]),
  );
  return `${JSON.stringify(sorted, null, 2)}\n`;
}
