import { describe, expect, it } from "vitest";
import {
  DEFAULT_STATE,
  gridStep,
  type IconBoxState,
  iconRequestUrl,
  importLine,
  jsxSnippet,
  readState,
  SIZE,
  STROKE,
  strokeClasses,
  strokeOverride,
  TONES,
  writeState,
} from "./icon-settings";

const KNOWN = new Set(["ArrowUp", "Check", "GitMerge"]);
const isIcon = (name: string) => KNOWN.has(name);
const state = (patch: Partial<IconBoxState>): IconBoxState => ({ ...DEFAULT_STATE, ...patch });

describe("readState / writeState", () => {
  it("writes nothing for the defaults, so a plain link stays plain", () => {
    expect(writeState(DEFAULT_STATE)).toBe("");
    expect(readState("", isIcon)).toEqual(DEFAULT_STATE);
  });

  it("round-trips every control", () => {
    const full = state({
      query: "arrow up",
      category: "arrows",
      drawing: "stroke",
      size: 32,
      stroke: 2.25,
      cap: "round",
      join: "bevel",
      tone: "brand",
      grid: true,
      icon: "GitMerge",
    });
    const search = writeState(full);
    expect(search).toBe(
      "?q=arrow+up&category=arrows&drawing=stroke&size=32&stroke=2.25&cap=round&join=bevel&color=brand&grid=1&icon=GitMerge",
    );
    expect(readState(search, isIcon)).toEqual(full);
  });

  it("clamps and snaps numbers to what the sliders can show", () => {
    const read = readState("?size=7&stroke=9", isIcon);
    expect(read.size).toBe(SIZE.min);
    expect(read.stroke).toBe(STROKE.max);
    expect(readState("?size=25&stroke=1.3", isIcon)).toMatchObject({ size: 24, stroke: 1.25 });
    expect(readState("?size=999", isIcon).size).toBe(SIZE.max);
  });

  it("ignores values it does not know instead of guessing", () => {
    const read = readState(
      "?size=big&stroke=thick&cap=pointy&join=x&color=pink&category=nope&drawing=3d&icon=NotAnIcon&grid=yes",
      isIcon,
    );
    expect(read).toEqual(DEFAULT_STATE);
  });

  it("accepts a URLSearchParams as well as a string", () => {
    expect(readState(new URLSearchParams("q=check"), isIcon).query).toBe("check");
  });
});

describe("stroke", () => {
  it("is null when everything is as shipped", () => {
    expect(strokeOverride(DEFAULT_STATE)).toBeNull();
  });

  it("carries only the parts that were changed", () => {
    expect(strokeOverride(state({ stroke: 2 }))).toEqual({ width: 2, cap: null, join: null });
    expect(strokeOverride(state({ cap: "round" }))).toEqual({
      width: null,
      cap: "round",
      join: null,
    });
  });

  it("writes Tailwind classes that reach the paths, since Geist sets the stroke on each one", () => {
    expect(strokeClasses(DEFAULT_STATE)).toEqual([]);
    expect(strokeClasses(state({ stroke: 2, cap: "round", join: "bevel" }))).toEqual([
      "**:[stroke-width:2]",
      "**:[stroke-linecap:round]",
      "**:[stroke-linejoin:bevel]",
    ]);
  });
});

describe("importLine", () => {
  it("writes one import, sorted and without duplicates", () => {
    expect(importLine(["Check"])).toBe('import { Check } from "@nebutra/icons";');
    expect(importLine(["GitMerge", "ArrowUp", "Check", "ArrowUp"])).toBe(
      'import { ArrowUp, Check, GitMerge } from "@nebutra/icons";',
    );
  });

  it("breaks onto one name per line past the formatter's 100 columns, as Biome would", () => {
    const many = Array.from({ length: 12 }, (_, index) => `IconNumber${index + 10}`);
    const line = importLine(many);
    expect(line.startsWith("import {\n  IconNumber10,\n")).toBe(true);
    expect(line.endsWith('\n} from "@nebutra/icons";')).toBe(true);
    expect(line.split("\n").every((row) => row.length <= 100)).toBe(true);
  });
});

describe("jsxSnippet", () => {
  it("omits every prop that is at the package default", () => {
    expect(jsxSnippet("Check", state({ size: 16 }), { strokeEditable: false })).toBe("<Check />");
  });

  it("writes size and the colour class, in that order", () => {
    expect(
      jsxSnippet("Check", state({ size: 24, tone: "success" }), { strokeEditable: false }),
    ).toBe('<Check size={24} className="text-success-strong" />');
  });

  it("adds the stroke classes only to an icon whose strokes can change", () => {
    const style = state({ size: 24, stroke: 2, tone: "brand" });
    expect(jsxSnippet("GitMerge", style, { strokeEditable: true })).toBe(
      '<GitMerge size={24} className="text-brand-mark **:[stroke-width:2]" />',
    );
    expect(jsxSnippet("Check", style, { strokeEditable: false })).toBe(
      '<Check size={24} className="text-brand-mark" />',
    );
  });

  it("adds no class for foreground, which is what an icon inherits anyway", () => {
    expect(TONES.find((tone) => tone.id === "foreground")?.className).toBeNull();
  });
});

describe("gridStep", () => {
  it("shows every unit of the 16-unit grid once a unit is at least 3px", () => {
    expect(gridStep(48)).toBe(1);
    expect(gridStep(64)).toBe(1);
  });

  it("thins the grid at small sizes rather than painting a solid tint", () => {
    expect(gridStep(16)).toBe(4);
    expect(gridStep(20)).toBe(4);
    expect(gridStep(24)).toBe(2);
    expect(gridStep(32)).toBe(2);
  });

  it("always divides the 16 units evenly, so the last dot lands on the edge", () => {
    for (let size = SIZE.min; size <= SIZE.max; size += SIZE.step) {
      expect(16 % gridStep(size)).toBe(0);
      expect((size / 16) * gridStep(size)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("iconRequestUrl", () => {
  const meta = { github: "https://github.com/acme", name: "Acme" };

  it("opens a new issue on the repository named from the brand metadata", () => {
    const url = new URL(iconRequestUrl(meta, "rocket"));
    expect(url.origin + url.pathname).toBe("https://github.com/acme/Acme-Sailor/issues/new");
    expect(url.searchParams.get("title")).toBe("Icon request: rocket");
    expect(url.searchParams.get("body")).toContain("rocket");
  });

  it("encodes what was typed and survives an empty query", () => {
    expect(new URL(iconRequestUrl(meta, 'a&b "c"')).searchParams.get("title")).toBe(
      'Icon request: a&b "c"',
    );
    expect(new URL(iconRequestUrl(meta, "  ")).searchParams.get("title")).toBe("Icon request");
  });
});
