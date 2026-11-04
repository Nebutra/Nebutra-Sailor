import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * A repo-relative file, found by walking up from the working directory — the
 * way `ui-source.ts` and `tokens/theme-registry.ts` find theirs, so it resolves
 * the same under `next dev` (cwd is the app), vitest, the snapshot script and a
 * standalone server (cwd is the standalone root). Null when it is not there.
 */
export function findRepoFile(relative: string): string | null {
  let dir = process.cwd();
  for (let up = 0; up < 6; up += 1) {
    const candidate = join(dir, relative);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

/** As `findRepoFile`, for a file whose absence is a broken checkout rather than a state. */
export function requireRepoFile(relative: string): string {
  const found = findRepoFile(relative);
  if (!found) {
    throw new Error(`[apps/design/mcp] Could not locate ${relative} from ${process.cwd()}.`);
  }
  return found;
}
