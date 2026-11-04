/**
 * Which CSS custom properties a component reads, derived from its source.
 *
 * The design tokens section of a component page is built here, never typed in.
 * Three inputs, all read at build time:
 *
 *   1. the component's source, plus the helper modules it imports by name
 *      (`buttonVariants` in button-variants.ts, the focus recipe in
 *      form-control.ts). Another catalog component is a boundary, so a dialog
 *      does not claim the tokens of the button it renders.
 *   2. the stylesheet chain the app compiles: Tailwind's default theme, then
 *      `@nebutra/tokens` styles.css / project.css / recipe.css. Their `@theme`
 *      blocks say which variable a utility reads; their `@utility` and class
 *      rules say which variables a recipe class reads.
 *   3. Tailwind's own utility-to-namespace mapping (`bg-*` reads `--color-*`,
 *      `rounded-*` reads `--radius-*`), which is the one table here. It is the
 *      framework's contract, not a token list.
 *
 * `@theme inline` matters: Tailwind writes an inline theme value into the
 * utility, so `bg-primary` reads `--primary` (the variable inside the value),
 * and `rounded-lg`, whose inline value is a literal, reads nothing at runtime.
 * Such rows are kept and marked `compiled`, because a design language cannot
 * move them, which is worth knowing.
 *
 * Pure: no fs, no DOM. The fs half is component-tokens-source.ts.
 */

export type TokenCategory =
  | "colour"
  | "radius"
  | "elevation"
  | "typography"
  | "motion"
  | "spacing"
  | "size"
  | "layer"
  | "other";

export const CATEGORY_ORDER: readonly TokenCategory[] = [
  "colour",
  "radius",
  "elevation",
  "typography",
  "motion",
  "spacing",
  "size",
  "layer",
  "other",
];

export interface ThemeVar {
  value: string;
  /** Declared in an `@theme inline` block: the utility carries the value, not a var(). */
  inline: boolean;
}

export interface RuleRead {
  name: string;
  /** The CSS property whose value reads it, e.g. `background-color`. */
  property: string;
}

export interface CssIndex {
  /** `--color-primary` → its declaration in the last `@theme` block that sets it. */
  theme: ReadonlyMap<string, ThemeVar>;
  /** Class or `@utility` name → variables its declarations read, in source order. */
  rules: ReadonlyMap<string, readonly RuleRead[]>;
}

export interface TokenHit {
  name: string;
  category: TokenCategory;
  /** What the utility does with it (`Fill`, `Text`, `Corner radius`), when the utility says. */
  role: string | null;
  /** The class or expression the variable was reached through. */
  usage: string;
  compiled: boolean;
  /** For a compiled read: the value Tailwind writes into the class. */
  literal?: string;
}

export interface ComponentToken {
  name: string;
  category: TokenCategory;
  roles: string[];
  usages: string[];
  /** Every usage is a Tailwind-compiled literal: nothing reads the variable at runtime. */
  compiled: boolean;
  /** The compiled value, when `compiled`. The page shows this, not the runtime variable. */
  literal?: string;
}

// ─── lexing ───────────────────────────────────────────────────────────────────

