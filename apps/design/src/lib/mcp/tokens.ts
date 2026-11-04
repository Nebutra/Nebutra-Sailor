import { readFileSync } from "node:fs";
import { LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import { isTokenName, tokenValue } from "@nebutra/tokens/values";
import { requireRepoFile } from "./repo";

/**
 * The variables a design language sets, with their values, per mode.
 *
 * Read from the two stylesheets the site itself renders with: the language
 * catalog `@nebutra/theme/skins.css` (every skin, scoped to
 * `html[data-brand]`, with an `html.dark[data-brand]` block of colour overrides)
 * and, for Factory, the `@nebutra/tokens` value table that is generated from
 * `styles.css`. Nothing here restates a value.
 *
 * The variable list is the skins' own: the set a language swaps when the
 * switcher changes it. Factory answers for the same names, so two languages can
 * be compared variable by variable. Build-time only — it reads the repo.
 */

export type Mode = "light" | "dark";

export interface Declaration {
  name: string;
  value: string;
  /** The comment heading the declaration sits under in the skin. */
  section: string;
}

export interface SkinBlocks {
  light: Declaration[];
  /** Only what the dark block overrides; everything else inherits from light. */
  dark: Declaration[];
}

export interface TokenVariable {
  /** With the leading `--`, as written in CSS. */
  name: string;
  value: string;
  /**
   * `hsl-channels` is a bare triple (`64 89% 54%`) and is only valid inside
   * `hsl(var(--name))`; `css` is a complete value used as is.
   */
  format: "hsl-channels" | "css";
}

export interface TokenSection {
  section: string;
  variables: TokenVariable[];
}

const SKINS_CSS = "packages/design/theme/skins.css";
const FACTORY = "factory";
const FALLBACK_SECTION = "Variables";

/** `── shadcn bridge (primary = action CTA) ──` → `shadcn bridge`. */
function sectionLabel(comment: string): string {
  const text = comment.replace(/[─—*]/gu, " ").replace(/\s+/gu, " ").trim();
  const head = text.split(/[(,]/u)[0]?.trim() ?? "";
  return head || FALLBACK_SECTION;
}

function blockBody(css: string, open: number): { body: string; end: number } {
  let depth = 1;
  let index = open;
  while (index < css.length && depth > 0) {
    const char = css[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    index += 1;
  }
  return { body: css.slice(open, index - 1), end: index };
}

function declarations(body: string): Declaration[] {
  const out: Declaration[] = [];
  let section = FALLBACK_SECTION;
  for (const match of body.matchAll(/\/\*([\s\S]*?)\*\/|--([a-z0-9-]+)\s*:\s*([^;]+);/giu)) {
    if (match[1] !== undefined) {
      section = sectionLabel(match[1]);
      continue;
    }
    const name = match[2];
    const value = match[3];
    if (name && value) out.push({ name, value: value.replace(/\s+/gu, " ").trim(), section });
  }
  return out;
}

/** Every `html[data-brand="id"]` block, and its `html.dark[data-brand="id"]` block. */
export function parseSkinCss(css: string): Map<string, SkinBlocks> {
  const skins = new Map<string, SkinBlocks>();
  const selector = /html(\.dark)?\[data-brand="([a-z0-9-]+)"\]\s*\{/giu;
  let match = selector.exec(css);
  while (match !== null) {
    const dark = match[1] !== undefined;
    const id = match[2] ?? "";
    const { body, end } = blockBody(css, match.index + match[0].length);
    const entry = skins.get(id) ?? { light: [], dark: [] };
    (dark ? entry.dark : entry.light).push(...declarations(body));
    skins.set(id, entry);
    selector.lastIndex = end;
    match = selector.exec(css);
  }
  return skins;
}

const HSL_CHANNELS =
  /^-?\d+(?:\.\d+)?(?:deg)?\s+\d+(?:\.\d+)?%\s+\d+(?:\.\d+)?%(?:\s*\/\s*\d+(?:\.\d+)?%?)?$/u;

export function valueFormat(value: string): TokenVariable["format"] {
  return HSL_CHANNELS.test(value) ? "hsl-channels" : "css";
}

let skinCache: Map<string, SkinBlocks> | null = null;

function skins(): Map<string, SkinBlocks> {
  skinCache ??= parseSkinCss(readFileSync(requireRepoFile(SKINS_CSS), "utf8"));
  return skinCache;
}

function resolved(blocks: SkinBlocks, mode: Mode): Declaration[] {
  if (mode === "light") return blocks.light;
  const overrides = new Map(blocks.dark.map((d) => [d.name, d]));
  const merged = blocks.light.map((d) => overrides.get(d.name) ?? d);
  const seen = new Set(blocks.light.map((d) => d.name));
  return [...merged, ...blocks.dark.filter((d) => !seen.has(d.name))];
}

function group(entries: readonly Declaration[]): TokenSection[] {
  const sections: TokenSection[] = [];
  for (const entry of entries) {
    let section = sections.find((s) => s.section === entry.section);
    if (!section) {
      section = { section: entry.section, variables: [] };
      sections.push(section);
    }
    section.variables.push({
      name: `--${entry.name}`,
      value: entry.value,
      format: valueFormat(entry.value),
    });
  }
  return sections;
}

/**
 * The names and sections Factory answers for: the skins' variables, in the
 * order the first skin declares them. Every skin is emitted by the same
 * function, so the first one stands for the shape of all of them.
 */
function factoryShape(mode: Mode): Declaration[] {
  const first = LANGUAGE_REGISTRY.languages.find((l) => l.id !== FACTORY && skins().has(l.id));
  const blocks = first ? skins().get(first.id) : undefined;
  if (!blocks) return [];
  const out: Declaration[] = [];
  for (const entry of resolved(blocks, mode)) {
    const name = `--${entry.name}`;
    if (!isTokenName(name)) continue;
    out.push({ ...entry, value: tokenValue(name, mode) });
  }
  return out;
}

/** Grouped variables for a language in a mode, or null for an unknown language. */
export function languageTokens(id: string, mode: Mode): TokenSection[] | null {
  if (!LANGUAGE_REGISTRY.languages.some((l) => l.id === id)) return null;
  if (id === FACTORY) return group(factoryShape(mode));
  const blocks = skins().get(id);
  return blocks ? group(resolved(blocks, mode)) : null;
}
