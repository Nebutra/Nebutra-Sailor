/**
 * The token export formats, one registry for every consumer: the design site's
 * export page and its fetchable files, Sailor Studio, the MCP server and CLIs.
 *
 * File names are part of the contract (they are URLs on the design site):
 *
 *   <language>.resolver.json        DTCG resolver document, light + dark
 *   <language>.<mode>.tokens.json   DTCG token file, one mode
 *   <language>[.<mode>].figma.json  Figma Variables document
 *   <language>[.<mode>].tailwind.css
 *   <language>[.<mode>].css
 *
 * Without a mode the file carries both modes.
 */

import { toCssVariables } from "./to-css-variables";
import { toDtcgResolver, toDtcgTokens } from "./to-dtcg";
import { toFigmaVariables } from "./to-figma-variables";
import { toTailwindTheme } from "./to-tailwind-theme";
import { TOKEN_MODES, type TokenMode, type TokenModel } from "./token-model";

export type TokenExportFormatId = "dtcg" | "figma" | "tailwind" | "css";

export interface TokenExportFormat {
  id: TokenExportFormatId;
  label: string;
  /** One plain sentence for pickers. */
  description: string;
  mime: string;
  /** Code language for syntax display. */
  language: "json" | "css";
  serialize(model: TokenModel, modes: readonly TokenMode[]): string;
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export const TOKEN_EXPORT_FORMATS: readonly TokenExportFormat[] = [
  {
    id: "dtcg",
    label: "W3C DTCG",
    description:
      "Design Tokens Community Group format 2025.10. Both modes come as a resolver document.",
    mime: "application/json",
    language: "json",
    serialize: (model, modes) =>
      json(modes.length === 1 ? toDtcgTokens(model, modes[0] ?? "light") : toDtcgResolver(model)),
  },
  {
    id: "figma",
    label: "Figma Variables",
    description: "Collections, modes and aliases for a Figma plugin to import.",
    mime: "application/json",
    language: "json",
    serialize: (model, modes) => json(toFigmaVariables(model, { modes })),
  },
  {
    id: "tailwind",
    label: "Tailwind v4",
    description: "An @theme stylesheet to import after tailwindcss.",
    mime: "text/css",
    language: "css",
    serialize: (model, modes) => toTailwindTheme(model, { modes }),
  },
  {
    id: "css",
    label: "CSS variables",
    description: "Plain custom properties on :root and .dark.",
    mime: "text/css",
    language: "css",
    serialize: (model, modes) => toCssVariables(model, { modes }),
  },
];

export function tokenExportFormat(id: TokenExportFormatId): TokenExportFormat {
  const format = TOKEN_EXPORT_FORMATS.find((entry) => entry.id === id);
  if (!format) throw new Error(`Unknown token export format: ${id}`);
  return format;
}

/** `light` / `dark` alone, or both. */
export type ExportModeChoice = TokenMode | "both";

export const EXPORT_MODE_CHOICES: readonly ExportModeChoice[] = ["both", "light", "dark"];

export function modesOf(choice: ExportModeChoice): TokenMode[] {
  return choice === "both" ? [...TOKEN_MODES] : [choice];
}

const SUFFIX: Record<TokenExportFormatId, string> = {
  dtcg: "tokens.json",
  figma: "figma.json",
  tailwind: "tailwind.css",
  css: "css",
};

export function exportFileName(
  languageId: string,
  format: TokenExportFormatId,
  choice: ExportModeChoice,
): string {
  if (format === "dtcg" && choice === "both") return `${languageId}.resolver.json`;
  return choice === "both"
    ? `${languageId}.${SUFFIX[format]}`
    : `${languageId}.${choice}.${SUFFIX[format]}`;
}

export interface ExportFile {
  language: string;
  format: TokenExportFormatId;
  mode: ExportModeChoice;
}

/** The inverse of {@link exportFileName}; null for any name it would not produce. */
export function parseExportFileName(file: string): ExportFile | null {
  const match =
    /^([a-z0-9][a-z0-9-]*)(?:\.(light|dark))?\.(resolver\.json|tokens\.json|figma\.json|tailwind\.css|css)$/u.exec(
      file,
    );
  if (!match) return null;
  const [, language = "", mode, suffix] = match;
  const choice: ExportModeChoice = (mode as TokenMode | undefined) ?? "both";
  const format: TokenExportFormatId | null =
    suffix === "resolver.json"
      ? choice === "both"
        ? "dtcg"
        : null
      : suffix === "tokens.json"
        ? choice === "both"
          ? null
          : "dtcg"
        : suffix === "figma.json"
          ? "figma"
          : suffix === "tailwind.css"
            ? "tailwind"
            : "css";
  return format ? { language, format, mode: choice } : null;
}

/** Every file name for a set of languages, in a stable order. */
export function exportFileNames(languageIds: readonly string[]): string[] {
  return languageIds.flatMap((language) =>
    TOKEN_EXPORT_FORMATS.flatMap((format) =>
      EXPORT_MODE_CHOICES.map((choice) => exportFileName(language, format.id, choice)),
    ),
  );
}

export function serializeTokens(
  model: TokenModel,
  format: TokenExportFormatId,
  choice: ExportModeChoice,
): string {
  return tokenExportFormat(format).serialize(model, modesOf(choice));
}

export { readCssVariables, toCssVariables } from "./to-css-variables";
export {
  type DtcgResolverDocument,
  type DtcgTree,
  readDtcgResolver,
  readDtcgTokens,
  toDtcgResolver,
  toDtcgTokens,
} from "./to-dtcg";
export {
  FIGMA_SCOPES_BY_TYPE,
  type FigmaCollection,
  type FigmaVariable,
  type FigmaVariablesDocument,
  toFigmaVariables,
} from "./to-figma-variables";
export { tailwindNamespace, toTailwindTheme } from "./to-tailwind-theme";
export {
  type BuildTokenModelInput,
  buildTokenModel,
  type CssLayer,
  cssLayer,
  indexTokenModel,
  type ModelToken,
  type ModelTokenType,
  type ModelValue,
  readModeBlocks,
  TOKEN_MODES,
  type TokenMode,
  type TokenModel,
  type TokenOrigin,
  type TokenTree,
  valuesLayer,
} from "./token-model";