/** Remove `//` and block comments, leaving string and template literals intact. */
export function stripComments(src: string): string {
  let out = "";
  let i = 0;
  let quote: string | null = null;

  while (i < src.length) {
    const ch = src[i] as string;
    const next = src[i + 1];

    if (quote) {
      out += ch;
      if (ch === "\\" && i + 1 < src.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      const nl = src.indexOf("\n", i);
      i = nl === -1 ? src.length : nl;
      continue;
    }
    if (ch === "/" && next === "*") {
      const end = src.indexOf("*/", i + 2);
      i = end === -1 ? src.length : end + 2;
      out += " ";
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** Every `--name` read through `var()`, nested fallbacks included, first occurrence order. */
export function varRefs(text: string): string[] {
  const seen = new Set<string>();
  for (const match of text.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)(\$\{)?/g)) {
    // `var(--control-height-${size})` is a family of names, not one variable.
    if (match[2] || (match[1] as string).endsWith("-")) continue;
    seen.add(match[1] as string);
  }
  return [...seen];
}

/** The contents of every string and template literal, in order. */
function stringLiterals(code: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch !== '"' && ch !== "'" && ch !== "`") {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < code.length && code[j] !== ch) j += code[j] === "\\" ? 2 : 1;
    out.push(code.slice(i + 1, j));
    i = j + 1;
  }
  return out;
}

// ─── the CSS index ────────────────────────────────────────────────────────────

interface CssBlock {
  prelude: string;
  /** Declarations at this block's own level, nested blocks removed. */
  declarations: string;
  children: CssBlock[];
}

function parseBlocks(css: string): CssBlock[] {
  const blocks: CssBlock[] = [];
  let i = 0;
  let start = 0;
  let quote: string | null = null;

  while (i < css.length) {
    const ch = css[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ";" || ch === "}") {
      start = i + 1;
    } else if (ch === "{") {
      const prelude = css.slice(start, i).trim();
      let depth = 1;
      let j = i + 1;
      let inner: string | null = null;
      while (j < css.length && depth > 0) {
        const c = css[j];
        if (inner) {
          if (c === "\\") j += 1;
          else if (c === inner) inner = null;
        } else if (c === '"' || c === "'") inner = c;
        else if (c === "{") depth += 1;
        else if (c === "}") depth -= 1;
        j += 1;
      }
      const body = css.slice(i + 1, j - 1);
      const children = body.includes("{") ? parseBlocks(body) : [];
      blocks.push({ prelude, declarations: ownDeclarations(body), children });
      i = j;
      start = j;
      continue;
    }
    i += 1;
  }
  return blocks;
}

/** A body with its nested `{…}` blocks (and their preludes) cut out. */
function ownDeclarations(body: string): string {
  let out = "";
  let depth = 0;
  let segment = "";
  for (const ch of body) {
    if (ch === "{") {
      if (depth === 0) segment = "";
      depth += 1;
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      continue;
    }
    if (depth > 0) continue;
    segment += ch;
    if (ch === ";") {
      out += segment;
      segment = "";
    }
  }
  return out + segment;
}

/** `prop: value` pairs, splitting on top-level semicolons only. */
function declarationPairs(text: string): { prop: string; value: string }[] {
  const pairs: { prop: string; value: string }[] = [];
  let depth = 0;
  let from = 0;
  const flush = (to: number) => {
    const decl = text.slice(from, to);
    const colon = decl.indexOf(":");
    if (colon > 0) {
      const prop = decl.slice(0, colon).trim();
      if (/^-{0,2}[A-Za-z][\w-]*$/.test(prop)) {
        pairs.push({ prop, value: decl.slice(colon + 1).trim() });
      }
    }
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    else if (ch === ";" && depth === 0) {
      flush(i);
      from = i + 1;
    }
  }
  flush(text.length);
  return pairs;
}

/** Class names a rule's selector list starts with: `.a:hover, .b > x` → a, b. */
function leadingClasses(prelude: string): string[] {
  const out: string[] = [];
  for (const part of prelude.split(",")) {
    const match = /^\.((?:\\.|[A-Za-z0-9_-])+)/.exec(part.trim());
    if (match) out.push((match[1] as string).replace(/\\/g, ""));
  }
  return out;
}

/**
 * Index the stylesheet chain, in the order the app imports it. A later `@theme`
 * declaration of a name replaces an earlier one, which is how Tailwind resolves
 * it too.
 */
export function indexCss(sources: readonly string[]): CssIndex {
  const theme = new Map<string, ThemeVar>();
  const rules = new Map<string, RuleRead[]>();

  const addRule = (name: string, reads: RuleRead[]) => {
    if (reads.length === 0) return;
    const existing = rules.get(name) ?? [];
    for (const read of reads) {
      if (!existing.some((known) => known.name === read.name)) existing.push(read);
    }
    rules.set(name, existing);
  };

  const visit = (blocks: CssBlock[]) => {
    for (const block of blocks) {
      const prelude = block.prelude;
      if (prelude.startsWith("@theme")) {
        const modifiers = prelude.slice("@theme".length).trim().split(/\s+/);
        const inline = modifiers.includes("inline");
        for (const { prop, value } of declarationPairs(block.declarations)) {
          if (prop.startsWith("--") && !prop.includes("*")) theme.set(prop, { value, inline });
        }
        continue;
      }
      // Only declarations of real properties are reads. A rule that sets
      // custom properties (`.dark { --x: var(--y) }`) declares tokens; it does
      // not make its class read them.
      const reads = declarationPairs(block.declarations)
        .filter(({ prop }) => !prop.startsWith("--"))
        .flatMap(({ prop, value }) => varRefs(value).map((name) => ({ name, property: prop })));
      if (prelude.startsWith("@utility")) {
        addRule(prelude.slice("@utility".length).trim(), reads);
      } else if (!prelude.startsWith("@")) {
        for (const name of leadingClasses(prelude)) addRule(name, reads);
      }
      if (block.children.length > 0) visit(block.children);
    }
  };

  for (const css of sources) visit(parseBlocks(stripComments(css)));
  return { theme, rules };
}

// ─── utilities → variables ────────────────────────────────────────────────────

interface Family {
  /** Theme namespaces the key is looked up in, in Tailwind's order. */
  namespaces: string[];
  category: TokenCategory;
  role: string;
  /** Numeric keys multiply `--spacing`. */
  spacing?: boolean;
}

const colour = (role: string): Family => ({ namespaces: ["color"], category: "colour", role });
const spacing = (category: TokenCategory, role: string, extra: string[] = []): Family => ({
  namespaces: [...extra, "spacing"],
  category,
  role,
  spacing: true,
});

const SIDES = ["", "x", "y", "t", "r", "b", "l", "s", "e"];
const CORNERS = ["", "t", "r", "b", "l", "s", "e", "tl", "tr", "br", "bl", "ss", "se", "es", "ee"];

/** Tailwind v4's utility families that read a theme namespace. */
const FAMILIES: Record<string, Family> = {
  bg: colour("Fill"),
  ...Object.fromEntries(
    SIDES.map((side) => [side ? `border-${side}` : "border", colour("Border")]),
  ),
  "divide-x": colour("Border"),
  "divide-y": colour("Border"),
  divide: colour("Border"),
  ring: colour("Ring"),
  "ring-offset": colour("Ring offset"),
  "inset-ring": colour("Ring"),
  outline: colour("Outline"),
  fill: colour("Icon fill"),
  stroke: colour("Icon stroke"),
  placeholder: colour("Placeholder"),
  caret: colour("Caret"),
  accent: colour("Accent"),
  decoration: colour("Underline"),
  from: colour("Gradient"),
  via: colour("Gradient"),
  to: colour("Gradient"),
  ...Object.fromEntries(
    CORNERS.map((corner) => [
      corner ? `rounded-${corner}` : "rounded",
      { namespaces: ["radius"], category: "radius", role: "Corner radius" } satisfies Family,
    ]),
  ),
  shadow: { namespaces: ["shadow"], category: "elevation", role: "Shadow" },
  "inset-shadow": { namespaces: ["inset-shadow"], category: "elevation", role: "Inset shadow" },
  "drop-shadow": { namespaces: ["drop-shadow"], category: "elevation", role: "Drop shadow" },
  leading: { namespaces: ["leading"], category: "typography", role: "Line height" },
  tracking: { namespaces: ["tracking"], category: "typography", role: "Letter spacing" },
  ease: { namespaces: ["ease"], category: "motion", role: "Easing" },
  duration: { namespaces: ["transition-duration"], category: "motion", role: "Duration" },
  animate: { namespaces: ["animate"], category: "motion", role: "Animation" },
  blur: { namespaces: ["blur"], category: "other", role: "Blur" },
  "backdrop-blur": { namespaces: ["blur"], category: "other", role: "Backdrop blur" },
  ...Object.fromEntries(
    ["p", "px", "py", "pt", "pr", "pb", "pl", "ps", "pe"].map((u) => [
      u,
      spacing("spacing", "Padding"),
    ]),
  ),
  ...Object.fromEntries(
    ["m", "mx", "my", "mt", "mr", "mb", "ml", "ms", "me"].map((u) => [
      u,
      spacing("spacing", "Margin"),
    ]),
  ),
  ...Object.fromEntries(
    ["gap", "gap-x", "gap-y", "space-x", "space-y"].map((u) => [u, spacing("spacing", "Gap")]),
  ),
  ...Object.fromEntries(
    ["inset", "inset-x", "inset-y", "top", "right", "bottom", "left", "start", "end"].map((u) => [
      u,
      spacing("spacing", "Offset"),
    ]),
  ),
  ...Object.fromEntries(
    ["translate-x", "translate-y", "scroll-m", "scroll-p", "indent"].map((u) => [
      u,
      spacing("spacing", "Offset"),
    ]),
  ),
  w: spacing("size", "Width", ["container"]),
  "max-w": spacing("size", "Max width", ["container"]),
  "min-w": spacing("size", "Min width", ["container"]),
  h: spacing("size", "Height"),
  "max-h": spacing("size", "Max height"),
  "min-h": spacing("size", "Min height"),
  size: spacing("size", "Size"),
  basis: spacing("size", "Basis", ["container"]),
};

/** Families whose key is looked up in more than one namespace, each with its own role. */
const SPLIT_FAMILIES: Record<string, { ns: string; category: TokenCategory; role: string }[]> = {
  text: [
    { ns: "text", category: "typography", role: "Type size" },
    { ns: "color", category: "colour", role: "Text" },
  ],
  font: [
    { ns: "font", category: "typography", role: "Font family" },
    { ns: "font-weight", category: "typography", role: "Font weight" },
  ],
  shadow: [
    { ns: "shadow", category: "elevation", role: "Shadow" },
    { ns: "color", category: "colour", role: "Shadow colour" },
  ],
};

const FAMILY_NAMES = [...new Set([...Object.keys(FAMILIES), ...Object.keys(SPLIT_FAMILIES)])].sort(
  (a, b) => b.length - a.length,
);

/** Split on `:` outside brackets and parentheses: the last segment is the utility. */
function utilityOf(cls: string): string | null {
  let depth = 0;
  let last = 0;
  for (let i = 0; i < cls.length; i += 1) {
    const ch = cls[i];
    if (ch === "[" || ch === "(") depth += 1;
    else if (ch === "]" || ch === ")") depth -= 1;
    else if (ch === ":" && depth === 0) last = i + 1;
  }
  if (depth !== 0) return null;
  let utility = cls.slice(last);
  if (utility.startsWith("!")) utility = utility.slice(1);
  if (utility.endsWith("!")) utility = utility.slice(0, -1);
  if (utility.startsWith("-")) utility = utility.slice(1);
  return utility || null;
}

/** `bg-primary/90` → `bg-primary`; leaves `w-1/2` and bracketed values alone. */
function withoutModifier(utility: string): string {
  if (utility.endsWith("]") || utility.endsWith(")")) return utility;
  const slash = utility.lastIndexOf("/");
  if (slash === -1) return utility;
  const before = utility.slice(0, slash);
  // A fraction (`w-1/2`, `min-w-1/3`) is a value, not an opacity modifier;
  // `bg-neutral-12/90` is a colour key followed by one.
  if (/^[a-z]+(-[a-z])?-\d+$/.test(before)) return utility;
  return before;
}

const COLOUR_STEMS =
  /(^|-)(background|foreground|primary|secondary|muted|accent|destructive|success|warning|info|border|input|ring|card|popover|sidebar|chart|brand|neutral|gray|blue|cyan|red|green|amber|teal|purple|pink|color|colour|fill|canvas|surface|ink|hairline|fg|bg|stroke)(-|$)/;

/** Category from a variable's name, for reads with no utility to say. */
export function categoryForVar(name: string): TokenCategory {
  const n = name.replace(/^--/, "");
  if (/radius/.test(n)) return "radius";
  if (/elevation|shadow/.test(n)) return "elevation";
  if (/motion|duration|ease|spring|transition|delay/.test(n)) return "motion";
  if (/font|type-|leading|tracking|line-height|letter-spacing|text-/.test(n)) return "typography";
  if (/(^|-)z(-|$)|z-index|layer/.test(n)) return "layer";
  if (/alpha|opacity/.test(n)) return "other";
  if (/height|width|size|container|breakpoint/.test(n)) return "size";
  if (/spacing|space|padding|gap|inset|offset|gutter/.test(n)) return "spacing";
  if (COLOUR_STEMS.test(n)) return "colour";
  return "other";
}

const ARBITRARY_CATEGORY: { test: RegExp; category: TokenCategory; role: string | null }[] = [
  { test: /^rounded(-|$)/, category: "radius", role: "Corner radius" },
  { test: /^(inset-)?shadow$|^drop-shadow$/, category: "elevation", role: "Shadow" },
  { test: /^bg$/, category: "colour", role: "Fill" },
  { test: /^(from|via|to)$/, category: "colour", role: "Gradient" },
  { test: /^(fill|stroke)$/, category: "colour", role: "Icon" },
  { test: /^(caret|accent|placeholder|decoration)$/, category: "colour", role: null },
  { test: /^(ring|ring-offset|outline|inset-ring)$/, category: "colour", role: "Ring" },
  { test: /^(border|divide)(-[a-z]+)?$/, category: "colour", role: "Border" },
  { test: /^(leading|tracking)$/, category: "typography", role: null },
  { test: /^font$/, category: "typography", role: null },
  { test: /^text$/, category: "typography", role: null },
  { test: /^(w|h|size|min-w|min-h|max-w|max-h|basis)$/, category: "size", role: null },
  {
    test: /^(p[xytrblse]?|m[xytrblse]?|gap(-[xy])?|space-[xy]|inset(-[xy])?|top|right|bottom|left|start|end|translate-[xy])$/,
    category: "spacing",
    role: null,
  },
  { test: /^(duration|ease|delay|animate)$/, category: "motion", role: null },
  { test: /^z$/, category: "layer", role: "Stacking" },
];

/** What a CSS property does with a variable, for reads that come from a recipe rule. */
const PROPERTY_ROLE: { test: RegExp; category: TokenCategory; role: string }[] = [
  { test: /^color$/, category: "colour", role: "Text" },
  { test: /^background(-color|-image)?$/, category: "colour", role: "Fill" },
  {
    test: /^(border|outline)(-[a-z]+)?-color$|^border$|^outline$/,
    category: "colour",
    role: "Border",
  },
  { test: /^fill$/, category: "colour", role: "Icon fill" },
  { test: /^stroke$/, category: "colour", role: "Icon stroke" },
  { test: /radius/, category: "radius", role: "Corner radius" },
  { test: /^box-shadow$|^filter$/, category: "elevation", role: "Shadow" },
  { test: /^font-weight$/, category: "typography", role: "Font weight" },
  { test: /^font-size$/, category: "typography", role: "Type size" },
  { test: /^font-family$/, category: "typography", role: "Font family" },
  { test: /^line-height$/, category: "typography", role: "Line height" },
  { test: /^letter-spacing$/, category: "typography", role: "Letter spacing" },
  { test: /^(transition|animation)/, category: "motion", role: "Transition" },
  { test: /^padding/, category: "spacing", role: "Padding" },
  { test: /^margin/, category: "spacing", role: "Margin" },
  { test: /gap$/, category: "spacing", role: "Gap" },
  { test: /^(border|outline)(-[a-z]+)?-width$/, category: "size", role: "Stroke width" },
  { test: /^(min-|max-)?(width|height)$|^background-size$/, category: "size", role: "Size" },
  { test: /^z-index$/, category: "layer", role: "Stacking" },
];

function propertyRole(read: RuleRead): { category: TokenCategory; role: string | null } {
  const known = PROPERTY_ROLE.find((entry) => entry.test.test(read.property));
  return known
    ? { category: known.category, role: known.role }
    : { category: categoryForVar(read.name), role: null };
}

function arbitraryCategory(
  prefix: string,
  hint: string | null,
  name: string,
): { category: TokenCategory; role: string | null } {
  const decided = arbitraryDecision(prefix, hint, name);
  if (decided.role !== null) return decided;
  // The utility family names the role when it agrees on the category:
  // `h-[…]` is a height, `duration-[…]` a duration.
  const family = FAMILIES[prefix];
  return family && family.category === decided.category
    ? { category: decided.category, role: family.role }
    : decided;
}

function arbitraryDecision(
  prefix: string,
  hint: string | null,
  name: string,
): { category: TokenCategory; role: string | null } {
  // A type hint is the author saying what the value is; it beats the prefix.
  if (hint === "color") {
    return {
      category: "colour",
      role: prefix === "text" ? "Text" : prefix === "bg" ? "Fill" : null,
    };
  }
  if (hint === "length" && prefix === "text") return { category: "typography", role: "Type size" };
  if (hint === "number" && prefix === "font")
    return { category: "typography", role: "Font weight" };
  if (hint === "length" && /^(border|ring|outline|divide)/.test(prefix)) {
    return { category: "size", role: "Stroke width" };
  }
  // `text-[var(--x)]` and `border-[var(--x)]` say nothing about the value: the
  // variable's name decides.
  if (prefix === "text" || /^border/.test(prefix)) {
    const byName = categoryForVar(name);
    if (byName !== "other") {
      return {
        category: byName,
        role: byName === "colour" ? (prefix === "text" ? "Text" : "Border") : null,
      };
    }
  }
  const known = ARBITRARY_CATEGORY.find((entry) => entry.test.test(prefix));
  return known
    ? { category: known.category, role: known.role }
    : { category: categoryForVar(name), role: null };
}

function arbitrary(utility: string, usage: string): TokenHit[] | null {
  const bracket = /^([a-z][a-z0-9-]*?)-\[(.+)\]$/.exec(utility);
  const paren = bracket ? null : /^([a-z][a-z0-9-]*?)-\((.+)\)$/.exec(utility);
  const match = bracket ?? paren;
  if (!match) return null;

  const prefix = match[1] as string;
  let inner = (match[2] as string).replace(/_/g, " ");
  const hintMatch = /^([a-z-]+):/.exec(inner);
  const hint = hintMatch ? (hintMatch[1] as string) : null;
  if (hintMatch) inner = inner.slice(hintMatch[0].length);
  // `bg-(--x)` is Tailwind v4 shorthand for `bg-[var(--x)]`.
  const names = paren ? (inner.startsWith("--") ? [inner.trim()] : varRefs(inner)) : varRefs(inner);

  return names.map((name) => ({
    name,
    ...arbitraryCategory(prefix, hint, name),
    usage,
    compiled: false,
  }));
}

function themeHits(
  index: CssIndex,
  name: string,
  category: TokenCategory,
  role: string | null,
  usage: string,
): TokenHit[] | null {
  const entry = index.theme.get(name);
  if (!entry) return null;
  if (!entry.inline) return [{ name, category, role, usage, compiled: false }];
  const reads = varRefs(entry.value);
  if (reads.length === 0) {
    return [{ name, category, role, usage, compiled: true, literal: entry.value }];
  }
  return reads.map((read) => ({ name: read, category, role, usage, compiled: false }));
}

/**
 * The variables one class reads. Variants (`hover:`, `dark:`, `[&_svg]:`) and
 * the opacity modifier do not change which variable is read, so they are
 * stripped for the lookup and kept in `usage`.
 */
export function tokensForClass(cls: string, index: CssIndex): TokenHit[] {
  const raw = utilityOf(cls);
  if (!raw) return [];
  const utility = withoutModifier(raw);

  const rule = index.rules.get(utility);
  if (rule) {
    return rule.map((read) => ({
      name: read.name,
      ...propertyRole(read),
      usage: cls,
      compiled: false,
    }));
  }

  const fromArbitrary = arbitrary(utility, cls);
  if (fromArbitrary) return fromArbitrary;

  for (const family of FAMILY_NAMES) {
    if (!utility.startsWith(`${family}-`)) continue;
    const key = utility.slice(family.length + 1);
    if (!key) continue;

    const split = SPLIT_FAMILIES[family];
    if (split) {
      for (const option of split) {
        const hits = themeHits(index, `--${option.ns}-${key}`, option.category, option.role, cls);
        if (!hits) continue;
        if (option.ns === "text") {
          // Each text-* utility also sets the line height and tracking it pairs with.
          for (const suffix of ["line-height", "letter-spacing", "font-weight"]) {
            const extra = themeHits(
              index,
              `--text-${key}--${suffix}`,
              "typography",
              option.role,
              cls,
            );
            if (extra) hits.push(...extra);
          }
        }
        return hits;
      }
      continue;
    }

    const spec = FAMILIES[family];
    if (!spec) continue;
    for (const ns of spec.namespaces) {
      const hits = themeHits(index, `--${ns}-${key}`, spec.category, spec.role, cls);
      if (hits) return hits;
    }
    if (spec.spacing && /^\d+(\.\d+)?$/.test(key) && Number(key) !== 0) {
      return (
        themeHits(
          index,
          "--spacing",
          spec.category === "size" ? "size" : "spacing",
          spec.role,
          cls,
        ) ?? []
      );
    }
    return [];
  }
  return [];
}

function rank(category: TokenCategory): number {
  return CATEGORY_ORDER.indexOf(category);
}

/** Every variable a body of source code reads, one row per variable. */
export function tokensForCode(code: string, index: CssIndex): ComponentToken[] {
  const stripped = stripComments(code);
  const rows = new Map<string, ComponentToken>();

  const add = (hit: TokenHit) => {
    const row = rows.get(hit.name);
    if (!row) {
      rows.set(hit.name, {
        name: hit.name,
        category: hit.category,
        roles: hit.role ? [hit.role] : [],
        usages: [hit.usage],
        compiled: hit.compiled,
        ...(hit.literal === undefined ? {} : { literal: hit.literal }),
      });
      return;
    }
    if (row.category === "other" && hit.category !== "other") row.category = hit.category;
    if (hit.role && !row.roles.includes(hit.role)) row.roles.push(hit.role);
    if (!row.usages.includes(hit.usage)) row.usages.push(hit.usage);
    row.compiled = row.compiled && hit.compiled;
    if (!row.compiled) delete row.literal;
  };

  for (const literal of stringLiterals(stripped)) {
    for (const cls of literal.split(/\s+/)) {
      if (cls.length === 0 || cls.length > 240) continue;
      for (const hit of tokensForClass(cls, index)) add(hit);
    }
  }

  // Reads outside class strings: inline style objects, CSS-in-JS, fallbacks.
  for (const name of varRefs(stripped)) {
    if (rows.has(name)) continue;
    add({
      name,
      category: categoryForVar(name),
      role: null,
      usage: `var(${name})`,
      compiled: false,
    });
  }

  return [...rows.values()].sort(
    (a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name),
  );
}

// ─── following a component's own imports ──────────────────────────────────────

export interface SourceHost {
  read(file: string): string | null;
  /** Resolve a relative specifier from a file, or null when it is not a local module. */
  resolve(from: string, spec: string): string | null;
}

const STATEMENT_START =
  /^(?:export\s+|import\s|const\s|let\s|var\s|function[\s*]|class\s|type\s|interface\s|enum\s|async\s|declare\s|default\s)/;

/** Top-level declarations: name → source text of the statement that declares it. */
function topLevelDeclarations(code: string): Map<string, string> {
  const decls = new Map<string, string>();
  const statements: string[] = [];
  let depth = 0;
  let from = 0;
  let quote: string | null = null;

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i] as string;
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") depth -= 1;
    else if (depth === 0 && (ch === ";" || ch === "\n")) {
      // A newline ends a statement only where the next line opens a new one (ASI).
      if (ch === "\n" && !STATEMENT_START.test(code.slice(i + 1).trimStart())) continue;
      statements.push(code.slice(from, i + 1));
      from = i + 1;
    }
  }
  statements.push(code.slice(from));

  for (const statement of statements) {
    const text = statement.trim();
    const declared =
      /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|enum)\s+([A-Za-z_$][\w$]*)/.exec(
        text,
      );
    if (declared) decls.set(declared[1] as string, text);
  }
  return decls;
}

