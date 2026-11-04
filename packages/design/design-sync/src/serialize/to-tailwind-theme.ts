/**
 * Token model → a Tailwind CSS v4 stylesheet.
 *
 *   @import "tailwindcss";
 *   @import "./linear.tailwind.css";
 *
 * Three parts:
 *   - `@theme static` declares the tokens whose variable is already in a
 *     Tailwind namespace (`--radius-*`, `--font-*`, `--ease-*`, `--container-*`
 *     …) under their own name, so `rounded-control` or `font-sans` read them.
 *     `static` keeps every one in the output: other tokens reference them.
 *   - `@theme inline` maps every other colour to `--color-<name>` and every
 *     other shadow to `--shadow-<name>`, as references, so `bg-primary` and
 *     `shadow-elevation-md` follow the runtime variable and therefore the mode.
 *   - `:root` / `.dark` carry the runtime values, exactly as the CSS export.
 *
 * Declaring a namespaced token in `@theme inline` as `var(--x)` of itself would
 * be a cycle; that is why the namespaced ones are declared, not mapped.
 */

import { cssBlock, darkOverrides, exportHeader } from "./to-css-variables";
import {
  type ModelToken,
  type ModelTokenType,
  TOKEN_MODES,
  type TokenMode,
  type TokenModel,
} from "./token-model";

/** Tailwind v4 theme namespaces and the token types that belong in each. */
const NAMESPACES: readonly [string, readonly ModelTokenType[]][] = [
  ["color-", ["color"]],
  ["font-weight-", ["fontWeight", "number"]],
  ["font-", ["fontFamily"]],
  ["text-", ["dimension"]],
  ["tracking-", ["dimension", "string"]],
  ["leading-", ["dimension", "number"]],
  ["breakpoint-", ["dimension"]],
  ["container-", ["dimension"]],
  ["spacing-", ["dimension"]],
  ["radius-", ["dimension"]],
  ["inset-shadow-", ["shadow"]],
  ["drop-shadow-", ["shadow"]],
  ["shadow-", ["shadow"]],
  ["blur-", ["dimension"]],
  ["perspective-", ["dimension"]],
  ["aspect-", ["number", "string"]],
  ["ease-", ["cubicBezier", "string"]],
  ["animate-", ["string"]],
];

/** The namespace a token's own variable already sits in, if its type fits. */
export function tailwindNamespace(token: ModelToken): string | null {
  for (const [prefix, types] of NAMESPACES) {
    if (token.cssVar.startsWith(prefix) && token.cssVar.length > prefix.length) {
      return types.includes(token.type) ? prefix.slice(0, -1) : null;
    }
  }
  return null;
}

export interface ToTailwindThemeOptions {
  modes?: readonly TokenMode[];
}

export function toTailwindTheme(model: TokenModel, options: ToTailwindThemeOptions = {}): string {
  const modes = options.modes?.length ? options.modes : TOKEN_MODES;
  const first = modes[0] ?? "light";
  const namespaced = model.tokens.filter((token) => tailwindNamespace(token) !== null);
  const runtime = model.tokens.filter((token) => tailwindNamespace(token) === null);
  const declared = new Set(model.tokens.map((token) => token.cssVar));

  const mappings: [string, string][] = [];
  for (const token of runtime) {
    const reference =
      token.format === "hsl-channels" ? `hsl(var(--${token.cssVar}))` : `var(--${token.cssVar})`;
    const name =
      token.type === "color"
        ? `color-${token.cssVar}`
        : token.type === "shadow"
          ? `shadow-${token.cssVar}`
          : null;
    if (name && !declared.has(name)) mappings.push([name, reference]);
  }

  const parts = [exportHeader(model, modes, "Tailwind CSS v4 theme")];
  if (modes.length > 1) parts.push("@custom-variant dark (&:where(.dark, .dark *));\n");
  parts.push(
    cssBlock(
      "@theme static",
      namespaced.map((token) => [token.cssVar, token.values[first].css]),
    ),
  );
  parts.push(cssBlock("@theme inline", mappings));
  parts.push(
    cssBlock(
      ":root",
      runtime.map((token) => [token.cssVar, token.values[first].css]),
    ),
  );
  if (modes.length > 1) parts.push(cssBlock(".dark", darkOverrides(model)));
  return parts.filter(Boolean).join("\n");
}
