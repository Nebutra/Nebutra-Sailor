import { readFileSync } from "node:fs";
import { join } from "node:path";
import { UI_SRC } from "@/lib/components/ui-source";

/** The monorepo root, found the way the component scan finds the UI source. */
const REPO_ROOT = join(UI_SRC, "..", "..", "..", "..");

/**
 * The name and version a workspace package declares, read from its package.json
 * at build time — so the install page shows the version that is in the repo and
 * never one somebody typed.
 */
export function workspacePackage(dir: string): { name: string; version: string } {
  const raw = JSON.parse(readFileSync(join(REPO_ROOT, dir, "package.json"), "utf8")) as {
    name: string;
    version: string;
  };
  return { name: raw.name, version: raw.version };
}
