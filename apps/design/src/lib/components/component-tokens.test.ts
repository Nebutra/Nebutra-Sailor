import { describe, expect, it } from "vitest";
import {
  type ComponentToken,
  collectSource,
  indexCss,
  type SourceHost,
  stripComments,
  tokensForClass,
  tokensForCode,
  varRefs,
} from "./component-tokens";

/**
 * `var(--name)` for a name no stylesheet defines. Built rather than written
 * out so the repo's undefined-variable guard (scripts/lint-defined-css-vars.mjs)
 * does not take these fixtures for references.
 */
const ref = (name: string) => `var(--${name})`;

// A miniature of the real stylesheet chain: Tailwind's default theme, then the
// token sheet's `@theme inline` block, then recipe rules. Later sources win.
const TAILWIND_DEFAULT = `
@theme default {
  --spacing: 0.25rem;
  --radius-lg: 0.5rem;
  --font-weight-medium: 500;
  --color-white: #fff;
}
`;

const TOKENS = `
/* a comment that mentions ${ref("not-read")} */
@theme inline {
  --color-primary: hsl(var(--primary));
  --color-muted-foreground: hsl(var(--muted-foreground));
  --color-neutral-12: var(--neutral-12);
  --color-hairline: hsl(var(--foreground) / var(--hairline-alpha));
  --radius-lg: 0.5rem;
  --shadow-sm: var(--elevation-sm);
  --text-sm: var(--type-sm-size);
  --text-sm--line-height: var(--type-sm-leading);
  --ease-out: var(--motion-ease-out);
  --transition-duration-micro: var(--motion-duration-micro);
}
:root {
  --primary: 225 7.7% 10.2%;
}
.dark {
  --control-border: color-mix(in oklab, hsl(var(--foreground)) 58%, hsl(var(--background)));
}
@utility rounded-control {
  border-radius: var(--radius-control);
}
.btn-brand-default {
  border-radius: var(--btn-default-radius, var(--radius-md, 0.375rem));
  --private: ${ref("set-not-read")};
}
@media (hover: hover) {
  .btn-brand-default:hover:not(:disabled) {
    background-color: var(--btn-default-hover-bg, hsl(var(--primary)));
  }
}
`;

const INDEX = indexCss([TAILWIND_DEFAULT, TOKENS]);

function names(hits: { name: string }[]): string[] {
  return hits.map((hit) => hit.name);
}

describe("stripComments / varRefs", () => {
  it("drops comments but keeps strings that look like comments", () => {
    const code = `const a = "https://x.test/*not*/"; // ${ref("gone")}\n/* ${ref("gone-too")} */ const b = 1;`;
    const out = stripComments(code);
    expect(out).toContain('"https://x.test/*not*/"');
    expect(out).not.toContain("--gone");
  });

  it("reads nested fallbacks, in order, once", () => {
    expect(varRefs(`var(--a, var(--b, 1px)) ${ref("a")}`)).toEqual(["--a", "--b"]);
  });

  it("skips a name cut short by template interpolation", () => {
    // `var(--control-height-${size})` names a family, not a variable.
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the input is source text containing a template placeholder, on purpose.
    expect(varRefs("var(--control-height-${size}) var(--x)")).toEqual(["--x"]);
  });
});

describe("indexCss", () => {
  it("records theme variables with their inline flag, later sources winning", () => {
    expect(INDEX.theme.get("--spacing")).toEqual({ value: "0.25rem", inline: false });
    expect(INDEX.theme.get("--radius-lg")).toEqual({ value: "0.5rem", inline: true });
    expect(INDEX.theme.get("--color-primary")?.inline).toBe(true);
  });

  it("maps @utility and class rules to the variables their declarations read", () => {
    expect(INDEX.rules.get("rounded-control")).toEqual([
      { name: "--radius-control", property: "border-radius" },
    ]);
    // Both the base rule and the hover rule nested in @media count; a custom
    // property the rule *sets* is not a read.
    expect(INDEX.rules.get("btn-brand-default")?.map((read) => read.name)).toEqual([
      "--btn-default-radius",
      "--radius-md",
      "--btn-default-hover-bg",
      "--primary",
    ]);
  });

  it("ignores rules that only declare custom properties", () => {
    expect(INDEX.rules.has("dark")).toBe(false);
  });
});

