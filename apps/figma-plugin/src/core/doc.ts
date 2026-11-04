/**
 * The design site's Figma Variables export, read defensively.
 *
 * The shape is the serializer's (`@nebutra/design-sync`, to-figma-variables.ts),
 * imported as types only so nothing of it reaches the plugin bundle. The file
 * comes over the network or from disk, so `parseDocument` checks everything
 * the importer relies on and names the first problem with the variable and
 * mode it is in. Fields it does not know are ignored, so a newer export with
 * extras still loads.
 */

import type {
  FigmaCollection,
  FigmaVariable,
  FigmaVariablesDocument,
} from "@nebutra/design-sync/serialize/formats";

export type VariablesDocument = FigmaVariablesDocument;
export type DocCollection = FigmaCollection;
export type DocVariable = FigmaVariable;
export type DocValue = DocVariable["valuesByMode"][string];
export type DocType = DocVariable["resolvedType"];
export type DocAlias = Extract<DocValue, { type: "VARIABLE_ALIAS" }>;
export type DocLiteral = Exclude<DocValue, DocAlias>;
export type CollectionKey = DocCollection["id"];
export type SkippedToken = VariablesDocument["skipped"][number];

export const FORMAT = "nebutra.figma-variables";
export const VERSION = 1;

const TYPES: readonly DocType[] = ["COLOR", "FLOAT", "STRING"];
const KEYS: readonly CollectionKey[] = ["base", "theme"];

export type ParseResult = { ok: true; document: VariablesDocument } | { ok: false; error: string };

export function isAlias(value: unknown): value is DocAlias {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { type?: unknown }).type === "VARIABLE_ALIAS" &&
    typeof (value as { id?: unknown }).id === "string"
  );
}

class DocumentError extends Error {}

function fail(message: string): never {
  throw new DocumentError(message);
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, where: string): string {
  if (typeof value !== "string") fail(`${where} is not text.`);
  return value;
}

function list(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) fail(`${where} is not a list.`);
  return value;
}

function readCollection(input: unknown, index: number): DocCollection {
  const where = `collections[${index}]`;
  if (!isRecord(input)) fail(`${where} is not an object.`);
  const id = input.id as CollectionKey;
  if (!KEYS.includes(id))
    fail(`${where} has id "${String(input.id)}"; expected "base" or "theme".`);
  const modes = list(input.modes, `Collection "${id}" modes`).map((mode, at) => {
    if (!isRecord(mode)) fail(`Collection "${id}" mode ${at} is not an object.`);
    return {
      modeId: text(mode.modeId, `Collection "${id}" mode ${at} id`),
      name: text(mode.name, `Collection "${id}" mode ${at} name`),
    };
  });
  if (modes.length === 0) fail(`Collection "${id}" has no modes.`);
  const seen = new Set<string>();
  for (const mode of modes) {
    const key = mode.name.toLowerCase();
    if (seen.has(mode.modeId) || seen.has(`name:${key}`))
      fail(`Collection "${id}" lists mode "${mode.name}" twice.`);
    seen.add(mode.modeId);
    seen.add(`name:${key}`);
  }
  const defaultModeId = text(input.defaultModeId, `Collection "${id}" default mode`);
  if (!modes.some((mode) => mode.modeId === defaultModeId))
    fail(`Collection "${id}" has default mode "${defaultModeId}", which is not one of its modes.`);
  return { id, name: text(input.name, `Collection "${id}" name`), modes, defaultModeId };
}

function readValue(value: unknown, type: DocType, where: string): DocValue {
  if (isAlias(value)) return { type: "VARIABLE_ALIAS", id: value.id };
  if (type === "FLOAT") {
    if (typeof value !== "number" || !Number.isFinite(value)) fail(`${where} is not a FLOAT.`);
    return value;
  }
  if (type === "STRING") {
    if (typeof value !== "string") fail(`${where} is not a STRING.`);
    return value;
  }
  const channel = (name: "r" | "g" | "b" | "a") => {
    const raw = isRecord(value) ? value[name] : undefined;
    if (name === "a" && raw === undefined) return 1;
    if (typeof raw !== "number" || raw < 0 || raw > 1)
      fail(`${where} is not a COLOR with channels from 0 to 1.`);
    return raw;
  };
  return { r: channel("r"), g: channel("g"), b: channel("b"), a: channel("a") };
}

