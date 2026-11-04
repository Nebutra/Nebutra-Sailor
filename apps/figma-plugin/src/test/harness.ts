import { apply } from "../core/apply";
import { type DocVariable, parseDocument, type VariablesDocument } from "../core/doc";
import { plan } from "../core/plan";
import { readSnapshot } from "../core/snapshot";
import type { FakeFigma } from "./fake-figma";

export function documentOf(input: unknown): VariablesDocument {
  const result = parseDocument(input);
  if (!result.ok) throw new Error(result.error);
  return result.document;
}

export async function planFor(fake: FakeFigma, input: unknown) {
  const { snapshot } = await readSnapshot(fake);
  return plan(documentOf(input), snapshot);
}

export async function importInto(fake: FakeFigma, input: unknown) {
  const { snapshot, handles } = await readSnapshot(fake);
  return apply(plan(documentOf(input), snapshot), fake, handles);
}

export async function importOk(fake: FakeFigma, input: unknown) {
  const result = await importInto(fake, input);
  if (!result.ok) throw new Error(result.aborted);
  return result;
}

type Spec = Partial<DocVariable> &
  Pick<DocVariable, "id"> & { value?: DocVariable["valuesByMode"][string] };

/**
 * A small document for one scenario. Theme variables take `light`/`dark`
 * (or `value` for both); Base variables take `value`.
 */
export function makeDoc(
  specs: Spec[],
  options: { language?: string; modes?: ("light" | "dark")[]; defaultMode?: "light" | "dark" } = {},
): VariablesDocument {
  const modes = options.modes ?? ["light", "dark"];
  const language = options.language ?? "vercel";
  return {
    format: "nebutra.figma-variables",
    version: 1,
    language: { id: language, name: language[0]?.toUpperCase() + language.slice(1) },
    generator: "test",
    collections: [
      {
        id: "base",
        name: "Base",
        modes: [{ modeId: "value", name: "Value" }],
        defaultModeId: "value",
      },
      {
        id: "theme",
        name: "Theme",
        modes: modes.map((mode) => ({ modeId: mode, name: mode === "light" ? "Light" : "Dark" })),
        defaultModeId: options.defaultMode ?? modes[0] ?? "light",
      },
    ],
    variables: specs.map(({ value, ...spec }) => {
      const collectionId = spec.collectionId ?? "theme";
      const resolvedType = spec.resolvedType ?? "FLOAT";
      const fallback =
        value ??
        (resolvedType === "STRING"
          ? "x"
          : resolvedType === "COLOR"
            ? { r: 0, g: 0, b: 0, a: 1 }
            : 1);
      const keys = collectionId === "base" ? ["value"] : modes;
      return {
        name: spec.id.replace(/-/gu, "/"),
        collectionId,
        resolvedType,
        description: "",
        scopes: [],
        codeSyntax: { WEB: `var(--${spec.id})` },
        valuesByMode: Object.fromEntries(keys.map((key) => [key, fallback])),
        ...spec,
      } as DocVariable;
    }),
    skipped: [],
  };
}

export const alias = (id: string) => ({ type: "VARIABLE_ALIAS" as const, id });
