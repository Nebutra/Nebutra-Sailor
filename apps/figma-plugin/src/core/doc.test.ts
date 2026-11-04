import { describe, expect, it } from "vitest";
import linear from "../__fixtures__/linear.figma.json";
import vercelDark from "../__fixtures__/vercel.dark.figma.json";
import vercel from "../__fixtures__/vercel.figma.json";
import vercelLight from "../__fixtures__/vercel.light.figma.json";
import { FORMAT, isAlias, parseDocument, VERSION } from "./doc";

// biome-ignore lint/suspicious/noExplicitAny: tests break the shape on purpose
const copy = (value: unknown): any => JSON.parse(JSON.stringify(value));

function error(input: unknown): string {
  const result = parseDocument(input);
  if (result.ok) throw new Error("expected the document to be rejected");
  return result.error;
}

describe("parseDocument", () => {
  it("accepts every file the design site serves", () => {
    for (const file of [vercel, vercelLight, vercelDark, linear]) {
      const result = parseDocument(file);
      expect(result.ok, result.ok ? "" : result.error).toBe(true);
    }
  });

  it("keeps the content as served", () => {
    const result = parseDocument(vercel);
    if (!result.ok) throw new Error(result.error);
    expect(result.document.format).toBe(FORMAT);
    expect(result.document.version).toBe(VERSION);
    expect(result.document.language).toEqual({ id: "vercel", name: "Vercel" });
    expect(result.document.variables).toHaveLength(vercel.variables.length);
    expect(result.document.skipped).toEqual(vercel.skipped);
    const primary = result.document.variables.find((variable) => variable.id === "primary");
    expect(primary).toEqual(vercel.variables.find((variable) => variable.id === "primary"));
  });

  it("ignores fields it does not know, so a newer export with extras still loads", () => {
    const doc = copy(vercel);
    doc.extra = true;
    doc.variables[0].extra = { anything: 1 };
    expect(parseDocument(doc).ok).toBe(true);
  });

  it("says plainly when the file is something else", () => {
    expect(error("not json")).toMatch(/not a Figma Variables export/);
    expect(error({ format: "dtcg" })).toMatch(/not a Figma Variables export/);
  });

  it("asks for a newer plugin when the file's version is ahead", () => {
    expect(error({ ...copy(vercel), version: VERSION + 1 })).toMatch(
      /version 2.*update the plugin/i,
    );
  });

  it("names the variable and mode when a value does not match the type", () => {
    const doc = copy(vercel);
    const index = doc.variables.findIndex((variable: { id: string }) => variable.id === "primary");
    doc.variables[index].valuesByMode.dark = 12;
    expect(error(doc)).toMatch(/"primary".*"dark".*COLOR/);
  });

  it("rejects a colour channel outside 0 to 1", () => {
    const doc = copy(vercel);
    doc.variables[0].valuesByMode.value = { r: 255, g: 0, b: 0, a: 1 };
    expect(error(doc)).toMatch(/nebutra-blue-50/);
  });

  it("rejects a value for a mode the collection does not have, and a missing one", () => {
    const extra = copy(vercelLight);
    const theme = extra.variables.find(
      (variable: { collectionId: string }) => variable.collectionId === "theme",
    );
    theme.valuesByMode.dark = theme.valuesByMode.light;
    expect(error(extra)).toMatch(/"dark"/);

    const missing = copy(vercel);
    const primary = missing.variables.find((variable: { id: string }) => variable.id === "primary");
    delete primary.valuesByMode.dark;
    expect(error(missing)).toMatch(/"primary".*no value for mode "dark"/);
  });

  it("rejects an alias to a variable the file does not have, or of another type", () => {
    const dangling = copy(vercel);
    const holder = dangling.variables.find((variable: { valuesByMode: object }) =>
      Object.values(variable.valuesByMode).some(isAlias),
    );
    const mode = Object.keys(holder.valuesByMode).find((key) => isAlias(holder.valuesByMode[key]));
    holder.valuesByMode[mode as string] = { type: "VARIABLE_ALIAS", id: "nope" };
    expect(error(dangling)).toMatch(/"nope"/);

    const mistyped = copy(vercel);
    const color = mistyped.variables.find(
      (variable: { resolvedType: string }) => variable.resolvedType === "COLOR",
    );
    const font = mistyped.variables.find(
      (variable: { resolvedType: string }) => variable.resolvedType === "STRING",
    );
    color.valuesByMode = Object.fromEntries(
      Object.keys(color.valuesByMode).map((key) => [key, { type: "VARIABLE_ALIAS", id: font.id }]),
    );
    expect(error(mistyped)).toMatch(/STRING/);
  });

  it("rejects duplicate ids and duplicate names in one collection", () => {
    const ids = copy(vercel);
    ids.variables.push({ ...ids.variables[0], name: "another/name" });
    expect(error(ids)).toMatch(/twice/);

    const names = copy(vercel);
    names.variables.push({ ...names.variables[0], id: "another-id" });
    expect(error(names)).toMatch(/twice/);
  });

  it("rejects a collection whose default mode is not one of its modes", () => {
    const doc = copy(vercel);
    doc.collections[1].defaultModeId = "dim";
    expect(error(doc)).toMatch(/default mode "dim"/);
  });
});

describe("isAlias", () => {
  it("tells an alias from a literal", () => {
    expect(isAlias({ type: "VARIABLE_ALIAS", id: "x" })).toBe(true);
    expect(isAlias({ r: 0, g: 0, b: 0, a: 1 })).toBe(false);
    expect(isAlias(4)).toBe(false);
    expect(isAlias("VARIABLE_ALIAS")).toBe(false);
  });
});
