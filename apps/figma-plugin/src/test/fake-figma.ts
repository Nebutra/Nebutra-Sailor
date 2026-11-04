/**
 * A fake `figma.variables`, strict where the real one is strict, so the tests
 * fail where Figma would throw:
 *
 *   - variable names are unique per collection;
 *   - scopes must be valid for the variable's type (the serializer's table);
 *   - values must match the type; aliases need a target of the same type and
 *     must not close a cycle;
 *   - `addMode` throws past a mode limit, with Figma's message;
 *   - FLOAT values and colour channels come back as float32, as Figma stores them;
 *   - a new mode starts with a copy of the default mode's values.
 *
 * Every write is logged in `calls`, so tests can assert order and count writes.
 */

import { FIGMA_SCOPES_BY_TYPE } from "@nebutra/design-sync/serialize/formats";
import type { AliasValue, CollectionHandle, VariableHandle, VariablesApi } from "../core/api";

type FakeType = "COLOR" | "FLOAT" | "STRING";
type FakeValue =
  | { r: number; g: number; b: number; a: number }
  | number
  | string
  | { type: "VARIABLE_ALIAS"; id: string };

const DEFAULT_VALUE: Record<FakeType, FakeValue> = {
  COLOR: { r: 0, g: 0, b: 0, a: 1 },
  FLOAT: 0,
  STRING: "",
};

interface FakeOptions {
  /** Figma's free plan allows one mode per collection; paid plans more. */
  modeLimit?: number;
}

class PluginData {
  readonly data = new Map<string, string>();
  constructor(
    private readonly fake: FakeFigma,
    private readonly label: () => string,
  ) {}
  getSharedPluginData(namespace: string, key: string): string {
    return this.data.get(`${namespace}:${key}`) ?? "";
  }
  setSharedPluginData(namespace: string, key: string, value: string): void {
    this.fake.write(`pluginData ${this.label()} ${key}=${value}`);
    if (value === "") this.data.delete(`${namespace}:${key}`);
    else this.data.set(`${namespace}:${key}`, value);
  }
}

export class FakeCollection implements CollectionHandle {
  readonly id: string;
  readonly isExtension: boolean;
  readonly remote: boolean;
  modes: { modeId: string; name: string }[] = [];
  removed = false;
  private readonly pluginData: PluginData;
  private currentName: string;

  constructor(
    private readonly fake: FakeFigma,
    name: string,
    flags: { remote?: boolean; isExtension?: boolean } = {},
  ) {
    this.id = fake.nextId("VariableCollectionId");
    this.currentName = name;
    this.remote = flags.remote ?? false;
    this.isExtension = flags.isExtension ?? false;
    this.modes.push({ modeId: fake.nextId("mode"), name: "Mode 1" });
    this.pluginData = new PluginData(fake, () => this.currentName);
  }

  get name(): string {
    return this.currentName;
  }
  set name(value: string) {
    this.fake.write(`renameCollection ${this.currentName} -> ${value}`);
    this.currentName = value;
  }
  get defaultModeId(): string {
    return this.modes[0]?.modeId ?? "";
  }
  get variables(): FakeVariable[] {
    return this.fake.variables.filter(
      (variable) => variable.collection === this && !variable.removed,
    );
  }

  addMode(name: string): string {
    this.fake.write(`addMode ${this.currentName} ${name}`);
    if (this.modes.length >= this.fake.modeLimit)
      throw new Error(`in addMode: Limited to ${this.fake.modeLimit} modes only`);
    const modeId = this.fake.nextId("mode");
    this.modes.push({ modeId, name });
    for (const variable of this.variables)
      variable.values.set(modeId, variable.values.get(this.defaultModeId) as FakeValue);
    return modeId;
  }
  renameMode(modeId: string, name: string): void {
    this.fake.write(`renameMode ${this.currentName} ${this.modeName(modeId)} -> ${name}`);
    const mode = this.modes.find((entry) => entry.modeId === modeId);
    if (!mode) throw new Error(`in renameMode: no mode ${modeId}`);
    mode.name = name;
  }
  removeMode(modeId: string): void {
    this.fake.write(`removeMode ${this.currentName} ${this.modeName(modeId)}`);
    this.modes = this.modes.filter((entry) => entry.modeId !== modeId);
    for (const variable of this.variables) variable.values.delete(modeId);
  }
  remove(): void {
    this.fake.write(`removeCollection ${this.currentName}`);
    this.removed = true;
    for (const variable of this.variables) variable.removed = true;
  }
  modeName(modeId: string): string {
    return this.modes.find((entry) => entry.modeId === modeId)?.name ?? modeId;
  }
  getSharedPluginData(namespace: string, key: string): string {
    return this.pluginData.getSharedPluginData(namespace, key);
  }
  setSharedPluginData(namespace: string, key: string, value: string): void {
    this.pluginData.setSharedPluginData(namespace, key, value);
  }
}

