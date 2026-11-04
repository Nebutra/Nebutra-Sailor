/**
 * The tokens an export file left out, read from the file itself. Client-safe:
 * no serializer, no fs, just the two places the JSON formats record them.
 *
 *   DTCG token file      $extensions["com.nebutra"].skipped
 *   DTCG resolver        sets.base.$extensions["com.nebutra"].skipped
 *   Figma Variables      skipped
 *
 * The CSS formats write every token, so they have nothing to report.
 */

export interface SkippedEntry {
  cssVar: string;
  reason: string;
}

const EXTENSION = "com.nebutra";

function entries(list: unknown): SkippedEntry[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const { cssVar, reason } = item as { cssVar?: unknown; reason?: unknown };
    return typeof cssVar === "string" && typeof reason === "string" ? [{ cssVar, reason }] : [];
  });
}

function extension(node: unknown): unknown {
  if (!node || typeof node !== "object") return undefined;
  const extensions = (node as { $extensions?: Record<string, unknown> }).$extensions;
  const ours = extensions?.[EXTENSION];
  return ours && typeof ours === "object" ? (ours as { skipped?: unknown }).skipped : undefined;
}

export function skippedTokens(text: string): SkippedEntry[] {
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    return [];
  }
  if (!document || typeof document !== "object") return [];
  const root = document as { skipped?: unknown; sets?: { base?: unknown } };
  if (Array.isArray(root.skipped)) return entries(root.skipped);
  return entries(extension(root) ?? extension(root.sets?.base));
}

/** The reasons, most common first, each with the variables it covers. */
export function groupSkipped(
  skipped: readonly SkippedEntry[],
): { reason: string; vars: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const entry of skipped)
    groups.set(entry.reason, [...(groups.get(entry.reason) ?? []), entry.cssVar]);
  return [...groups]
    .map(([reason, vars]) => ({ reason, vars }))
    .sort((a, b) => b.vars.length - a.vars.length || a.reason.localeCompare(b.reason));
}
