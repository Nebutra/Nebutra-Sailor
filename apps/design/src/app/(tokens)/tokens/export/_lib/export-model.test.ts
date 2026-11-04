import {
  type DtcgResolverDocument,
  type FigmaVariablesDocument,
  indexTokenModel,
  parseExportFileName,
  readCssVariables,
  readDtcgResolver,
  readDtcgTokens,
  serializeTokens,
  TOKEN_MODES,
} from "@nebutra/design-sync/serialize/formats";
import { getBuiltInBrandPackage } from "@nebutra/theme";
import { emitBrandCss } from "@nebutra/tokens/brand-package";
import { TOKEN_VALUES } from "@nebutra/tokens/values";
import { describe, expect, it } from "vitest";
import {
  EXPORT_INDEX_FILE,
  EXPORT_LANGUAGES,
  exportIndex,
  exportRouteFiles,
  languageTokenModel,
} from "./export-model";

const normal = (css: string) => css.replace(/\s+/gu, " ").trim().toLowerCase();

/**
 * Expand `var(--x)` (no fallback) from a table, repeatedly. The stylesheet
 * writes some aliases resolved and the export keeps them as references, so the
 * two are compared by what they come to, not by how they are written.
 */
function expand(css: string, lookup: (name: string) => string | undefined, depth = 0): string {
  if (depth > 16) return css;
  const next = css.replace(/var\(--([\w-]+)\)/gu, (whole, name: string) => lookup(name) ?? whole);
  return next === css ? css : expand(next, lookup, depth + 1);
}

function model(id: string) {
  const built = languageTokenModel(id);
  if (!built) throw new Error(`no model for ${id}`);
  return built;
}

describe("the factory export matches the shipped stylesheet", () => {
  const factory = model("factory");
  const byVar = indexTokenModel(factory).byVar;

  it("exports every variable styles.css declares", () => {
    const missing = Object.keys(TOKEN_VALUES)
      .map((name) => name.slice(2))
      .filter((name) => !byVar.has(name));
    expect(missing).toEqual([]);
  });

  it("gives each one the value styles.css gives it, unless recipe.css restates it", () => {
    const values = TOKEN_VALUES as Record<string, { light: string; dark?: string }>;
    const shipped = (name: string, mode: "light" | "dark") => {
      const entry = values[`--${name}`];
      return entry && (mode === "dark" ? (entry.dark ?? entry.light) : entry.light);
    };
    const exported = (name: string, mode: "light" | "dark") => byVar.get(name)?.values[mode].css;
    const drift: string[] = [];
    for (const name of Object.keys(values).map((key) => key.slice(2))) {
      const token = byVar.get(name);
      if (!token) continue;
      for (const mode of TOKEN_MODES) {
        if (token.origins[mode] === "recipe") continue;
        const ours = expand(token.values[mode].css, (ref) => exported(ref, mode));
        const theirs = expand(shipped(name, mode) ?? "", (ref) => shipped(ref, mode));
        if (normal(ours) !== normal(theirs)) {
          drift.push(`${mode} --${name}: ${ours} != ${theirs}`);
        }
      }
    }
    expect(drift).toEqual([]);
  });

  it("adds what recipe.css declares on top", () => {
    const recipe = factory.tokens.filter((token) => token.origins.light === "recipe");
    expect(recipe.length).toBeGreaterThan(0);
  });
});

describe.each(
  EXPORT_LANGUAGES.map((language) => [language.id, language] as const),
)("%s", (id, language) => {
  const built = model(id);
  const index = indexTokenModel(built);

  it("opens in the language's own default mode", () => {
    expect(built.defaultMode).toBe(language.defaultMode);
  });

  it("aliases only tokens that exist, and every token resolves", () => {
    const broken: string[] = [];
    for (const token of built.tokens) {
      for (const mode of TOKEN_MODES) {
        const value = token.values[mode];
        if (value.kind === "alias" && !index.byVar.has(value.target)) {
          broken.push(`${mode} ${token.cssVar} -> ${value.target}`);
        }
        if (index.resolve(token.cssVar, mode) === null) broken.push(`${mode} ${token.cssVar}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it("takes the language's skin over the defaults", () => {
    const brand = getBuiltInBrandPackage(id);
    if (!brand) {
      expect(built.tokens.some((token) => token.origins.light === "language")).toBe(false);
      return;
    }
    const skin = emitBrandCss(brand, { mode: "global" });
    const declared = [...skin.matchAll(/--([\w-]+)\s*:/gu)].map((match) => match[1] ?? "");
    const sample = declared.find((name) => index.byVar.has(name));
    expect(sample).toBeDefined();
    const token = index.byVar.get(sample ?? "");
    expect(token?.origins.light).toBe("language");
  });

  it("writes CSS that reads back to the model", () => {
    const read = readCssVariables(serializeTokens(built, "css", "both"));
    const drift: string[] = [];
    for (const token of built.tokens) {
      for (const mode of TOKEN_MODES) {
        if (read[mode].get(token.cssVar) !== token.values[mode].css) {
          drift.push(`${mode} ${token.cssVar}`);
        }
      }
    }
    expect(drift).toEqual([]);
  });

  it("writes DTCG whose aliases all resolve, in both modes", () => {
    const resolver = JSON.parse(serializeTokens(built, "dtcg", "both")) as DtcgResolverDocument;
    for (const mode of TOKEN_MODES) {
      const tokens = readDtcgResolver(resolver, mode);
      expect(tokens.size).toBeGreaterThan(100);
      const single = readDtcgTokens(JSON.parse(serializeTokens(built, "dtcg", mode)));
      expect([...single.keys()].sort()).toEqual([...tokens.keys()].sort());
    }
  });

  it("writes Figma aliases that point at variables of the same type", () => {
    const doc = JSON.parse(serializeTokens(built, "figma", "both")) as FigmaVariablesDocument;
    const byId = new Map(doc.variables.map((variable) => [variable.id, variable]));
    const modes = new Map(
      doc.collections.map((collection) => [
        collection.id,
        collection.modes.map((mode) => mode.modeId),
      ]),
    );
    const broken: string[] = [];
    for (const variable of doc.variables) {
      for (const modeId of modes.get(variable.collectionId) ?? []) {
        const value = variable.valuesByMode[modeId];
        if (value === undefined) broken.push(`${variable.id} has no ${modeId} value`);
        if (typeof value === "object" && value !== null && "type" in value) {
          const target = byId.get(value.id);
          if (target?.resolvedType !== variable.resolvedType) {
            broken.push(`${variable.id} -> ${value.id}`);
          }
        }
      }
    }
    expect(broken).toEqual([]);
    expect(doc.variables.length).toBeGreaterThan(100);
  });
});

describe("the fetchable files", () => {
  const files = exportRouteFiles();

  it("are named the way the parser reads them back", () => {
    for (const file of files) {
      if (file === EXPORT_INDEX_FILE) continue;
      const parsed = parseExportFileName(file);
      expect(parsed, file).not.toBeNull();
      expect(EXPORT_LANGUAGES.some((language) => language.id === parsed?.language)).toBe(true);
    }
    expect(new Set(files).size).toBe(files.length);
  });

  it("are all listed in the index", () => {
    const listed = exportIndex().files.map((entry) => entry.path.split("/").pop());
    expect(listed.sort()).toEqual(files.filter((file) => file !== EXPORT_INDEX_FILE).sort());
  });
});
