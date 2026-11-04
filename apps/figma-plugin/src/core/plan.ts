/**
 * File + what Figma holds now → the ordered writes that make Figma match,
 * and a report of what they will do. Pure: no Figma calls, so the whole
 * import can be previewed and tested.
 *
 * Matching is by the plugin's marks (see snapshot.ts), never by name alone:
 * a collection is Nebutra's only if the plugin tagged it, so a designer's own
 * "Theme" is never written to. Inside a Nebutra collection, a variable is
 * found by its export id first, then by name if nobody tagged it yet
 * (adopted). Nothing is ever deleted: variables the file no longer has are
 * reported as stale.
 *
 * Order (the serializer's header asks for collections, then variables, then
 * values, so forward aliases resolve):
 *
 *   1. create collections, rename the first mode, add the others
 *   2. tag collections (after every mode exists, so a refused mode leaves no tag)
 *   3. renames, through a temporary name when two variables swap names
 *   4. create variables, each tagged as it is created
 *   5. descriptions, scopes, code syntax, adoption tags
 *   6. literal values
 *   7. alias values, each target before what points at it
 *
 * Two limits of the Plugin API shape the edge cases. A variable cannot change
 * type, and cannot move between collections. So a type change is skipped as
 * a conflict; a variable the file has in Base but Figma holds in Theme (a
 * different language put it there) gets the one value in every Theme mode;
 * and one the file has in Theme but Figma holds in Base is skipped, because
 * Base has one mode and cannot hold Light and Dark.
 */

import { sameAlias, sameLiteral, sameScopes } from "./compare";
import {
  type CollectionKey,
  type DocCollection,
  type DocLiteral,
  type DocType,
  type DocValue,
  type DocVariable,
  isAlias,
  type VariablesDocument,
} from "./doc";
import type { Snapshot, SnapshotCollection, SnapshotVariable } from "./snapshot";

export type Op =
  | { kind: "createCollection"; collection: CollectionKey; name: string; initialMode: string }
  | { kind: "renameMode"; collection: CollectionKey; mode: string; name: string }
  | { kind: "addMode"; collection: CollectionKey; mode: string; name: string }
  | { kind: "tagCollection"; collection: CollectionKey; language: string }
  | { kind: "renameVariable"; id: string; name: string }
  | { kind: "createVariable"; id: string; collection: CollectionKey; name: string; type: DocType }
  | { kind: "tagVariable"; id: string }
  | { kind: "setDescription"; id: string; description: string }
  | { kind: "setScopes"; id: string; scopes: string[] }
  | { kind: "setCodeSyntax"; id: string; web: string }
  | { kind: "setValue"; id: string; collection: CollectionKey; mode: string; value: DocLiteral }
  | { kind: "setAlias"; id: string; collection: CollectionKey; mode: string; target: string };

export interface ReportEntry {
  /** The export id: the CSS custom property without `--`. */
  id: string;
  name: string;
}

export interface UpdatedEntry extends ReportEntry {
  changes: string[];
}

export interface SkippedEntry extends ReportEntry {
  reason: string;
  /** `export`: the token has no Figma variable type. `file`: what is in this Figma file blocks it. */
  source: "export" | "file";
}

export interface CollectionReport {
  key: CollectionKey;
  name: string;
  status: "created" | "updated" | "unchanged";
  modesAdded: string[];
}

export interface ImportReport {
  language: { id: string; name: string };
  /** Set when the file's collections were imported from another design language. */
  languageChange: { from: string; to: string } | null;
  collections: CollectionReport[];
  created: ReportEntry[];
  updated: UpdatedEntry[];
  unchanged: ReportEntry[];
  skipped: SkippedEntry[];
  stale: ReportEntry[];
  notes: string[];
}

/** Figma ids of what already exists, by export key, for apply to start from. */
export interface Bindings {
  collections: Partial<Record<CollectionKey, string>>;
  modes: Record<CollectionKey, Record<string, string>>;
  variables: Record<string, string>;
}

export interface Plan {
  ops: Op[];
  report: ImportReport;
  bindings: Bindings;
}

