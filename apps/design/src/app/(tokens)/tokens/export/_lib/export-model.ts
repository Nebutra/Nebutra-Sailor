/**
 * The token model per design language, for the export page and its files.
 *
 * Nothing here is a second source: the DTCG files are the ones Style
 * Dictionary builds styles.css from, the `styles` layer is `TOKEN_VALUES` (the
 * JS mirror of that styles.css) for the variables the DTCG files do not carry,
 * `recipe` is recipe.css as shipped, and `language` is the same `emitBrandCss`
 * output each `skins/<id>.css` is generated from. The serializers in
 * `@nebutra/design-sync` turn the result into each format.
 *
 * Imported only by the export route and its page, which are statically
 * generated, so the one fs read (recipe.css) runs at build time.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  buildTokenModel,
  cssLayer,
  EXPORT_MODE_CHOICES,
  type ExportModeChoice,
  exportFileName,
  exportFileNames,
  TOKEN_EXPORT_FORMATS,
  type TokenExportFormatId,
  type TokenMode,
  type TokenModel,
  valuesLayer,
} from "@nebutra/design-sync/serialize/formats";
import { pathToCssVarName } from "@nebutra/design-tokens/scripts/css-var-name.mjs";
import { deriveBorderTier } from "@nebutra/design-tokens/scripts/derive-border-tier.mjs";
import { deriveSpring } from "@nebutra/design-tokens/scripts/spring.mjs";
import core from "@nebutra/design-tokens/tokens/core.json";
import semantic from "@nebutra/design-tokens/tokens/semantic.json";
import dark from "@nebutra/design-tokens/tokens/themes/dark.json";
import light from "@nebutra/design-tokens/tokens/themes/light.json";
import { getBuiltInBrandPackage, LANGUAGE_REGISTRY } from "@nebutra/theme";
import { emitBrandCss } from "@nebutra/tokens/brand-package";
import { TOKEN_VALUES } from "@nebutra/tokens/values";

export interface ExportLanguage {
  id: string;
  name: string;
  /** The mode the language opens in, which its exports default to. */
  defaultMode: TokenMode;
}

export const EXPORT_LANGUAGES: readonly ExportLanguage[] = LANGUAGE_REGISTRY.languages.map(
  (language) => ({
    id: language.id,
    name: language.name,
    defaultMode: language.darkDefault ? "dark" : "light",
  }),
);

export const EXPORT_LANGUAGE_IDS = EXPORT_LANGUAGES.map((language) => language.id);

const RECIPE = join("packages", "design", "tokens", "recipe.css");

function readRecipe(): string {
  let dir = process.cwd();
  for (let up = 0; up < 6; up += 1) {
    const candidate = join(dir, RECIPE);
    if (existsSync(candidate)) return readFileSync(candidate, "utf8");
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(
    `[apps/design] Could not locate ${RECIPE} from ${process.cwd()}. ` +
      "The token exports include the recipe layer; they are not built without it.",
  );
}

let recipe: string | null = null;
const models = new Map<string, TokenModel>();

/** The token model of a design language; null for an id the registry does not have. */
export function languageTokenModel(id: string): TokenModel | null {
  const cached = models.get(id);
  if (cached) return cached;
  const language = EXPORT_LANGUAGES.find((entry) => entry.id === id);
  if (!language) return null;

  recipe ??= readRecipe();
  const brand = getBuiltInBrandPackage(id);
  const model = buildTokenModel({
    language: { id: language.id, name: language.name },
    defaultMode: language.defaultMode,
    sources: { core, semantic, light, dark },
    cssVarName: pathToCssVarName,
    derive: [deriveBorderTier, deriveSpring],
    layers: [
      valuesLayer("styles", TOKEN_VALUES, { fillOnly: true }),
      cssLayer("recipe", recipe),
      ...(brand ? [cssLayer("language", emitBrandCss(brand, { mode: "global" }))] : []),
    ],
  });
  models.set(id, model);
  return model;
}

export const EXPORT_BASE_PATH = "/tokens/export";
export const EXPORT_INDEX_FILE = "index.json";

export interface ExportIndexEntry {
  path: string;
  language: string;
  format: TokenExportFormatId;
  mode: ExportModeChoice;
}

/**
 * The discovery document at /tokens/export/index.json: every fetchable file,
 * so a plugin, the MCP server or a CLI can list them without knowing the
 * naming scheme.
 */
export function exportIndex() {
  const files: ExportIndexEntry[] = EXPORT_LANGUAGES.flatMap((language) =>
    TOKEN_EXPORT_FORMATS.flatMap((format) =>
      EXPORT_MODE_CHOICES.map((mode) => ({
        path: `${EXPORT_BASE_PATH}/${exportFileName(language.id, format.id, mode)}`,
        language: language.id,
        format: format.id,
        mode,
      })),
    ),
  );
  return {
    format: "nebutra.token-exports",
    version: 1,
    languages: EXPORT_LANGUAGES,
    formats: TOKEN_EXPORT_FORMATS.map(({ id, label, description, mime }) => ({
      id,
      label,
      description,
      mime,
    })),
    files,
  };
}

/** Every file the route serves, the index included. */
export function exportRouteFiles(): string[] {
  return [EXPORT_INDEX_FILE, ...exportFileNames(EXPORT_LANGUAGE_IDS)];
}
