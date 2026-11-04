/**
 * What a Figma Variables export would create, read from the file itself.
 * Client-safe: type-only imports, so the serializer stays on the server and
 * the preview counts exactly what the plugin reads from the same URL.
 *
 * The plugin (apps/figma-plugin, src/core/summary.ts) counts the same way:
 * a variable is an alias if any mode points at another variable, and hidden
 * if it has no scopes (Figma keeps it out of every picker, but it can still
 * be an alias target).
 */

import type { FigmaVariablesDocument } from "@nebutra/design-sync/serialize/formats";
import { groupSkipped } from "../../../../(tokens)/tokens/export/_lib/export-skipped";

const FORMAT: FigmaVariablesDocument["format"] = "nebutra.figma-variables";

type VariableType = FigmaVariablesDocument["variables"][number]["resolvedType"];

export interface PreviewCollection {
  id: string;
  name: string;
  modes: string[];
  total: number;
  byType: Record<VariableType, number>;
  aliases: number;
  hidden: number;
}

export interface PreviewRow {
  /** The CSS custom property without `--`; the plugin's key for the variable. */
  id: string;
  /** Slash-separated, as Figma groups it. */
  name: string;
  collection: string;
  type: VariableType;
  scopes: string[];
  codeSyntax: string;
  alias: boolean;
}

export interface FigmaPreview {
  language: { id: string; name: string };
  total: number;
  collections: PreviewCollection[];
  rows: PreviewRow[];
  /** The first variable of each top-level group, in file order. */
  sample: PreviewRow[];
  groups: number;
  skipped: { reason: string; vars: string[] }[];
  skippedTotal: number;
}

const isAlias = (value: unknown) =>
  typeof value === "object" &&
  value !== null &&
  (value as { type?: unknown }).type === "VARIABLE_ALIAS";

function read(text: string): FigmaVariablesDocument | null {
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    return null;
  }
  if (!document || typeof document !== "object") return null;
  const doc = document as Partial<FigmaVariablesDocument>;
  if (doc.format !== FORMAT || !doc.language) return null;
  if (!Array.isArray(doc.collections) || !Array.isArray(doc.variables)) return null;
  return {
    ...doc,
    skipped: Array.isArray(doc.skipped) ? doc.skipped : [],
  } as FigmaVariablesDocument;
}

export function figmaPreview(text: string): FigmaPreview | null {
  const doc = read(text);
  if (!doc) return null;

  const collectionName = new Map(
    doc.collections.map((collection) => [collection.id, collection.name]),
  );
  const rows: PreviewRow[] = doc.variables.map((variable) => ({
    id: variable.id,
    name: variable.name,
    collection: collectionName.get(variable.collectionId) ?? variable.collectionId,
    type: variable.resolvedType,
    scopes: [...variable.scopes],
    codeSyntax: variable.codeSyntax.WEB,
    alias: Object.values(variable.valuesByMode).some(isAlias),
  }));

  const collections = doc.collections.map((collection) => {
    const inside = doc.variables
      .map((variable, index) => ({ variable, row: rows[index] as PreviewRow }))
      .filter(({ variable }) => variable.collectionId === collection.id);
    const count = (type: VariableType) =>
      inside.filter(({ variable }) => variable.resolvedType === type).length;
    return {
      id: collection.id,
      name: collection.name,
      modes: collection.modes.map((mode) => mode.name),
      total: inside.length,
      byType: { COLOR: count("COLOR"), FLOAT: count("FLOAT"), STRING: count("STRING") },
      aliases: inside.filter(({ row }) => row.alias).length,
      hidden: inside.filter(({ variable }) => variable.scopes.length === 0).length,
    };
  });

  const seen = new Set<string>();
  const sample = rows.filter((row) => {
    const group = row.name.split("/")[0] ?? row.name;
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  });

  return {
    language: { id: doc.language.id, name: doc.language.name },
    total: rows.length,
    collections,
    rows,
    sample,
    groups: seen.size,
    skipped: groupSkipped(doc.skipped.map(({ cssVar, reason }) => ({ cssVar, reason }))),
    skippedTotal: doc.skipped.length,
  };
}