interface ImportBinding {
  spec: string;
  /** The name exported by the target, or `*` for a namespace import. */
  imported: string;
}

function importBindings(code: string): Map<string, ImportBinding> {
  const bindings = new Map<string, ImportBinding>();
  for (const match of code.matchAll(/import\s+(?:type\s+)?([^;]*?)\s+from\s+["']([^"']+)["']/g)) {
    const clause = (match[1] as string).trim();
    const spec = match[2] as string;
    if (/^type\s/.test(clause)) continue;
    const namespace = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(clause);
    if (namespace) bindings.set(namespace[1] as string, { spec, imported: "*" });
    const named = /\{([^}]*)\}/.exec(clause);
    if (named) {
      for (const raw of (named[1] as string).split(",")) {
        const entry = raw.trim().replace(/^type\s+/, "");
        if (!entry || raw.trim().startsWith("type ")) continue;
        const [imported, local] = entry.split(/\s+as\s+/).map((part) => part.trim());
        if (imported) bindings.set(local ?? imported, { spec, imported });
      }
    }
    const fallback = /^([A-Za-z_$][\w$]*)\s*(?:,|$)/.exec(clause);
    if (fallback) bindings.set(fallback[1] as string, { spec, imported: "default" });
  }
  return bindings;
}

function identifiers(text: string): Set<string> {
  return new Set(text.match(/[A-Za-z_$][\w$]*/g) ?? []);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The properties `name` is read through in `text` (`name.modal`,
 * `name["modal"]`), or null when it is also used whole: passed along, spread,
 * iterated. Null means "take the whole declaration".
 */
function memberReads(text: string, name: string): string[] | null {
  const props = new Set<string>();
  const pattern = new RegExp(
    `(?<![\\w$.])${escapeRegExp(name)}(?![\\w$])(\\s*(?:\\?\\.|\\.)\\s*([A-Za-z_$][\\w$]*)|\\s*\\[\\s*["']([^"']+)["']\\s*\\])?`,
    "g",
  );
  for (const match of text.matchAll(pattern)) {
    const prop = match[2] ?? match[3];
    if (!prop) return null;
    props.add(prop);
  }
  return props.size > 0 ? [...props] : null;
}

/** Split an object-literal body on its top-level commas. */
function topLevelEntries(body: string): string[] {
  const entries: string[] = [];
  let depth = 0;
  let from = 0;
  let quote: string | null = null;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") depth -= 1;
    else if (ch === "," && depth === 0) {
      entries.push(body.slice(from, i));
      from = i + 1;
    }
  }
  entries.push(body.slice(from));
  return entries.map((entry) => entry.trim()).filter(Boolean);
}

