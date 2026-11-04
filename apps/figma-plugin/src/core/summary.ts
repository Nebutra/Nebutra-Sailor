/**
 * What a file holds, before anything is compared with Figma: the counts the
 * plugin shows as soon as a language is loaded.
 */

import { type DocType, isAlias, type VariablesDocument } from "./doc";

export interface CollectionSummary {
  id: string;
  name: string;
  modes: string[];
  defaultMode: string;
  total: number;
  byType: Record<DocType, number>;
  /** Variables with at least one value that points at another variable. */
  aliases: number;
  /** Variables with no scopes: hidden from Figma's pickers, still usable as alias targets. */
  hidden: number;
}

export interface DocumentSummary {
  language: { id: string; name: string };
  total: number;
  collections: CollectionSummary[];
  skipped: { total: number; groups: { reason: string; cssVars: string[] }[] };
}

export function summarize(doc: VariablesDocument): DocumentSummary {
  const collections = doc.collections.map((collection) => {
    const variables = doc.variables.filter((variable) => variable.collectionId === collection.id);
    const count = (type: DocType) =>
      variables.filter((variable) => variable.resolvedType === type).length;
    return {
      id: collection.id,
      name: collection.name,
      modes: collection.modes.map((mode) => mode.name),
      defaultMode:
        collection.modes.find((mode) => mode.modeId === collection.defaultModeId)?.name ?? "",
      total: variables.length,
      byType: { COLOR: count("COLOR"), FLOAT: count("FLOAT"), STRING: count("STRING") },
      aliases: variables.filter((variable) => Object.values(variable.valuesByMode).some(isAlias))
        .length,
      hidden: variables.filter((variable) => variable.scopes.length === 0).length,
    };
  });

  const groups = new Map<string, string[]>();
  for (const entry of doc.skipped)
    groups.set(entry.reason, [...(groups.get(entry.reason) ?? []), entry.cssVar]);
  return {
    language: { ...doc.language },
    total: doc.variables.length,
    collections,
    skipped: {
      total: doc.skipped.length,
      groups: [...groups]
        .map(([reason, cssVars]) => ({ reason, cssVars }))
        .sort((a, b) => b.cssVars.length - a.cssVars.length || a.reason.localeCompare(b.reason)),
    },
  };
}
