/**
 * Runs a plan against the Plugin API.
 *
 * Collections and modes go first and all-or-nothing: if Figma refuses one (a
 * plan's mode limit is the usual reason), what this run created is removed and
 * the import stops before any variable is touched. After that, each write
 * stands alone: a refused variable is recorded with Figma's message and the
 * rest carry on. A refused alias is retried once at the end, in case another
 * write in the same run had to land first.
 */

import type { CollectionHandle, VariableHandle, VariablesApi } from "./api";
import type { CollectionKey } from "./doc";
import type { ImportReport, Op, Plan } from "./plan";
import { type Handles, KEY, NAMESPACE } from "./snapshot";

export interface Failure {
  id: string;
  name: string;
  error: string;
}

export type ApplyResult =
  | { ok: true; report: ImportReport; failed: Failure[]; writes: number }
  | { ok: false; aborted: string; writes: number };

type CollectionOp = Extract<Op, { kind: "createCollection" | "renameMode" | "addMode" }>;
type VariableOp = Exclude<Op, CollectionOp | Extract<Op, { kind: "tagCollection" }>>;

const isCollectionOp = (op: Op): op is CollectionOp =>
  op.kind === "createCollection" || op.kind === "renameMode" || op.kind === "addMode";

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function apply(plan: Plan, api: VariablesApi, handles: Handles): ApplyResult {
  const collections = new Map<CollectionKey, CollectionHandle>();
  for (const [key, id] of Object.entries(plan.bindings.collections) as [CollectionKey, string][]) {
    const handle = handles.collections.get(id);
    if (handle) collections.set(key, handle);
  }
  const modes: Record<CollectionKey, Map<string, string>> = {
    base: new Map(Object.entries(plan.bindings.modes.base)),
    theme: new Map(Object.entries(plan.bindings.modes.theme)),
  };
  const variables = new Map<string, VariableHandle>();
  for (const [id, figmaId] of Object.entries(plan.bindings.variables)) {
    const handle = handles.variables.get(figmaId);
    if (handle) variables.set(id, handle);
  }
  let writes = 0;

  const collection = (key: CollectionKey): CollectionHandle => {
    const handle = collections.get(key);
    if (!handle) throw new Error(`the ${key} collection does not exist`);
    return handle;
  };
  const modeId = (key: CollectionKey, mode: string): string => {
    const id = modes[key].get(mode);
    if (!id) throw new Error(`mode "${mode}" does not exist in the ${key} collection`);
    return id;
  };
  const variable = (id: string): VariableHandle => {
    const handle = variables.get(id);
    if (!handle) throw new Error(`--${id} was not created`);
    return handle;
  };

  // ── Collections and modes: all or nothing ─────────────────────────────────
  const createdCollections: CollectionHandle[] = [];
  const addedModes: { collection: CollectionHandle; modeId: string }[] = [];
  for (const op of plan.ops.filter(isCollectionOp)) {
    try {
      if (op.kind === "createCollection") {
        const handle = api.createVariableCollection(op.name);
        createdCollections.push(handle);
        collections.set(op.collection, handle);
        modes[op.collection].set(op.initialMode, handle.defaultModeId);
      } else if (op.kind === "renameMode") {
        collection(op.collection).renameMode(modeId(op.collection, op.mode), op.name);
      } else {
        const handle = collection(op.collection);
        const id = handle.addMode(op.name);
        modes[op.collection].set(op.mode, id);
        if (!createdCollections.includes(handle))
          addedModes.push({ collection: handle, modeId: id });
      }
      writes += 1;
    } catch (error) {
      for (const added of addedModes.reverse()) added.collection.removeMode(added.modeId);
      for (const handle of createdCollections) handle.remove();
      const reason = message(error);
      const aborted =
        op.kind === "addMode" && /limit/iu.test(reason)
          ? `Figma would not add the "${op.name}" mode (${reason}). This Figma plan allows fewer modes per collection; import a single mode (Light or Dark) instead. Nothing was changed.`
          : `Figma refused to set up the ${op.collection} collection (${reason}). Nothing was changed.`;
      return { ok: false, aborted, writes };
    }
  }

  for (const op of plan.ops) {
    if (op.kind !== "tagCollection") continue;
    const handle = collection(op.collection);
    handle.setSharedPluginData(NAMESPACE, KEY.collection, op.collection);
    handle.setSharedPluginData(NAMESPACE, KEY.language, op.language);
    writes += 1;
  }

  // ── Variables: each write on its own ──────────────────────────────────────
  const failures = new Map<string, string>();
  const run = (op: VariableOp) => {
    switch (op.kind) {
      case "createVariable":
        variables.set(op.id, api.createVariable(op.name, collection(op.collection), op.type));
        return;
      case "renameVariable":
        variable(op.id).name = op.name;
        return;
      case "tagVariable":
        variable(op.id).setSharedPluginData(NAMESPACE, KEY.cssVar, op.id);
        return;
      case "setDescription":
        variable(op.id).description = op.description;
        return;
      case "setScopes":
        variable(op.id).scopes = [...op.scopes];
        return;
      case "setCodeSyntax":
        variable(op.id).setVariableCodeSyntax("WEB", op.web);
        return;
      case "setValue":
        variable(op.id).setValueForMode(modeId(op.collection, op.mode), op.value);
        return;
      case "setAlias":
        variable(op.id).setValueForMode(
          modeId(op.collection, op.mode),
          api.createVariableAlias(variable(op.target)),
        );
        return;
    }
  };

  const retry: VariableOp[] = [];
  for (const op of plan.ops) {
    if (isCollectionOp(op) || op.kind === "tagCollection" || failures.has(op.id)) continue;
    try {
      run(op);
      writes += 1;
    } catch (error) {
      if (op.kind === "setAlias" && variables.has(op.target)) retry.push(op);
      else failures.set(op.id, message(error));
    }
  }
  for (const op of retry) {
    if (failures.has(op.id)) continue;
    try {
      run(op);
      writes += 1;
    } catch (error) {
      failures.set(op.id, message(error));
    }
  }

  const names = new Map<string, string>();
  for (const entry of [...plan.report.created, ...plan.report.updated, ...plan.report.unchanged])
    names.set(entry.id, entry.name);
  const ok = <T extends { id: string }>(entries: T[]) =>
    entries.filter((entry) => !failures.has(entry.id));
  return {
    ok: true,
    report: {
      ...plan.report,
      created: ok(plan.report.created),
      updated: ok(plan.report.updated),
      unchanged: ok(plan.report.unchanged),
    },
    failed: [...failures].map(([id, error]) => ({ id, name: names.get(id) ?? id, error })),
    writes,
  };
}