describe("tokensForClass", () => {
  it("resolves an inline theme colour to the variable the utility reads", () => {
    expect(tokensForClass("bg-primary", INDEX)).toEqual([
      { name: "--primary", category: "colour", role: "Fill", usage: "bg-primary", compiled: false },
    ]);
  });

  it("strips variants and the opacity modifier", () => {
    const hits = tokensForClass("hover:bg-neutral-12/90", INDEX);
    expect(names(hits)).toEqual(["--neutral-12"]);
    expect(hits[0]?.usage).toBe("hover:bg-neutral-12/90");
  });

  it("handles bracketed variants that contain colons and spaces", () => {
    expect(names(tokensForClass("[&_svg:not(.x)]:text-muted-foreground", INDEX))).toEqual([
      "--muted-foreground",
    ]);
  });

  it("prefers the type-size namespace for text-* and brings its line height", () => {
    const hits = tokensForClass("text-sm", INDEX);
    expect(names(hits)).toEqual(["--type-sm-size", "--type-sm-leading"]);
    expect(hits.every((hit) => hit.category === "typography")).toBe(true);
    expect(tokensForClass("text-muted-foreground", INDEX)[0]).toMatchObject({
      category: "colour",
      role: "Text",
    });
  });

  it("marks a literal inline theme value as compiled, not a runtime read", () => {
    expect(tokensForClass("rounded-lg", INDEX)).toEqual([
      {
        name: "--radius-lg",
        category: "radius",
        role: "Corner radius",
        usage: "rounded-lg",
        compiled: true,
        literal: "0.5rem",
      },
    ]);
  });

  it("reads a non-inline theme variable itself", () => {
    expect(tokensForClass("font-medium", INDEX)).toEqual([
      {
        name: "--font-weight-medium",
        category: "typography",
        role: "Font weight",
        usage: "font-medium",
        compiled: false,
      },
    ]);
  });

  it("maps numeric spacing to the --spacing multiplier, negative or not", () => {
    expect(names(tokensForClass("p-4", INDEX))).toEqual(["--spacing"]);
    expect(names(tokensForClass("-mt-0.5", INDEX))).toEqual(["--spacing"]);
    expect(tokensForClass("p-4", INDEX)[0]?.category).toBe("spacing");
    expect(tokensForClass("w-full", INDEX)).toEqual([]);
    // `p-0` multiplies by zero: no value of --spacing can change it.
    expect(tokensForClass("p-0", INDEX)).toEqual([]);
  });

  it("reads arbitrary values, categorised by the utility they sit in", () => {
    const radius = tokensForClass("rounded-[var(--btn-default-radius,var(--radius-md))]", INDEX);
    expect(names(radius)).toEqual(["--btn-default-radius", "--radius-md"]);
    expect(radius.every((hit) => hit.category === "radius")).toBe(true);

    expect(tokensForClass("h-[var(--control-height-md,2.5rem)]", INDEX)[0]).toMatchObject({
      name: "--control-height-md",
      category: "size",
    });
    expect(
      tokensForClass("text-[length:var(--control-font-size-md,0.875rem)]", INDEX)[0],
    ).toMatchObject({ category: "typography" });
    expect(tokensForClass("bg-(--neutral-3)", INDEX)[0]).toMatchObject({
      name: "--neutral-3",
      category: "colour",
      role: "Fill",
    });
  });

  it("follows motion utilities through the theme to their runtime rail", () => {
    expect(names(tokensForClass("duration-micro", INDEX))).toEqual(["--motion-duration-micro"]);
    expect(names(tokensForClass("ease-out", INDEX))).toEqual(["--motion-ease-out"]);
  });

  it("resolves @utility and recipe classes", () => {
    expect(names(tokensForClass("rounded-control", INDEX))).toEqual(["--radius-control"]);
    expect(names(tokensForClass("btn-brand-default", INDEX))).toContain("--btn-default-hover-bg");
  });

  it("takes a recipe read's role from the CSS property that reads it", () => {
    const hits = tokensForClass("btn-brand-default", INDEX);
    expect(hits.find((hit) => hit.name === "--btn-default-hover-bg")).toMatchObject({
      category: "colour",
      role: "Fill",
    });
    expect(hits.find((hit) => hit.name === "--btn-default-radius")).toMatchObject({
      category: "radius",
      role: "Corner radius",
    });
  });

  it("gives an arbitrary value the role of its utility family", () => {
    expect(tokensForClass("h-[var(--control-height-md)]", INDEX)[0]?.role).toBe("Height");
    expect(tokensForClass("duration-[var(--motion-duration-flow)]", INDEX)[0]).toMatchObject({
      category: "motion",
      role: "Duration",
    });
  });

  it("returns nothing for a class with no token behind it", () => {
    expect(tokensForClass("flex", INDEX)).toEqual([]);
    expect(tokensForClass("bg-transparent", INDEX)).toEqual([]);
    expect(tokensForClass("default", INDEX)).toEqual([]);
  });
});