function readVariable(
  input: unknown,
  index: number,
  collections: Map<string, DocCollection>,
): DocVariable {
  if (!isRecord(input)) fail(`variables[${index}] is not an object.`);
  const id = text(input.id, `variables[${index}] id`);
  const where = `Variable "${id}"`;
  if (!id) fail(`variables[${index}] has an empty id.`);
  const collection = collections.get(String(input.collectionId));
  if (!collection)
    fail(
      `${where} is in collection "${String(input.collectionId)}", which the file does not have.`,
    );
  const resolvedType = input.resolvedType as DocType;
  if (!TYPES.includes(resolvedType))
    fail(`${where} has type "${String(input.resolvedType)}"; expected COLOR, FLOAT or STRING.`);
  const name = text(input.name, `${where} name`);
  if (!name) fail(`${where} has an empty name.`);
  const scopes = list(input.scopes, `${where} scopes`).map((scope) =>
    text(scope, `${where} scope`),
  );
  const codeSyntax = isRecord(input.codeSyntax)
    ? input.codeSyntax
    : fail(`${where} has no codeSyntax.`);
  const values = isRecord(input.valuesByMode)
    ? input.valuesByMode
    : fail(`${where} has no valuesByMode.`);
  for (const mode of Object.keys(values))
    if (!collection.modes.some((entry) => entry.modeId === mode))
      fail(
        `${where} has a value for mode "${mode}", which collection "${collection.id}" does not have.`,
      );
  const valuesByMode: Record<string, DocValue> = {};
  for (const mode of collection.modes) {
    if (!(mode.modeId in values)) fail(`${where} has no value for mode "${mode.modeId}".`);
    valuesByMode[mode.modeId] = readValue(
      values[mode.modeId],
      resolvedType,
      `${where} in mode "${mode.modeId}"`,
    );
  }
  return {
    id,
    name,
    collectionId: collection.id,
    resolvedType,
    description: typeof input.description === "string" ? input.description : "",
    scopes: scopes as DocVariable["scopes"],
    codeSyntax: { WEB: text(codeSyntax.WEB, `${where} codeSyntax.WEB`) },
    valuesByMode,
  };
}

function readSkipped(input: unknown): SkippedToken[] {
  if (input === undefined) return [];
  return list(input, "skipped").map((entry, index) => {
    if (!isRecord(entry)) fail(`skipped[${index}] is not an object.`);
    const where = `skipped[${index}]`;
    return {
      cssVar: text(entry.cssVar, `${where} cssVar`),
      name: text(entry.name, `${where} name`),
      type: text(entry.type, `${where} type`),
      reason: text(entry.reason, `${where} reason`),
      ...(typeof entry.css === "string" ? { css: entry.css } : {}),
    };
  });
}

function read(input: unknown): VariablesDocument {
  if (!isRecord(input) || input.format !== FORMAT)
    fail(
      "This is not a Figma Variables export from the design site. Pick a <language>.figma.json file from its token export.",
    );
  if (typeof input.version !== "number") fail("The file has no version.");
  if (input.version > VERSION)
    fail(
      `The file is version ${input.version}; this plugin reads version ${VERSION}. Update the plugin and try again.`,
    );
  if (input.version !== VERSION)
    fail(`The file is version ${input.version}, which this plugin cannot read.`);
  const language = isRecord(input.language)
    ? input.language
    : fail("The file names no design language.");

  const collections = list(input.collections, "collections").map(readCollection);
  const byId = new Map<string, DocCollection>();
  for (const collection of collections) {
    if (byId.has(collection.id)) fail(`Collection "${collection.id}" appears twice.`);
    byId.set(collection.id, collection);
  }

  const variables = list(input.variables, "variables").map((entry, index) =>
    readVariable(entry, index, byId),
  );
  const ids = new Map<string, DocVariable>();
  const names = new Set<string>();
  for (const variable of variables) {
    if (ids.has(variable.id)) fail(`Variable "${variable.id}" appears twice.`);
    ids.set(variable.id, variable);
    const key = `${variable.collectionId}/${variable.name}`;
    if (names.has(key))
      fail(`The name "${variable.name}" is used twice in collection "${variable.collectionId}".`);
    names.add(key);
  }
  for (const variable of variables)
    for (const [mode, value] of Object.entries(variable.valuesByMode)) {
      if (!isAlias(value)) continue;
      const target = ids.get(value.id);
      const where = `Variable "${variable.id}" in mode "${mode}"`;
      if (!target) fail(`${where} points at "${value.id}", which the file does not have.`);
      if (target.id === variable.id) fail(`${where} points at itself.`);
      if (target.resolvedType !== variable.resolvedType)
        fail(
          `${where} is ${variable.resolvedType} but points at "${target.id}", which is ${target.resolvedType}.`,
        );
    }

  return {
    format: FORMAT,
    version: VERSION,
    language: { id: text(language.id, "language id"), name: text(language.name, "language name") },
    generator: typeof input.generator === "string" ? input.generator : "",
    collections,
    variables,
    skipped: readSkipped(input.skipped),
  };
}

export function parseDocument(input: unknown): ParseResult {
  try {
    return { ok: true, document: read(input) };
  } catch (error) {
    if (error instanceof DocumentError) return { ok: false, error: error.message };
    throw error;
  }
}
