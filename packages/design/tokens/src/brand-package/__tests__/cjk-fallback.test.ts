import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { fontFamilies } from "../../values";
import { emitBrandCss, normalizeBrandPackage } from "../index";

/**
 * Behind the MiSans webfont, Chinese needs a system face on every desktop OS, named before
 * the generic family so the browser does not pick one by itself (on macOS before 10.11 that is
 * Hiragino Sans, with Japanese glyph forms). PingFang SC is macOS, Hiragino Sans GB older macOS,
 * Microsoft YaHei Windows, Noto Sans CJK SC Linux. The default stacks and every design
 * language's stacks carry the same tail in the same order.
 */
const CJK_TAIL = [
  "MiSans",
  "PingFang SC",
  "Hiragino Sans GB",
  "Microsoft YaHei",
  "Noto Sans CJK SC",
];

const GENERIC = new Set([
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
  "system-ui",
  "sans-serif",
  "serif",
  "monospace",
  "-apple-system",
  "BlinkMacSystemFont",
]);

const BRANDS_DIR = fileURLToPath(new URL("../../../brands", import.meta.url));

/** `var(--x, "Family")` → `Family`, quotes dropped. */
function families(stack: string): string[] {
  return stack
    .replace(/var\(--[\w-]+(?:\s*,\s*([^()]*))?\)/g, (_match, fallback?: string) => fallback ?? "")
    .split(",")
    .map((family) => family.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

function declaration(css: string, property: string): string {
  const value = css.match(new RegExp(`${property}:\\s*([^;]+);`))?.[1];
  assert.ok(value, `${property} is declared`);
  return value;
}

function emitted(raw: Record<string, unknown>) {
  return emitBrandCss(normalizeBrandPackage(raw as never), { mode: "global" });
}

function readBrand(id: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(BRANDS_DIR, id, "brand.json"), "utf8"));
}

const brandIds = readdirSync(BRANDS_DIR).filter((id) =>
  existsSync(join(BRANDS_DIR, id, "brand.json")),
);

describe("CJK fallback faces", () => {
  it("the default sans and cn stacks name a system CJK face for every desktop OS, after MiSans", () => {
    for (const token of ["--font-sans", "--font-cn"] as const) {
      const stack = fontFamilies(token);
      const start = stack.indexOf("MiSans");
      assert.deepEqual(stack.slice(start, start + CJK_TAIL.length), CJK_TAIL, token);
    }
  });

  it("a design language's stack gets the whole tail ahead of its first generic family", () => {
    const raw = readBrand("linear");
    const css = emitted({
      ...raw,
      typography: { ...(raw.typography as object), fontSans: "Inter, sans-serif" },
    });
    assert.deepEqual(families(declaration(css, "--font-sans")).slice(-6), [
      ...CJK_TAIL,
      "sans-serif",
    ]);
  });

  it("every shipped design language carries the tail, unless its author placed MiSans", () => {
    assert.ok(brandIds.length > 0);
    for (const id of brandIds) {
      const raw = readBrand(id);
      const css = emitted(raw);
      const typography = raw.typography as { fontSans: string; fontDisplay?: string };
      const authored = {
        "--font-sans": typography.fontSans,
        "--font-cn": typography.fontSans,
        "--font-heading": typography.fontDisplay ?? typography.fontSans,
        "--font-display": typography.fontDisplay ?? typography.fontSans,
      };
      for (const [property, source] of Object.entries(authored)) {
        if (source.includes("MiSans")) continue;
        const stack = families(declaration(css, property));
        const cut = stack.findIndex((family) => GENERIC.has(family));
        assert.deepEqual(stack.slice(cut - CJK_TAIL.length, cut), CJK_TAIL, `${id} ${property}`);
      }
    }
  });
});
