/**
 * What a component page reads out of the library source, without the page.
 *
 * The component page and the MCP catalog (lib/mcp/catalog.ts) both need these.
 * The page module renders JSX and imports client demos, so the catalog cannot
 * import it; both import this instead. Reads the ui source (see ui-source.ts),
 * so it runs at build time and under `next dev`.
 */

import { importLine } from "./code-gen";
import type { Derived } from "./derived";
import type { ComponentEntry } from "./registry";
import {
  type CvaSpec,
  findConstArray,
  findCva,
  findObjectKeys,
  findUnion,
  storyFor,
} from "./ui-source";

/**
 * What a reader pastes to start using the component: the exports the page
 * covers, minus the cva helpers. A long list falls back to the headline name
 * rather than a wall of imports.
 */
export function importLineFor(entry: ComponentEntry, from: string): string {
  const names = entry.covers.filter((name) => !name.endsWith("Variants"));
  const shown = names.length > 0 && names.length <= 4 ? names : [entry.name];
  return importLine([...shown], from);
}

/** The cva maps and the non-cva axes the registry entry asks for, as the source declares them. */
export function deriveVariants(entry: ComponentEntry): Pick<Derived, "cva" | "axes"> {
  const cva: Record<string, CvaSpec> = {};
  for (const request of entry.cva ?? []) {
    const found = findCva(request.file ?? entry.entry, request.name);
    if (found) cva[request.as] = found;
  }

  const axes: Record<string, string[]> = {};
  for (const request of entry.axes ?? []) {
    const values =
      request.kind === "union"
        ? findUnion(request.file, request.name)
        : request.kind === "constArray"
          ? findConstArray(request.file, request.name)
          : findObjectKeys(request.file, request.name);
    if (values) axes[request.as] = values;
  }

  return { cva, axes };
}

/** Everything a demo is handed: the variants plus where the source and story live. */
export function derive(entry: ComponentEntry): Derived {
  return {
    ...deriveVariants(entry),
    sourceFile: `packages/design/ui/src/${entry.entry}`,
    storyFile: storyFor(entry.entry),
  };
}