/**
 * The source of one property of an object-literal declaration
 * (`export const map = { a: …, b: … }`), or null when the declaration is not a
 * plain object literal or has no such key, so the caller takes it whole.
 */
function objectMember(declaration: string, prop: string): string | null {
  const open = /^[^=]*=\s*\{/.exec(declaration);
  if (!open) return null;
  const start = open[0].length - 1;
  let depth = 0;
  let quote: string | null = null;
  let end = -1;
  for (let i = start; i < declaration.length; i += 1) {
    const ch = declaration[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{" || ch === "(" || ch === "[") depth += 1;
    else if (ch === "}" || ch === ")" || ch === "]") {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) return null;

  for (const entry of topLevelEntries(declaration.slice(start + 1, end))) {
    if (entry.startsWith("...")) return null;
    const keyed = /^(?:["']([^"']+)["']|([A-Za-z_$][\w$]*))\s*(:|\(|$)/.exec(entry);
    if (!keyed) continue;
    const key = keyed[1] ?? keyed[2];
    if (key === prop) return entry;
  }
  return null;
}

/** `export { a, b as c } from "./x"` and `export * from "./x"`: target → exported local names. */
function reExports(code: string): { spec: string; names: string[] | "*" }[] {
  const out: { spec: string; names: string[] | "*" }[] = [];
  for (const match of code.matchAll(/export\s+\*\s+from\s+["']([^"']+)["']/g)) {
    out.push({ spec: match[1] as string, names: "*" });
  }
  for (const match of code.matchAll(/export\s+(type\s+)?\{([^}]*)\}\s*from\s+["']([^"']+)["']/g)) {
    if (match[1]) continue;
    const names = (match[2] as string)
      .split(",")
      .map((raw) => raw.trim())
      .filter((raw) => raw && !raw.startsWith("type "))
      .map((raw) => (raw.split(/\s+as\s+/)[0] as string).trim());
    if (names.length > 0) out.push({ spec: match[3] as string, names });
  }
  return out;
}

/**
 * The source a component's tokens are read from: its own file whole, then the
 * declarations it imports from local helper modules, then what those
 * declarations use, transitively. `isBoundary` stops at modules that are not
 * the component's own (another catalog component, generic utilities).
 */
export function collectSource(
  entry: string,
  host: SourceHost,
  isBoundary: (file: string) => boolean,
): { files: string[]; code: string } {
  const files: string[] = [];
  const chunks: string[] = [];
  const taken = new Map<string, Set<string>>();
  const queue: { file: string; names: string[] | "*" }[] = [{ file: entry, names: "*" }];

  while (queue.length > 0 && files.length < 40) {
    const item = queue.shift() as { file: string; names: string[] | "*" };
    const raw = host.read(item.file);
    if (raw === null) continue;
    const code = stripComments(raw);
    const seen = taken.get(item.file) ?? new Set<string>();
    if (!taken.has(item.file)) {
      taken.set(item.file, seen);
      files.push(item.file);
    }

    let used: Set<string>;
    let usedText: string;
    if (item.names === "*") {
      if (seen.has("*")) continue;
      seen.add("*");
      chunks.push(code);
      used = identifiers(code);
      // The import statement itself is not a use of what it imports.
      usedText = code.replace(/import\s+[^;]*?\s+from\s+["'][^"']+["'];?/g, "");
    } else {
      if (seen.has("*")) continue;
      const decls = topLevelDeclarations(code);
      const pending = [...item.names];
      const picked: string[] = [];
      used = new Set<string>();
      while (pending.length > 0) {
        const wanted = pending.pop() as string;
        if (seen.has(wanted)) continue;
        // `map.prop` asks for one property of an object-literal declaration.
        const [name, prop] = wanted.split(".") as [string, string | undefined];
        if (prop !== undefined && seen.has(name)) continue;
        seen.add(wanted);
        const declaration = decls.get(name);
        const text =
          declaration === undefined
            ? undefined
            : prop === undefined
              ? declaration
              : (objectMember(declaration, prop) ?? declaration);
        if (!text) continue;
        if (text === declaration) seen.add(name);
        chunks.push(text);
        picked.push(text);
        for (const id of identifiers(text)) {
          used.add(id);
          if (decls.has(id) && !seen.has(id)) pending.push(id);
        }
      }
      usedText = picked.join("\n");
    }

    for (const [local, binding] of importBindings(code)) {
      if (!used.has(local)) continue;
      const target = host.resolve(item.file, binding.spec);
      if (!target || target === item.file || isBoundary(target)) continue;
      if (binding.imported === "*") {
        queue.push({ file: target, names: "*" });
        continue;
      }
      const members = memberReads(usedText, local);
      queue.push({
        file: target,
        names: members ? members.map((prop) => `${binding.imported}.${prop}`) : [binding.imported],
      });
    }

    // An entry that re-exports its component from elsewhere *is* that file, so
    // the catalog boundary does not apply to it; anywhere else it does.
    for (const reExport of reExports(code)) {
      const target = host.resolve(item.file, reExport.spec);
      if (!target || target === item.file) continue;
      if (item.file !== entry && isBoundary(target)) continue;
      const wanted =
        reExport.names === "*" || item.names === "*"
          ? reExport.names
          : reExport.names.filter((name) => item.names.includes(name));
      if (wanted === "*" || wanted.length > 0) queue.push({ file: target, names: wanted });
    }
  }

  return { files, code: chunks.join("\n") };
}