const TEMP_PREFIX = "nebutra-renaming";

function list(names: string[]): string {
  if (names.length <= 3) return names.map((name) => `"${name}"`).join(", ");
  return `${names
    .slice(0, 3)
    .map((name) => `"${name}"`)
    .join(", ")} and ${names.length - 3} more`;
}

export function plan(doc: VariablesDocument, snapshot: Snapshot): Plan {
  const notes: string[] = [];
  const bindings: Bindings = { collections: {}, modes: { base: {}, theme: {} }, variables: {} };
  const collectionOps: Op[] = [];
  const tagOps: Op[] = [];
  const collections: CollectionReport[] = [];
  let languageChange: ImportReport["languageChange"] = null;
  const docCollections = new Map(doc.collections.map((collection) => [collection.id, collection]));
  const bound = new Map<CollectionKey, SnapshotCollection>();

  // ── 1–2. Collections and modes ────────────────────────────────────────────
  for (const collection of doc.collections) {
    const tagged = snapshot.collections.filter((entry) => entry.key === collection.id);
    const existing = tagged[0];
    if (tagged.length > 1)
      notes.push(
        `${tagged.length} collections are marked by this plugin as the ${collection.name} collection. This import updates "${existing?.name}" and leaves the others alone.`,
      );

    if (!existing) {
      const clash = snapshot.collections.find(
        (entry) => entry.key === null && entry.name.toLowerCase() === collection.name.toLowerCase(),
      );
      if (clash)
        notes.push(
          `This file already has a collection named "${clash.name}" that the plugin did not create. It is left alone; the import adds its own "${collection.name}".`,
        );
      const initial =
        collection.modes.find((mode) => mode.modeId === collection.defaultModeId) ??
        collection.modes[0];
      if (!initial) continue;
      collectionOps.push({
        kind: "createCollection",
        collection: collection.id,
        name: collection.name,
        initialMode: initial.modeId,
      });
      collectionOps.push({
        kind: "renameMode",
        collection: collection.id,
        mode: initial.modeId,
        name: initial.name,
      });
      for (const mode of collection.modes)
        if (mode !== initial)
          collectionOps.push({
            kind: "addMode",
            collection: collection.id,
            mode: mode.modeId,
            name: mode.name,
          });
      tagOps.push({ kind: "tagCollection", collection: collection.id, language: doc.language.id });
      collections.push({
        key: collection.id,
        name: collection.name,
        status: "created",
        modesAdded: collection.modes.map((mode) => mode.name),
      });
      continue;
    }

    bound.set(collection.id, existing);
    bindings.collections[collection.id] = existing.id;
    const modesAdded: string[] = [];
    for (const mode of collection.modes) {
      const match =
        existing.modes.find((entry) => entry.name === mode.name) ??
        existing.modes.find((entry) => entry.name.toLowerCase() === mode.name.toLowerCase());
      if (match) bindings.modes[collection.id][mode.modeId] = match.modeId;
      else {
        collectionOps.push({
          kind: "addMode",
          collection: collection.id,
          mode: mode.modeId,
          name: mode.name,
        });
        modesAdded.push(mode.name);
      }
    }
    const wanted = collection.modes.find((mode) => mode.modeId === collection.defaultModeId);
    const opens = existing.modes.find((mode) => mode.modeId === existing.defaultModeId);
    if (
      collection.modes.length > 1 &&
      wanted &&
      opens &&
      bindings.modes[collection.id][wanted.modeId] !== opens.modeId
    )
      notes.push(
        `"${existing.name}" opens in ${opens.name} in this file; ${doc.language.name} opens in ${wanted.name}. The Plugin API cannot change a collection's default mode: drag ${wanted.name} to the first column in Figma to make it the default.`,
      );
    const relabel = existing.language !== doc.language.id;
    if (relabel) {
      tagOps.push({ kind: "tagCollection", collection: collection.id, language: doc.language.id });
      if (existing.language && !languageChange)
        languageChange = { from: existing.language, to: doc.language.id };
    }
    collections.push({
      key: collection.id,
      name: existing.name,
      status: modesAdded.length > 0 || relabel ? "updated" : "unchanged",
      modesAdded,
    });
  }

  // ── Match variables ───────────────────────────────────────────────────────
  const keyOf = new Map<string, CollectionKey>([...bound].map(([key, entry]) => [entry.id, key]));
  const owned = snapshot.variables.filter((variable) => keyOf.has(variable.collectionId));
  const docIds = new Set(doc.variables.map((variable) => variable.id));
  const tagged = new Map<string, SnapshotVariable[]>();
  for (const variable of owned)
    if (variable.cssVar)
      tagged.set(variable.cssVar, [...(tagged.get(variable.cssVar) ?? []), variable]);

  const matches = new Map<string, SnapshotVariable>();
  const adopted = new Set<string>();
  const claimed = new Set<string>();
  let duplicates = 0;
  for (const variable of doc.variables) {
    const candidates = tagged.get(variable.id) ?? [];
    const hit =
      candidates.find((entry) => keyOf.get(entry.collectionId) === variable.collectionId) ??
      candidates[0];
    duplicates += Math.max(0, candidates.length - 1);
    if (!hit) continue;
    matches.set(variable.id, hit);
    claimed.add(hit.id);
  }
  for (const variable of doc.variables) {
    const collectionId = bindings.collections[variable.collectionId];
    if (matches.has(variable.id) || !collectionId) continue;
    const hit = owned.find(
      (entry) =>
        entry.cssVar === null &&
        entry.collectionId === collectionId &&
        entry.name === variable.name &&
        !claimed.has(entry.id),
    );
    if (!hit) continue;
    matches.set(variable.id, hit);
    adopted.add(variable.id);
    claimed.add(hit.id);
  }
  if (duplicates > 0)
    notes.push(
      `${duplicates} variables carry the same export id as another one (copied in Figma?). Only one of each is updated.`,
    );

  const skipped: SkippedEntry[] = doc.skipped.map((entry) => ({
    id: entry.cssVar.replace(/^--/u, ""),
    name: entry.name,
    reason: entry.reason,
    source: "export",
  }));
  const conflict = (variable: DocVariable, reason: string) =>
    skipped.push({ id: variable.id, name: variable.name, reason, source: "file" });

  // Variables that cannot be written: aliases to them are skipped too.
  const blocked = new Set<string>();
  // Where each matched variable lives in Figma, which may differ from the file.
  const lives = new Map<string, CollectionKey>();
  for (const variable of doc.variables) {
    const existing = matches.get(variable.id);
    if (!existing) continue;
    const where = keyOf.get(existing.collectionId) as CollectionKey;
    if (existing.resolvedType !== variable.resolvedType) {
      conflict(
        variable,
        `${existing.resolvedType} in this file but ${variable.resolvedType} in the export; Figma cannot change a variable's type. Delete "${existing.name}" in Figma and import again.`,
      );
      blocked.add(variable.id);
      continue;
    }
    bindings.variables[variable.id] = existing.id;
    lives.set(variable.id, where);
    if (where === "base" && variable.collectionId === "theme") {
      conflict(
        variable,
        `in Base in this file but in Theme in the export, and the Plugin API cannot move a variable between collections. Delete "${existing.name}" in Figma and import again to get its ${docCollections
          .get("theme")
          ?.modes.map((mode) => mode.name)
          .join(" and ")} values.`,
      );
      lives.delete(variable.id);
    }
  }

  // ── Names ─────────────────────────────────────────────────────────────────
  const namesIn = new Map<string, Map<string, SnapshotVariable>>();
  for (const variable of snapshot.variables) {
    const names = namesIn.get(variable.collectionId) ?? new Map<string, SnapshotVariable>();
    names.set(variable.name, variable);
    namesIn.set(variable.collectionId, names);
  }
  const docById = new Map(doc.variables.map((variable) => [variable.id, variable]));
  const renaming = new Set<string>();
  for (const [id] of lives) {
    const existing = matches.get(id);
    if (existing && existing.name !== docById.get(id)?.name) renaming.add(existing.id);
  }
  const holderOf = (collection: CollectionKey, name: string) => {
    const figmaId = bindings.collections[collection];
    return figmaId ? namesIn.get(figmaId)?.get(name) : undefined;
  };
  const describeHolder = (holder: SnapshotVariable) =>
    holder.cssVar && !docIds.has(holder.cssVar)
      ? `--${holder.cssVar}, from an earlier import that this export no longer has`
      : "a variable the plugin does not manage";
  // Before any value is queued, so a forward alias to one of these is skipped too.
  for (const variable of doc.variables) {
    if (matches.has(variable.id)) continue;
    const holder = holderOf(variable.collectionId, variable.name);
    if (!holder || renaming.has(holder.id)) continue;
    const collectionName = docCollections.get(variable.collectionId)?.name ?? variable.collectionId;
    conflict(
      variable,
      `the name is taken in ${collectionName} by ${describeHolder(holder)}. Delete or rename it in Figma and import again.`,
    );
    blocked.add(variable.id);
  }

  const tempRenames: Op[] = [];
  const directRenames: Op[] = [];
  const finalRenames: Op[] = [];
  const createOps: Op[] = [];
  const propertyOps: Op[] = [];
  const valueOps: Op[] = [];
  const aliasOps = new Map<string, Extract<Op, { kind: "setAlias" }>[]>();
  const created: ReportEntry[] = [];
  const updated: UpdatedEntry[] = [];
  const unchanged: ReportEntry[] = [];
  const keptAliases: string[] = [];
  const spread: string[] = [];
  const blockedRenames: string[] = [];

  const modeLabel = (collection: DocCollection | undefined, mode: string) => {
    if (!collection || (collection.modes.length === 1 && collection.id === "base")) return "value";
    return `value (${collection.modes.find((entry) => entry.modeId === mode)?.name ?? mode})`;
  };

  /** Queue the writes for one mode; returns whether anything will change. */
  const writeValue = (
    variable: DocVariable,
    collection: CollectionKey,
    mode: string,
    desired: DocValue,
    current: unknown,
  ): boolean => {
    const modeName =
      docCollections.get(collection)?.modes.find((entry) => entry.modeId === mode)?.name ?? mode;
    if (isAlias(desired)) {
      if (blocked.has(desired.id)) {
        keptAliases.push(
          `"${variable.name}" keeps its ${modeName} value: it points at --${desired.id}, which was skipped.`,
        );
        return false;
      }
      if (sameAlias(current, bindings.variables[desired.id])) return false;
      const op = {
        kind: "setAlias" as const,
        id: variable.id,
        collection,
        mode,
        target: desired.id,
      };
      aliasOps.set(variable.id, [...(aliasOps.get(variable.id) ?? []), op]);
      return true;
    }
    if (sameLiteral(current, desired, variable.resolvedType)) return false;
    valueOps.push({ kind: "setValue", id: variable.id, collection, mode, value: desired });
    return true;
  };

  // ── 3–7. Variables ────────────────────────────────────────────────────────
  for (const variable of doc.variables) {
    if (blocked.has(variable.id)) continue;
    const existing = matches.get(variable.id);
    const docCollection = docCollections.get(variable.collectionId);
    if (!docCollection) continue;

    if (existing) {
      const where = lives.get(variable.id);
      if (!where) continue;
      const changes: string[] = [];
      if (adopted.has(variable.id)) {
        propertyOps.push({ kind: "tagVariable", id: variable.id });
        changes.push("adopted");
      }
      if (existing.name !== variable.name) {
        const holder = holderOf(where, variable.name);
        if (holder && !renaming.has(holder.id)) blockedRenames.push(existing.name);
        else if (holder) {
          tempRenames.push({
            kind: "renameVariable",
            id: variable.id,
            name: `${TEMP_PREFIX}/${variable.id.replace(/[.{}]/gu, "_")}`,
          });
          finalRenames.push({ kind: "renameVariable", id: variable.id, name: variable.name });
          changes.push("name");
        } else {
          directRenames.push({ kind: "renameVariable", id: variable.id, name: variable.name });
          changes.push("name");
        }
      }
      if (existing.description !== variable.description) {
        propertyOps.push({
          kind: "setDescription",
          id: variable.id,
          description: variable.description,
        });
        changes.push("description");
      }
      if (!sameScopes(existing.scopes, variable.scopes)) {
        propertyOps.push({ kind: "setScopes", id: variable.id, scopes: [...variable.scopes] });
        changes.push("scopes");
      }
      if (existing.web !== variable.codeSyntax.WEB) {
        propertyOps.push({ kind: "setCodeSyntax", id: variable.id, web: variable.codeSyntax.WEB });
        changes.push("code syntax");
      }
      if (where === variable.collectionId) {
        for (const mode of docCollection.modes) {
          const figmaMode = bindings.modes[where][mode.modeId];
          const current = figmaMode ? existing.valuesByMode[figmaMode] : undefined;
          const desired = variable.valuesByMode[mode.modeId] as DocValue;
          if (writeValue(variable, where, mode.modeId, desired, current))
            changes.push(modeLabel(docCollection, mode.modeId));
        }
      } else {
        // In Base in the file, in Theme in Figma: one value for every Theme mode.
        const theme = docCollections.get("theme");
        const desired = variable.valuesByMode[docCollection.defaultModeId] as DocValue;
        spread.push(variable.name);
        for (const mode of theme?.modes ?? []) {
          const figmaMode = bindings.modes.theme[mode.modeId];
          const current = figmaMode ? existing.valuesByMode[figmaMode] : undefined;
          if (writeValue(variable, "theme", mode.modeId, desired, current))
            changes.push(modeLabel(theme, mode.modeId));
        }
      }
      if (changes.length > 0) updated.push({ id: variable.id, name: variable.name, changes });
      else unchanged.push({ id: variable.id, name: variable.name });
      continue;
    }

    createOps.push({
      kind: "createVariable",
      id: variable.id,
      collection: variable.collectionId,
      name: variable.name,
      type: variable.resolvedType,
    });
    createOps.push({ kind: "tagVariable", id: variable.id });
    if (variable.description)
      propertyOps.push({
        kind: "setDescription",
        id: variable.id,
        description: variable.description,
      });
    if (!sameScopes(["ALL_SCOPES"], variable.scopes))
      propertyOps.push({ kind: "setScopes", id: variable.id, scopes: [...variable.scopes] });
    propertyOps.push({ kind: "setCodeSyntax", id: variable.id, web: variable.codeSyntax.WEB });
    for (const mode of docCollection.modes)
      writeValue(
        variable,
        variable.collectionId,
        mode.modeId,
        variable.valuesByMode[mode.modeId] as DocValue,
        undefined,
      );
    created.push({ id: variable.id, name: variable.name });
  }

  if (spread.length > 0)
    notes.push(
      `${spread.length} variables are in Base in this export but already in Theme in this file (${list(spread)}). The Plugin API cannot move them, so each one gets its single value in every Theme mode.`,
    );
  if (blockedRenames.length > 0)
    notes.push(
      `${list(blockedRenames)} kept ${blockedRenames.length === 1 ? "its" : "their"} name: another variable in the collection already has the new one.`,
    );
  notes.push(...keptAliases);

  // Targets first, so no write can close a cycle through a value about to change.
  const ordered: Op[] = [];
  const visited = new Set<string>();
  const visit = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);
    const ops = aliasOps.get(id) ?? [];
    for (const op of ops) visit(op.target);
    ordered.push(...ops);
  };
  for (const variable of doc.variables) visit(variable.id);

  const stale: ReportEntry[] = owned
    .filter((variable) => variable.cssVar !== null && !docIds.has(variable.cssVar))
    .map((variable) => ({ id: variable.cssVar as string, name: variable.name }));

  return {
    ops: [
      ...collectionOps,
      ...tagOps,
      ...tempRenames,
      ...directRenames,
      ...finalRenames,
      ...createOps,
      ...propertyOps,
      ...valueOps,
      ...ordered,
    ],
    report: {
      language: { ...doc.language },
      languageChange,
      collections,
      created,
      updated,
      unchanged,
      skipped,
      stale,
      notes,
    },
    bindings,
  };
}
