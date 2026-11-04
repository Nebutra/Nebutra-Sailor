/**
 * The fs half of the component design tokens: reads the library source and the
 * stylesheet chain at build time and hands them to the pure derivation in
 * component-tokens.ts.
 *
 * Imported only by the statically rendered component pages (and tests), like
 * ui-source.ts, so the reads run once per build.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { getBuiltInBrandPackage, LANGUAGE_REGISTRY } from "@nebutra/theme";
import { emitBrandCss } from "@nebutra/tokens/brand-package";
import {
  type ComponentToken,
  type CssIndex,
  collectSource,
  indexCss,
  type SourceHost,
  tokensForCode,
} from "./component-tokens";
import { COMPONENTS, type ComponentEntry } from "./registry";
import { repoPath, UI_SRC } from "./ui-source";

// packages/design/ui/src → repo root
const REPO_ROOT = resolve(UI_SRC, "..", "..", "..", "..");

function read(file: string): string | null {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

/** Tailwind's default theme, from whichever node_modules this build resolves it in. */
function tailwindTheme(): string | null {
  let dir = process.cwd();
  for (let up = 0; up < 6; up += 1) {
    const candidate = join(dir, "node_modules", "tailwindcss", "theme.css");
    if (existsSync(candidate)) return read(candidate);
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

/**
 * The chain `@nebutra/ui/styles/preset.css` imports, in its order. Tailwind's
 * default theme is optional: without it the default-theme reads (`--spacing`,
 * `--font-weight-*`) are not listed, and nothing else changes.
 */
export const CSS_SOURCES = [
  "node_modules/tailwindcss/theme.css",
  "packages/design/tokens/styles.css",
  "packages/design/tokens/project.css",
  "packages/design/tokens/recipe.css",
] as const;

let cachedIndex: CssIndex | null = null;

export function cssIndex(): CssIndex {
  if (cachedIndex) return cachedIndex;
  const sources = [
    tailwindTheme(),
    ...CSS_SOURCES.slice(1).map((relative) => read(join(REPO_ROOT, relative))),
  ].filter((css): css is string => css !== null);
  cachedIndex = indexCss(sources);
  return cachedIndex;
}

const EXTS = [".ts", ".tsx"];

const host: SourceHost = {
  read,
  resolve(from, spec) {
    if (!spec.startsWith(".")) return null;
    const base = resolve(dirname(from), spec);
    for (const ext of EXTS) if (existsSync(base + ext)) return base + ext;
    for (const ext of EXTS) {
      const index = join(base, `index${ext}`);
      if (existsSync(index)) return index;
    }
    return null;
  },
};

const ENTRY_FILES = new Set(COMPONENTS.map((entry) => resolve(UI_SRC, entry.entry)));
const GENERIC_DIRS = ["utils", "hooks", "lib"].map((dir) => `${join(UI_SRC, dir)}${sep}`);

export interface ComponentTokenReport {
  tokens: ComponentToken[];
  /** Repo-relative files the tokens were read from, the entry first. */
  files: string[];
}

/** The variables a catalog component reads, derived from its source. */
export function componentTokens(entry: ComponentEntry): ComponentTokenReport {
  const own = resolve(UI_SRC, entry.entry);
  const isBoundary = (file: string) =>
    (file !== own && ENTRY_FILES.has(file)) ||
    GENERIC_DIRS.some((dir) => file.startsWith(dir)) ||
    /[\\/]index\.tsx?$/.test(file);

  const { files, code } = collectSource(own, host, isBoundary);
  return { tokens: tokensForCode(code, cssIndex()), files: files.map(repoPath) };
}

/**
 * Components whose source reads no design token, with the reason. The coverage
 * test fails when a component outside this list resolves nothing, and when one
 * on it starts reading tokens, so the list cannot drift.
 */
export const TOKENLESS: Record<string, string> = {
  "animate-in":
    "Motion values come from the JS presets in @nebutra/brand (emerge, flow, brandSpring) and are passed to framer-motion. It writes no class of its own and reads no custom property.",
  collapsible:
    "Animates height with framer-motion using values in its own source. It adds no styling of its own, so the content you pass in sets every token.",
  "aspect-ratio":
    "A ratio box that sets only the aspect ratio. It has no colour, radius or spacing of its own to tokenise.",
};

export interface LanguageOverrides {
  id: string;
  name: string;
  /** Of the names asked about, the ones this language's Brand Package declares. */
  declares: string[];
}

let cachedDeclarations: { id: string; name: string; declared: Set<string> }[] | null = null;

/**
 * Every custom property each design language's skin declares. Read from the
 * same `emitBrandCss` output `skins/<id>.css` is generated from, so "this
 * language sets it" means the skin file sets it. The default language has no
 * skin and declares nothing.
 */
function languageDeclarations() {
  if (cachedDeclarations) return cachedDeclarations;
  cachedDeclarations = LANGUAGE_REGISTRY.languages.map((language) => {
    const brand = getBuiltInBrandPackage(language.id);
    const css = brand ? emitBrandCss(brand, { mode: "global" }) : "";
    const declared = new Set<string>();
    for (const match of css.matchAll(/(--[A-Za-z0-9_-]+)\s*:/g)) declared.add(match[1] as string);
    return { id: language.id, name: language.shortName || language.name, declared };
  });
  return cachedDeclarations;
}

export function languageOverrides(names: readonly string[]): LanguageOverrides[] {
  return languageDeclarations().map((language) => ({
    id: language.id,
    name: language.name,
    declares: names.filter((name) => language.declared.has(name)),
  }));
}
