import {
  type BuildTokenModelInput,
  buildTokenModel,
  cssLayer,
  type TokenModel,
  valuesLayer,
} from "../serialize/token-model";

/**
 * `var(--name)` for a made-up name. Built rather than written out so the
 * repo's undefined-variable guard (scripts/lint-defined-css-vars.mjs), which
 * reads every literal `var(--x)` as a stylesheet reference, does not take
 * these fixtures for one.
 */
export const ref = (name: string) => `var(--${name})`;

/** The production namer's shape, cut down to the groups the fixture uses. */
export function fixtureNamer({ path }: { path: string[] }): string | null {
  const [head, ...rest] = path;
  const tail = rest.join("-");
  switch (head) {
    case "color":
      return rest[0] === "white" ? null : tail;
    case "size":
    case "scale":
    case "shadcn":
    case "legacy":
      return tail;
    case "duration":
      return `duration-${tail}`;
    case "easing":
      return `ease-${tail}`;
    case "fontFamily":
      return `font-${tail}`;
    case "fontWeight":
      return `font-weight-${tail}`;
    case "radius":
      return rest[0] === "default" ? "radius" : `radius-${tail}`;
    case "brand":
      return rest[0] === "gradient" ? `brand-gradient-${rest.slice(1).join("-")}` : `brand-${tail}`;
    case "elevation":
      return `elevation-${tail}`;
    default:
      return path.join("-");
  }
}

export const fixtureSources: BuildTokenModelInput["sources"] = {
  core: {
    color: {
      white: { $value: "#ffffff", $type: "color" },
      blue: {
        "400": { $value: "#3366ff", $type: "color" },
        "500": { $value: "#0033fe", $type: "color" },
      },
    },
    // Same variable name as scale.neutral.1, declared earlier: must lose.
    legacy: { "neutral-1": { $value: "#ff0000", $type: "color" } },
    size: { radius: { md: { $value: "6px", $type: "dimension" } } },
    duration: { micro: { $value: "100ms", $type: "duration" } },
    easing: { out: { $value: "cubic-bezier(0.16, 1, 0.3, 1)", $type: "cubicBezier" } },
    fontFamily: {
      sans: {
        $value: 'var(--font-geist-sans, "Geist"), system-ui, sans-serif',
        $type: "fontFamily",
      },
    },
    fontWeight: { heading: { $value: "600", $type: "string" } },
    tracking: { tight: { $value: "-0.04em", $type: "string" } },
    layer: { raised: { $value: "10", $type: "string" } },
  },
  semantic: {
    brand: {
      primary: { $value: "{color.blue.500}", $type: "color", $description: "Brand mark colour." },
      gradient: {
        logo: { $value: "linear-gradient(135deg, #0033fe 0%, #0bf1c3 100%)", $type: "gradient" },
      },
    },
    radius: { default: { $value: "{size.radius.md}", $type: "dimension" } },
  },
  light: {
    scale: {
      neutral: {
        "1": { $value: "{color.white}", $type: "color" },
        "12": { $value: "#111111", $type: "color", $description: "High-contrast text." },
      },
    },
    shadcn: {
      background: { $value: "210 20% 98%", $type: "string" },
      primary: { $value: "226 100% 50%", $type: "string" },
    },
    elevation: { sm: { $value: "0 1px 2px 0 rgb(0 0 0 / 0.05)", $type: "shadow" } },
  },
  dark: {
    brand: { primary: { $value: "{color.blue.400}", $type: "color" } },
    scale: {
      neutral: {
        "1": { $value: "#0a0a0a", $type: "color" },
        "12": { $value: "#fafafa", $type: "color" },
      },
    },
    shadcn: {
      background: { $value: "220 11% 5%", $type: "string" },
      primary: { $value: "226 100% 60%", $type: "string" },
    },
    elevation: { sm: { $value: "0 1px 2px 0 rgb(0 0 0 / 0.3)", $type: "shadow" } },
  },
};

export const fixtureRecipeCss = `
@custom-variant hover { &:hover { @slot; } }
:root {
  /* defaults */
  --radius-control: 0.5rem;
  --radius-button: var(--radius-control);
  --btn-default-bg: hsl(var(--primary));
  --btn-default-hover-bg: color-mix(in srgb, hsl(var(--primary)) 90%, transparent);
  --control-height-md: 2.5rem;
  --radius-chip: min(0.375rem, 12px);
  --category-1: oklch(from hsl(var(--primary)) l c h);
  --surface-alias: var(--neutral-1);
  --elevation-overlay: var(
    --shadow-xl,
    0 20px 25px -5px rgb(0 0 0 / 0.1),
    0 8px 10px -6px rgb(0 0 0 / 0.1)
  );
}
.dark {
  --control-border: color-mix(in oklab, hsl(var(--background)) 50%, white);
}
:root {
  --control-border: color-mix(in oklab, hsl(var(--background)) 50%, black);
}
@property --btn-default-bg { syntax: "<color>"; inherits: true; initial-value: transparent; }
@theme inline { --color-hairline: red; }
.btn { --not-a-token: 1px; }
`;

export const fixtureLanguageCss = `
/** Brand carrier skin: Demo */
:root,
html[data-brand="demo"] {
  --primary: 64 89% 54%;
  --radius-control: 6px;
  --role-canvas: 0 0% 100%;
  --brand: 0 0% 5%;
}

.dark,
html.dark[data-brand="demo"] {
  --role-canvas: 210 11% 4%;
}
`;

export function fixtureModel(overrides: Partial<BuildTokenModelInput> = {}): TokenModel {
  return buildTokenModel({
    language: { id: "demo", name: "Demo" },
    defaultMode: "dark",
    sources: fixtureSources,
    cssVarName: fixtureNamer,
    derive: [
      (tree) => {
        const scale = tree.scale as { neutral: Record<string, unknown> };
        scale.neutral["6"] = { $value: "#cccccc", $type: "color" };
      },
    ],
    layers: [
      valuesLayer(
        "styles",
        {
          "--neutral-1": { light: "#000000" },
          "--edge-faint": { light: "rgb(0 0 0 / 0.04)", dark: "rgb(255 255 255 / 0.04)" },
        },
        { fillOnly: true },
      ),
      cssLayer("recipe", fixtureRecipeCss),
      cssLayer("language", fixtureLanguageCss),
    ],
    ...overrides,
  });
}
