import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { tokenBlocks, UI_TOKENS, uiTokenCss } from "./token-css.mjs";

const SAMPLE = `
/* header comment with { braces } */
:root {
  --a: 1px; /** inline note: with ; and } inside */
  --b: var(--a);
  --stack:
    var(--font-x, "Geist"),
    system-ui;
}
@supports (color: oklch(0 0 0)) {
  :root { --a: 99px; }
}
@theme inline {
  --color-a: var(--a);
}
.dark {
  --b: 2px;
}
:root {
  --c: hsl(var(--b));
}
@layer base {
  :root { --a: 50px; }
}
`;

describe("tokenBlocks", () => {
  it("merges the top-level :root and .dark blocks and nothing nested", () => {
    const { light, dark } = tokenBlocks(SAMPLE);
    expect(light.get("--a")).toBe("1px");
    expect(light.get("--stack")).toBe('var(--font-x, "Geist"), system-ui');
    expect(light.get("--c")).toBe("hsl(var(--b))");
    expect(light.has("--color-a")).toBe(false);
    expect(dark.get("--b")).toBe("2px");
    expect(dark.get("--a")).toBe("1px");
  });
});

describe("uiTokenCss", () => {
  it("keeps the named tokens and what they reference, dark only where it differs", () => {
    const css = uiTokenCss(SAMPLE, ["--c"]);
    expect(css).toBe(
      ":root {\n  --a: 1px;\n  --b: var(--a);\n  --c: hsl(var(--b));\n}\n.figma-dark {\n  --b: 2px;\n}\n",
    );
  });

  it("throws on a token the stylesheet does not define", () => {
    expect(() => uiTokenCss(SAMPLE, ["--missing"])).toThrow(/--missing/);
  });

  it("resolves every token the plugin UI uses from @nebutra/tokens", () => {
    const require = createRequire(import.meta.url);
    const styles = readFileSync(require.resolve("@nebutra/tokens/styles.css"), "utf8");
    const css = uiTokenCss(styles, UI_TOKENS);
    for (const name of UI_TOKENS) expect(css).toContain(`${name}:`);
    expect(css).toMatch(/\.figma-dark \{/);
    expect(css).not.toMatch(/\/\*/);
  });

  it("inlines every token ui.css reads that ui.css does not define itself", () => {
    const sheet = readFileSync(new URL("../src/ui/ui.css", import.meta.url), "utf8").replace(
      /\/\*[\s\S]*?\*\//gu,
      "",
    );
    const read = new Set([...sheet.matchAll(/var\((--[\w-]+)/gu)].map((match) => match[1]));
    const own = new Set([...sheet.matchAll(/(--[\w-]+)\s*:/gu)].map((match) => match[1]));
    const missing = [...read].filter((name) => !own.has(name) && !UI_TOKENS.includes(name));
    expect(missing).toEqual([]);
  });
});
