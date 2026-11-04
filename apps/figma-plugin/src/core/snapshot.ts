/**
 * What the file holds now, read once into plain data the planner can diff.
 *
 * The plugin marks what it creates with shared plugin data under the
 * `nebutra` namespace, so a re-run finds its own collections and variables
 * however they were renamed:
 *
 *   collection  collection = "base" | "theme", language = <language id>
 *   variable    cssVar = <the CSS custom property without -->
 *
 * Shared (not private) plugin data, so the marks survive a plugin id change
 * and another tool can read them. Library and extended collections are left
 * out: the plugin only writes to local collections it owns.
 */

import type { CollectionHandle, VariableHandle, VariablesApi } from "./api";
import type { CollectionKey } from "./doc";

export const NAMESPACE = "nebutra";
export const KEY = { collection: "collection", language: "language", cssVar: "cssVar" } as const;

export interface SnapshotCollection {
  id: string;
  name: string;
  /** Which export collection this is, from the plugin's mark; null for anyone else's. */
  key: CollectionKey | null;
  language: string | null;
  modes: { modeId: string; name: string }[];
  defaultModeId: string;
}

export interface SnapshotVariable {
  id: string;
  name: string;
  collectionId: string;
  resolvedType: string;
  description: string;
  scopes: string[];
  web: string | null;
  valuesByMode: Record<string, unknown>;
  /** The export id this variable was imported as; null if the plugin did not create it. */
  cssVar: string | null;
}

export interface Snapshot {
  collections: SnapshotCollection[];
  variables: SnapshotVariable[];
}

export interface Handles {
  collections: Map<string, CollectionHandle>;
  variables: Map<string, VariableHandle>;
}

function mark(
  host: { getSharedPluginData(namespace: string, key: string): string },
  key: string,
): string | null {
  return host.getSharedPluginData(NAMESPACE, key) || null;
}

export async function readSnapshot(
  api: VariablesApi,
): Promise<{ snapshot: Snapshot; handles: Handles }> {
  const owned = (await api.getLocalVariableCollectionsAsync()).filter(
    (collection) => !collection.remote && !collection.isExtension,
  );
  const collections = new Map(owned.map((collection) => [collection.id, collection]));
  const variables = (await api.getLocalVariablesAsync()).filter(
    (variable) => !variable.remote && collections.has(variable.variableCollectionId),
  );

  const snapshot: Snapshot = {
    collections: owned.map((collection) => {
      const key = mark(collection, KEY.collection);
      return {
        id: collection.id,
        name: collection.name,
        key: key === "base" || key === "theme" ? key : null,
        language: mark(collection, KEY.language),
        modes: collection.modes.map((mode) => ({ modeId: mode.modeId, name: mode.name })),
        defaultModeId: collection.defaultModeId,
      };
    }),
    variables: variables.map((variable) => ({
      id: variable.id,
      name: variable.name,
      collectionId: variable.variableCollectionId,
      resolvedType: variable.resolvedType,
      description: variable.description,
      scopes: [...variable.scopes],
      web: variable.codeSyntax.WEB ?? null,
      valuesByMode: { ...variable.valuesByMode },
      cssVar: mark(variable, KEY.cssVar),
    })),
  };
  return {
    snapshot,
    handles: {
      collections,
      variables: new Map(variables.map((variable) => [variable.id, variable])),
    },
  };
}