describe("tokensForCode", () => {
  const code = `
    // a comment: bg-primary ${ref("commented")}
    export const thing = cva("inline-flex bg-primary hover:bg-primary/90 rounded-lg", {
      variants: { tone: { quiet: "text-muted-foreground" } },
    });
    const style = { height: "var(--control-height-md)" };
  `;
  const tokens = tokensForCode(code, INDEX);
  const byName = new Map(tokens.map((token) => [token.name, token]));

  it("merges every usage of a variable into one row", () => {
    expect(byName.get("--primary")).toEqual<ComponentToken>({
      name: "--primary",
      category: "colour",
      roles: ["Fill"],
      usages: ["bg-primary", "hover:bg-primary/90"],
      compiled: false,
    });
  });

  it("includes var() reads outside class strings and skips comments", () => {
    expect(byName.get("--control-height-md")?.category).toBe("size");
    expect(byName.has("--commented")).toBe(false);
  });

  it("orders rows by category, then name", () => {
    expect(tokens.map((token) => token.name)).toEqual([
      "--muted-foreground",
      "--primary",
      "--radius-lg",
      "--control-height-md",
    ]);
  });

  it("carries the compiled literal onto the row", () => {
    expect(byName.get("--radius-lg")).toMatchObject({ compiled: true, literal: "0.5rem" });
  });
});

