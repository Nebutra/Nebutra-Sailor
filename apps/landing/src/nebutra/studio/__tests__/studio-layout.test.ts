import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const WORKBENCH = join(__dirname, "../studio-workbench.tsx");
const KNOBS = join(__dirname, "../studio-knobs.tsx");
const ACCOUNT = join(__dirname, "../studio-account.tsx");
const CATALOG = join(__dirname, "../studio-catalog.tsx");
const FRAME = join(__dirname, "../studio-frame.tsx");
const STUDIO_CSS = join(__dirname, "../studio.css");
const STUDIO_PAGE = join(__dirname, "../../../app/[lang]/(marketing)/sailor/studio/page.tsx");
const EN_MESSAGES = join(__dirname, "../../../../messages/en.json");

describe("Studio layout contract", () => {
  it("shows one preview suite at a time instead of stacking every demo", () => {
    const source = readFileSync(WORKBENCH, "utf8");

    expect(source).toContain('activeSuite === "forms"');
    expect(source).toContain('activeSuite === "pricing"');
    expect(source).not.toContain("<FormsPanel active=");
    expect(source).not.toContain("<PricingPanel active=");
    expect(source).not.toContain("Focused");
  });

  it("keeps pricing cards as a column so features never collide with the CTA", () => {
    const source = readFileSync(WORKBENCH, "utf8");

    expect(source).toContain("theme-pricing-grid");
    expect(source).toContain("flex h-full min-w-0 flex-col");
    expect(source).toContain("mt-auto");
    expect(source).not.toContain("-top-3 -translate-x-1/2 absolute left-1/2");
  });

  it("keeps registry rows to name, description, and swatches", () => {
    const source = readFileSync(WORKBENCH, "utf8");

    expect(source).not.toContain(">{theme.kind}<");
    expect(source).not.toContain("theme.proves[0]");
    expect(source).not.toContain("border-white/10");
  });

  it("lets the pricing grid go three columns before the canvas is ultrawide", () => {
    const css = readFileSync(STUDIO_CSS, "utf8");

    expect(css).toContain("@container theme-preview (min-width: 40rem)");
    expect(css).toContain("grid-template-columns: repeat(3, minmax(0, 1fr))");
  });

  it("sizes charts from the selected artboard, not the browser breakpoint", () => {
    const source = readFileSync(WORKBENCH, "utf8");
    const css = readFileSync(STUDIO_CSS, "utf8");

    expect(source).toContain("theme-preview-artboard");
    expect(source).toContain("theme-charts-grid");
    expect(source).not.toContain("lg:grid-cols-3");
    expect(css).toMatch(/\.theme-preview-artboard\s*\{[^}]*container:\s*theme-preview/);
    expect(css).toContain(".theme-charts-grid");
    expect(css).not.toMatch(/\.theme-preview-canvas\s*\{[^}]*container:\s*theme-preview/);
  });

  it("gives the live preview pane a bounded scrollport instead of a 680px floor", () => {
    const source = readFileSync(WORKBENCH, "utf8");
    const catalog = readFileSync(CATALOG, "utf8");

    expect(source).toContain("theme-preview-canvas");
    expect(source).toContain("min-h-0 flex-1 overflow-auto");
    expect(source).not.toContain("min-h-[680px]");
    expect(source).not.toContain("min-h-[640px]");
    expect(source).not.toContain("h-[calc(100dvh-3rem)]");
    expect(catalog).not.toContain("minHeight");
  });

  it("puts the controls beside the canvas when wide and under it as a sheet when narrow", () => {
    const css = readFileSync(STUDIO_CSS, "utf8");

    expect(css).toContain('"panel canvas"');
    expect(css).toMatch(/grid-template-areas:\s*"canvas"\s*"panel"/);
    expect(css).toContain('.studio-panel[data-sheet="closed"] .studio-panel-body');
  });

  it("keeps the apply command outside every scroll region", () => {
    const source = readFileSync(WORKBENCH, "utf8");
    const layoutEnd = source.lastIndexOf("<PreviewCanvas");
    const bar = source.lastIndexOf("<ApplyBar");

    expect(bar).toBeGreaterThan(layoutEnd);
    expect(source).toContain("applyCommand(preset)");
  });

  it("opens on a real page, with the component catalog as the last tab", () => {
    const source = readFileSync(WORKBENCH, "utf8");
    const en = JSON.parse(readFileSync(EN_MESSAGES, "utf8")) as {
      sailorStudio: { suites: { components: string } };
    };

    expect(source).toContain('useState<PreviewSuite>("dashboard")');
    expect(source).toMatch(/"ai-chat",\s*"components",\s*\]/);
    expect(en.sailorStudio.suites.components).toBe("All components");
  });

  it("names an untouched knob Default in US English, never the jargon chip", () => {
    const knobs = readFileSync(KNOBS, "utf8");
    const en = JSON.parse(readFileSync(EN_MESSAGES, "utf8")) as {
      sailorStudio: { knobs: Record<string, unknown> };
    };

    expect(knobs).not.toContain(">\n            Language\n");
    expect(knobs).not.toContain('"base" ? "Language"');
    expect(en.sailorStudio.knobs.default).toBe("Default");
    expect(en.sailorStudio.knobs.reset).toBe("Reset");
    expect(JSON.stringify(en.sailorStudio)).not.toMatch(/\bcolour\b/i);
  });

  it("isolates light/dark artboard tokens, uses --elevation-card, and preserves monospace faces", () => {
    const source = readFileSync(WORKBENCH, "utf8");
    const css = readFileSync(STUDIO_CSS, "utf8");

    expect(source).toContain("var(--elevation-card)");
    expect(source).not.toContain("var(--shadow-md");
    expect(css).toContain('[data-mode="light"]');
    expect(css).toContain('[data-mode="dark"]');
    expect(css).toContain("color-scheme: light");
    expect(css).toContain("color-scheme: dark");
    expect(css).toContain(".font-mono");
    expect(css).toContain("var(--font-mono");
  });

  it("uses paintedCarrierForPreset in studio-frame and lazy-loads the catalog manifest", () => {
    const frame = readFileSync(FRAME, "utf8");
    const workbench = readFileSync(WORKBENCH, "utf8");
    const page = readFileSync(STUDIO_PAGE, "utf8");

    expect(frame).toContain("paintedCarrierForPreset");
    expect(frame).not.toMatch(/\bcarrierForPreset\s*\(/);
    expect(workbench).toContain('import("./studio-catalog")');
    expect(workbench).toContain("<ThumbStyles />");
    expect(page).toContain("<main");
    expect(page).toContain('id="main-content"');
  });

  it("uses accessible Tooltips instead of native title tooltips on controls", () => {
    const workbench = readFileSync(WORKBENCH, "utf8");
    const knobs = readFileSync(KNOBS, "utf8");
    const account = readFileSync(ACCOUNT, "utf8");
    const nativeTitleOnControl = /<(?:Button|ToggleGroupItem|button|a|span|div)[^>]*\btitle=/;

    expect(workbench).not.toMatch(nativeTitleOnControl);
    expect(knobs).not.toMatch(nativeTitleOnControl);
    expect(account).not.toMatch(nativeTitleOnControl);
    expect(workbench).toContain("<Tooltip");
  });
});
