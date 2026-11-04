/**
 * The custom properties the plugin window uses, cut from @nebutra/tokens'
 * styles.css at build time, so the window looks like the system without
 * shipping the whole stylesheet into Figma.
 *
 * Reads the top-level `:root` and `.dark` blocks only (later blocks win, as
 * in the cascade); `@supports`, `@layer`, `@theme` and other nested rules are
 * left out. Keeps the named tokens plus every token they reference through
 * `var()`, and writes dark values under `.figma-dark`, the class Figma puts on
 * the window's <html> in dark mode, only where they differ from light.
 */

export const UI_TOKENS = [
  "--neutral-1",
  "--neutral-2",
  "--neutral-3",
  "--neutral-6",
  "--neutral-11",
  "--neutral-12",
  "--primary",
  "--primary-foreground",
  "--ring",
  "--destructive",
  "--destructive-strong",
  "--warning-strong",
  "--radius-sm",
  "--radius-md",
  "--radius-lg",
  "--font-sans",
  "--font-mono",
  "--font-weight-medium",
  "--type-xs-size",
  "--type-xs-leading",
  "--type-sm-size",
  "--duration-micro",
  "--duration-flow",
  "--ease-out",
];

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//gu, "");
}

/** Top-level rules as `{ selector, body }`; nested blocks stay inside their body. */
export function topLevelRules(css) {
  const rules = [];
  let depth = 0;
  let start = 0;
  let bodyStart = 0;
  let selector = "";
  let quote = null;
  for (let i = 0; i < css.length; i += 1) {
    const char = css[i];
    if (quote) {
      if (char === quote && css[i - 1] !== "\\") quote = null;
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === "{") {
      if (depth === 0) {
        selector = css.slice(start, i).trim();
        bodyStart = i + 1;
      }
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        rules.push({ selector, body: css.slice(bodyStart, i) });
        start = i + 1;
      }
    } else if (char === ";" && depth === 0) start = i + 1;
  }
  return rules;
}

function declarations(body) {
  const out = new Map();
  const add = (text) => {
    const colon = text.indexOf(":");
    if (colon < 0) return;
    const name = text.slice(0, colon).trim();
    if (name.startsWith("--"))
      out.set(
        name,
        text
          .slice(colon + 1)
          .trim()
          .replace(/\s+/gu, " "),
      );
  };
  let parens = 0;
  let start = 0;
  let quote = null;
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (quote) {
      if (char === quote && body[i - 1] !== "\\") quote = null;
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === "(") parens += 1;
    else if (char === ")") parens -= 1;
    else if (char === ";" && parens === 0) {
      add(body.slice(start, i));
      start = i + 1;
    }
  }
  add(body.slice(start));
  return out;
}

/** Light and dark custom properties, each the merge of every top-level block. */
export function tokenBlocks(css) {
  const light = new Map();
  const darkOnly = new Map();
  for (const rule of topLevelRules(stripComments(css))) {
    const target = rule.selector === ":root" ? light : rule.selector === ".dark" ? darkOnly : null;
    if (!target) continue;
    for (const [name, value] of declarations(rule.body)) target.set(name, value);
  }
  return { light, dark: new Map([...light, ...darkOnly]) };
}

function references(value) {
  return [...value.matchAll(/var\(\s*(--[\w-]+)/gu)].map((match) => match[1]);
}

export function uiTokenCss(css, names) {
  const { light, dark } = tokenBlocks(css);
  const missing = names.filter((name) => !light.has(name) && !dark.has(name));
  if (missing.length) throw new Error(`@nebutra/tokens does not define ${missing.join(", ")}`);

  const keep = new Set();
  const queue = [...names];
  while (queue.length) {
    const name = queue.shift();
    if (keep.has(name)) continue;
    keep.add(name);
    // A reference with no definition (a next/font variable, say) falls back in the browser.
    for (const value of [light.get(name), dark.get(name)])
      for (const ref of references(value ?? ""))
        if (light.has(ref) || dark.has(ref)) queue.push(ref);
  }

  const order = [...new Set([...light.keys(), ...dark.keys()])].filter((name) => keep.has(name));
  const line = (name, value) => `  ${name}: ${value};\n`;
  const root = order.filter((name) => light.has(name)).map((name) => line(name, light.get(name)));
  const darker = order
    .filter((name) => dark.get(name) !== light.get(name))
    .map((name) => line(name, dark.get(name)));
  return `:root {\n${root.join("")}}\n.figma-dark {\n${darker.join("")}}\n`;
}