export class FakeVariable implements VariableHandle {
  readonly id: string;
  readonly remote = false;
  readonly values = new Map<string, FakeValue>();
  removed = false;
  private readonly pluginData: PluginData;
  private currentName: string;
  private currentDescription = "";
  private currentScopes: string[] = ["ALL_SCOPES"];
  private readonly syntax: { WEB?: string } = {};

  constructor(
    private readonly fake: FakeFigma,
    name: string,
    readonly collection: FakeCollection,
    readonly resolvedType: FakeType,
  ) {
    this.id = fake.nextId("VariableID");
    this.currentName = name;
    for (const mode of collection.modes) this.values.set(mode.modeId, DEFAULT_VALUE[resolvedType]);
    this.pluginData = new PluginData(fake, () => this.currentName);
  }

  get variableCollectionId(): string {
    return this.collection.id;
  }
  get name(): string {
    return this.currentName;
  }
  set name(value: string) {
    this.fake.write(`renameVariable ${this.currentName} -> ${value}`);
    this.fake.assertNameFree(this.collection, value, this);
    this.currentName = value;
  }
  get description(): string {
    return this.currentDescription;
  }
  set description(value: string) {
    this.fake.write(`description ${this.currentName}`);
    this.currentDescription = value;
  }
  get scopes(): string[] {
    return [...this.currentScopes];
  }
  set scopes(value: string[]) {
    this.fake.write(`scopes ${this.currentName} ${value.join(",")}`);
    const valid: readonly string[] = FIGMA_SCOPES_BY_TYPE[this.resolvedType];
    const invalid = value.filter((scope) => !valid.includes(scope));
    if (invalid.length)
      throw new Error(`Invalid scopes for ${this.resolvedType}: ${invalid.join(", ")}`);
    this.currentScopes = [...value];
  }
  get codeSyntax(): { WEB?: string } {
    return { ...this.syntax };
  }
  get valuesByMode(): Record<string, unknown> {
    return Object.fromEntries(
      [...this.values].map(([mode, value]) => [mode, structuredCopy(value)]),
    );
  }

  setVariableCodeSyntax(platform: "WEB", value: string): void {
    this.fake.write(`codeSyntax ${this.currentName} ${value}`);
    this.syntax[platform] = value;
  }
  setValueForMode(modeId: string, value: unknown): void {
    const mode = this.collection.modeName(modeId);
    const alias = isFakeAlias(value);
    this.fake.write(
      alias
        ? `setAlias ${this.currentName} ${mode} -> ${this.fake.variableById(value.id)?.name ?? value.id}`
        : `setValue ${this.currentName} ${mode}`,
    );
    if (!this.values.has(modeId))
      throw new Error(`in setValueForMode: mode ${modeId} is not in the collection`);
    if (alias) {
      const target = this.fake.variableById(value.id);
      if (!target) throw new Error("in setValueForMode: alias target does not exist");
      if (target.resolvedType !== this.resolvedType)
        throw new Error("in setValueForMode: alias target has a different type");
      if (this.fake.reaches(target, modeId, this))
        throw new Error("in setValueForMode: alias cycle detected");
      this.values.set(modeId, { type: "VARIABLE_ALIAS", id: target.id });
      return;
    }
    this.values.set(modeId, storeValue(this.resolvedType, value));
  }
  remove(): void {
    this.fake.write(`removeVariable ${this.currentName}`);
    this.removed = true;
  }
  getSharedPluginData(namespace: string, key: string): string {
    return this.pluginData.getSharedPluginData(namespace, key);
  }
  setSharedPluginData(namespace: string, key: string, value: string): void {
    this.pluginData.setSharedPluginData(namespace, key, value);
  }
}

function isFakeAlias(value: unknown): value is { type: "VARIABLE_ALIAS"; id: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { type?: unknown }).type === "VARIABLE_ALIAS"
  );
}

function structuredCopy(value: FakeValue): FakeValue {
  return typeof value === "object" ? { ...value } : value;
}

function storeValue(type: FakeType, value: unknown): FakeValue {
  if (type === "FLOAT") {
    if (typeof value !== "number" || !Number.isFinite(value))
      throw new Error("in setValueForMode: expected a number");
    return Math.fround(value);
  }
  if (type === "STRING") {
    if (typeof value !== "string") throw new Error("in setValueForMode: expected a string");
    return value;
  }
  const color = value as { r?: unknown; g?: unknown; b?: unknown; a?: unknown };
  if (
    typeof color !== "object" ||
    color === null ||
    [color.r, color.g, color.b].some((c) => typeof c !== "number")
  )
    throw new Error("in setValueForMode: expected a colour");
  return {
    r: Math.fround(color.r as number),
    g: Math.fround(color.g as number),
    b: Math.fround(color.b as number),
    a: Math.fround(typeof color.a === "number" ? color.a : 1),
  };
}

