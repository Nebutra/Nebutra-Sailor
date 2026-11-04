import { readFileSync } from "node:fs";
import { findRepoFile } from "./repo";
import { type Catalog, CatalogSchema } from "./schema";

/**
 * Where the /mcp route gets its catalog.
 *
 * Under `next dev` and in tests it is built live, and one build answers for
 * `DEV_TTL_MS`, so an edit to a component or a guidance file shows up within
 * seconds without restarting the server. A production server reads the
 * snapshot `scripts/mcp-catalog.mjs` writes in `prebuild`, because building it
 * needs the TypeScript checker and the repo's type declarations, which a
 * standalone tree does not carry. `next.config.ts` traces the snapshot into
 * that tree.
 *
 * The `NODE_ENV` test is a literal `if` on purpose: the bundler replaces
 * `process.env.NODE_ENV` when it builds for production, the branch becomes dead
 * code, and the builder (with the TypeScript compiler behind it) never enters
 * the server bundle.
 */

export const SNAPSHOT_FILE = "apps/design/src/lib/mcp/generated/catalog.json";

/** The catalog is missing or does not match this build's schema: a broken deploy, not a bad request. */
export class CatalogUnavailableError extends Error {
  override name = "CatalogUnavailableError";
}

export function readSnapshot(path: string | null = findRepoFile(SNAPSHOT_FILE)): Catalog {
  if (!path) {
    throw new CatalogUnavailableError(
      `No catalog snapshot at ${SNAPSHOT_FILE}. It is written by prebuild (scripts/mcp-catalog.mjs).`,
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new CatalogUnavailableError(`The catalog snapshot could not be read: ${String(error)}`);
  }
  const parsed = CatalogSchema.safeParse(raw);
  if (!parsed.success) {
    throw new CatalogUnavailableError(
      "The catalog snapshot does not match this build's schema. Rebuild it with scripts/mcp-catalog.mjs.",
    );
  }
  return parsed.data;
}

/** Long enough for a client's handshake and first calls to share a build, short enough to see an edit. */
export const DEV_TTL_MS = 5_000;

let cached: { at: number; catalog: Promise<Catalog> } | null = null;

async function read(): Promise<Catalog> {
  if (process.env.NODE_ENV !== "production") {
    const { buildCatalog } = await import("./catalog");
    return buildCatalog();
  }
  return readSnapshot();
}

/**
 * The catalog: read once per production process, rebuilt after `DEV_TTL_MS`
 * otherwise. A failure is not cached, so the next request tries again.
 */
export function loadCatalog(now: number = Date.now()): Promise<Catalog> {
  const fresh = cached && (process.env.NODE_ENV === "production" || now - cached.at < DEV_TTL_MS);
  if (cached && fresh) return cached.catalog;
  const catalog: Promise<Catalog> = read().catch((error: unknown) => {
    if (cached?.catalog === catalog) cached = null;
    throw error;
  });
  cached = { at: now, catalog };
  return catalog;
}

/** For tests: forget the cached catalog. */
export function resetCatalogCache(): void {
  cached = null;
}