describe("collectSource", () => {
  const files: Record<string, string> = {
    "/ui/primitives/thing.tsx": `
      import { cn } from "../utils/cn";
      import { thingVariants } from "./thing-variants";
      import { Other } from "./other";
      import { shared } from "./shared";
      export function Thing() { return cn(thingVariants(), shared, Other); }
    `,
    "/ui/primitives/thing-variants.ts": `
      import { focusRing } from "./form";
      export const thingVariants = cva(["bg-primary", focusRing]);
    `,
    "/ui/primitives/form.ts": `
      export const focusRing = "ring-(--ring-colour)";
      export const unrelated = "bg-(--unrelated)";
    `,
    "/ui/primitives/shared.ts": `
      const base = "text-(--shared-text)";
      export const shared = \`\${base} p-2\`;
      export const notImported = "bg-(--not-imported)";
    `,
    "/ui/primitives/other.tsx": `export const Other = "bg-(--other-component)";`,
    "/ui/utils/cn.ts": `export const cn = (...a) => "bg-(--utility-module)";`,
  };
  /** An in-memory module graph with relative resolution, like the fs host. */
  const makeHost = (map: Record<string, string>): SourceHost => ({
    read: (file) => map[file] ?? null,
    resolve: (from, spec) => {
      const dir = from.slice(0, from.lastIndexOf("/"));
      const parts = `${dir}/${spec}`.split("/");
      const out: string[] = [];
      for (const part of parts) {
        if (part === "..") out.pop();
        else if (part !== ".") out.push(part);
      }
      const base = out.join("/");
      for (const ext of [".ts", ".tsx"]) if (map[base + ext]) return base + ext;
      return null;
    },
  });
  const host = makeHost(files);
  const boundary = (file: string) =>
    file.includes("/utils/") || file === "/ui/primitives/other.tsx";

  const result = collectSource("/ui/primitives/thing.tsx", host, boundary);
  const tokens = tokensForCode(result.code, INDEX).map((token) => token.name);

  it("follows imported names into helper modules, transitively", () => {
    expect(result.files).toEqual([
      "/ui/primitives/thing.tsx",
      "/ui/primitives/thing-variants.ts",
      "/ui/primitives/shared.ts",
      "/ui/primitives/form.ts",
    ]);
    expect(tokens).toEqual(
      expect.arrayContaining(["--primary", "--ring-colour", "--shared-text", "--spacing"]),
    );
  });

  it("takes only the declarations it imports, plus the locals they use", () => {
    expect(tokens).not.toContain("--unrelated");
    expect(tokens).not.toContain("--not-imported");
  });

  it("stops at another component and at utility modules", () => {
    expect(tokens).not.toContain("--other-component");
    expect(tokens).not.toContain("--utility-module");
  });

  it("follows an entry that re-exports its component from another file", () => {
    const reexport = makeHost({
      ...files,
      "/ui/layout/Thing.tsx": `export { Other as Thing, type OtherProps } from "../primitives/other";`,
    });
    const out = collectSource("/ui/layout/Thing.tsx", reexport, boundary);
    expect(out.files).toEqual(["/ui/layout/Thing.tsx", "/ui/primitives/other.tsx"]);
    expect(tokensForCode(out.code, INDEX).map((token) => token.name)).toEqual([
      "--other-component",
    ]);
  });

  it("narrows a shared class-name map to the properties the component reads", () => {
    const mapped: Record<string, string> = {
      "/ui/primitives/modal.tsx": `
        import { surfaces } from "./surfaces";
        export const Modal = () => cn(surfaces.modal, surfaces["modal"]);
      `,
      "/ui/primitives/surfaces.ts": `
        const ring = "ring-(--shared-ring)";
        export const surfaces = {
          modal: [ring, "bg-(--modal-fill)"].join(" "),
          sheet: "bg-(--sheet-fill)",
        } as const;
      `,
    };
    const out = collectSource("/ui/primitives/modal.tsx", makeHost(mapped), () => false);
    const found = tokensForCode(out.code, INDEX).map((token) => token.name);
    expect(found).toEqual(expect.arrayContaining(["--modal-fill", "--shared-ring"]));
    expect(found).not.toContain("--sheet-fill");
  });

  it("takes the whole map when the component reads it as a whole", () => {
    const whole: Record<string, string> = {
      "/ui/primitives/modal.tsx": `
        import { surfaces } from "./surfaces";
        export const Modal = () => Object.values(surfaces);
      `,
      "/ui/primitives/surfaces.ts": `export const surfaces = { modal: "bg-(--modal-fill)", sheet: "bg-(--sheet-fill)" };`,
    };
    const out = collectSource("/ui/primitives/modal.tsx", makeHost(whole), () => false);
    expect(tokensForCode(out.code, INDEX).map((token) => token.name)).toEqual([
      "--modal-fill",
      "--sheet-fill",
    ]);
  });
});