export class FakeFigma implements VariablesApi {
  readonly collections: FakeCollection[] = [];
  readonly variables: FakeVariable[] = [];
  readonly calls: string[] = [];
  readonly modeLimit: number;
  /** Throw on the write whose log line matches, the way Figma throws on bad input. */
  failWhen: ((call: string) => boolean) | null = null;
  private counter = 0;

  constructor(options: FakeOptions = {}) {
    this.modeLimit = options.modeLimit ?? 40;
  }

  nextId(prefix: string): string {
    this.counter += 1;
    return `${prefix}:${this.counter}`;
  }
  write(call: string): void {
    this.calls.push(call);
    if (this.failWhen?.(call)) throw new Error(`Figma refused: ${call}`);
  }
  resetLog(): void {
    this.calls.length = 0;
  }

  async getLocalVariableCollectionsAsync(): Promise<FakeCollection[]> {
    return this.collections.filter((collection) => !collection.removed && !collection.remote);
  }
  async getLocalVariablesAsync(): Promise<FakeVariable[]> {
    return this.variables.filter((variable) => !variable.removed && !variable.collection.remote);
  }
  createVariableCollection(name: string): FakeCollection {
    this.write(`createCollection ${name}`);
    const collection = new FakeCollection(this, name);
    this.collections.push(collection);
    return collection;
  }
  createVariable(
    name: string,
    collection: CollectionHandle,
    type: "COLOR" | "FLOAT" | "STRING",
  ): FakeVariable {
    this.write(`createVariable ${collection.name} ${name}`);
    const owner = this.collections.find((entry) => entry === collection);
    if (!owner || owner.removed) throw new Error("in createVariable: unknown collection");
    this.assertNameFree(owner, name, null);
    const variable = new FakeVariable(this, name, owner, type);
    this.variables.push(variable);
    return variable;
  }
  createVariableAlias(variable: VariableHandle): AliasValue {
    return { type: "VARIABLE_ALIAS", id: variable.id };
  }

  /** A collection the user (or a library) already has, without logging. */
  seedCollection(
    name: string,
    modes: string[] = ["Mode 1"],
    flags: { remote?: boolean; isExtension?: boolean } = {},
  ) {
    const collection = new FakeCollection(this, name, flags);
    collection.modes = modes.map((mode) => ({ modeId: this.nextId("mode"), name: mode }));
    this.collections.push(collection);
    return collection;
  }
  seedVariable(collection: FakeCollection, name: string, type: FakeType): FakeVariable {
    const variable = new FakeVariable(this, name, collection, type);
    this.variables.push(variable);
    return variable;
  }

  assertNameFree(collection: FakeCollection, name: string, self: FakeVariable | null): void {
    if (collection.variables.some((variable) => variable !== self && variable.name === name))
      throw new Error(`Variable name "${name}" already exists in ${collection.name}`);
  }
  variableById(id: string): FakeVariable | undefined {
    return this.variables.find((variable) => variable.id === id && !variable.removed);
  }
  /** Whether following aliases from `start` in `modeId` arrives at `goal`. */
  reaches(start: FakeVariable, modeId: string, goal: FakeVariable): boolean {
    const seen = new Set<FakeVariable>();
    let current: FakeVariable | undefined = start;
    let mode = modeId;
    while (current && !seen.has(current)) {
      if (current === goal) return true;
      seen.add(current);
      const value =
        current.values.get(mode) ?? current.values.get(current.collection.defaultModeId);
      if (!isFakeAlias(value)) return false;
      const next = this.variableById(value.id);
      if (next && next.collection !== current.collection) mode = next.collection.defaultModeId;
      current = next;
    }
    return false;
  }

  // ── Readable views for assertions ─────────────────────────────────────────

  live(): FakeCollection[] {
    return this.collections.filter((collection) => !collection.removed);
  }
  collection(name: string): FakeCollection | undefined {
    return this.live().find((collection) => collection.name === name);
  }
  variable(collection: string, name: string): FakeVariable | undefined {
    return this.collection(collection)?.variables.find((variable) => variable.name === name);
  }
  /** `{ Light: value, Dark: value }`, aliases shown as `-> <target name>`. */
  valuesByName(variable: FakeVariable | undefined): Record<string, unknown> {
    if (!variable) return {};
    return Object.fromEntries(
      variable.collection.modes.map((mode) => {
        const value = variable.values.get(mode.modeId);
        return [mode.name, isFakeAlias(value) ? `-> ${this.variableById(value.id)?.name}` : value];
      }),
    );
  }
  writes(prefix?: string): string[] {
    return prefix ? this.calls.filter((call) => call.startsWith(prefix)) : [...this.calls];
  }
}
