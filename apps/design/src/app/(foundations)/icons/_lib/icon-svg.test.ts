import * as AllIcons from "@nebutra/icons";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  drawingOf,
  iconTree,
  PNG_SCALES,
  pngPlan,
  type SvgNode,
  serializeSvg,
  spriteSvg,
} from "./icon-svg";

const ICONS = AllIcons as unknown as Record<string, unknown>;
const NAMES = Object.keys(AllIcons).filter((name) => name !== "IconProps");
const tree = (name: string): SvgNode => {
  const node = iconTree(ICONS[name]);
  if (!node) throw new Error(`no tree for ${name}`);
  return node;
};

/** The browser's view of the same markup, for comparing drawings rather than strings. */
function parse(markup: string) {
  const attrs = (tag: string) =>
    [...markup.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, "gu"))].map((match) =>
      Object.fromEntries(
        [...(match[1] ?? "").matchAll(/([\w:-]+)="([^"]*)"/gu)].map((pair) => [pair[1], pair[2]]),
      ),
    );
  return { attrs };
}

describe("iconTree", () => {
  it("reads every icon in the package without a DOM", () => {
    for (const name of NAMES) {
      const node = iconTree(ICONS[name]);
      expect(node?.type, name).toBe("svg");
      expect(node?.children.length, name).toBeGreaterThan(0);
    }
  });

  it("returns null for anything that is not a forwardRef icon", () => {
    expect(iconTree(null)).toBeNull();
    expect(iconTree("Check")).toBeNull();
    expect(iconTree(() => null)).toBeNull();
  });

  it("drops the React-only props and keeps the drawing", () => {
    const check = tree("Check");
    expect(check.props).not.toHaveProperty("ref");
    expect(check.props).not.toHaveProperty("children");
    expect(check.props.viewBox).toBe("0 0 16 16");
    expect(check.children[0]?.type).toBe("path");
  });
});

describe("drawingOf", () => {
  it("calls a glyph drawn with filled outlines filled", () => {
    const drawing = drawingOf(tree("Check"));
    expect(drawing.kind).toBe("fill");
    expect(drawing.stroked).toBe(0);
    expect(drawing.filled).toBe(1);
  });

  it("calls a glyph with a currentColor stroke stroked, and counts the stroked shapes", () => {
    const merge = drawingOf(tree("GitMerge"));
    expect(merge.kind).toBe("stroke");
    expect(merge.stroked).toBe(1);
    expect(merge.filled).toBe(1);
    expect(merge.widths).toEqual([1.5]);
    expect(merge.caps).toEqual(["square"]);
    expect(merge.joins).toEqual(["round"]);
  });

  it("inherits stroke from a group, the way the renderer does", () => {
    const traces = drawingOf(tree("Traces"));
    expect(traces.kind).toBe("stroke");
    expect(traces.stroked).toBe(2);
    expect(traces.caps).toEqual(["round", "square"]);
  });

  it("calls anything with its own colours multicolour, ignoring mask and clip paint", () => {
    expect(drawingOf(tree("LogoSlackColor")).kind).toBe("color");
    expect(drawingOf(tree("AccessibilityUnread")).kind).toBe("color");
    // logo-github paints only in currentColor; its clip-path fill does not count.
    expect(drawingOf(tree("LogoGithub")).kind).toBe("fill");
  });

  it("finds a stroked minority and a filled majority across the package", () => {
    const kinds = NAMES.map((name) => drawingOf(tree(name)).kind);
    const stroked = kinds.filter((kind) => kind === "stroke").length;
    expect(stroked).toBeGreaterThan(5);
    expect(stroked).toBeLessThan(NAMES.length / 10);
    expect(kinds.filter((kind) => kind === "fill").length).toBeGreaterThan(NAMES.length / 2);
  });
});

describe("serializeSvg", () => {
  it("writes a standalone, pasteable SVG at the requested size", () => {
    const svg = serializeSvg(tree("Check"), { size: 24 });
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"')).toBe(
      true,
    );
    expect(svg).toContain('viewBox="0 0 16 16"');
    expect(svg).toContain('fill-rule="evenodd"');
    expect(svg).not.toContain("aria-hidden");
    expect(svg).not.toContain("fillRule");
    expect(svg.trimEnd().endsWith("</svg>")).toBe(true);
  });

  it("puts one element per line, indented by depth, self-closing leaves", () => {
    const lines = serializeSvg(tree("LogoGithub"), { size: 16 }).split("\n");
    expect(lines[0]).toMatch(/^<svg /u);
    expect(lines.at(-1)).toBe("</svg>");
    expect(lines.some((line) => /^ {2}<g /u.test(line))).toBe(true);
    expect(lines.some((line) => /^ {4}<path .* \/>$/u.test(line))).toBe(true);
  });

  it("draws the same thing React renders, attribute for attribute", () => {
    for (const name of ["Check", "GitMerge", "Traces", "LogoSlackColor", "FunctionNode"]) {
      const Icon = ICONS[name] as ComponentType<{ size: number }>;
      const react = parse(renderToStaticMarkup(createElement(Icon, { size: 20 })));
      const ours = parse(serializeSvg(tree(name), { size: 20 }));
      for (const tag of ["path", "circle", "rect", "g", "stop", "clipPath", "mask"]) {
        const strip = (rows: Record<string, string>[]) =>
          rows.map(({ style: _style, ...rest }) => rest);
        expect(strip(ours.attrs(tag)), `${name} <${tag}>`).toEqual(strip(react.attrs(tag)));
      }
    }
  });

  it("writes style objects as CSS declarations", () => {
    const svg = serializeSvg(tree("FunctionNode"), { size: 16 });
    expect(svg).toMatch(/style="[a-z-]+:[^"]+"/u);
    expect(svg).not.toMatch(/style="\[object/u);
  });

  it("overrides stroke width, cap and join on the root and on every element that sets its own", () => {
    const svg = serializeSvg(tree("GitMerge"), {
      size: 16,
      stroke: { width: 2, cap: "round", join: "bevel" },
    });
    const root = parse(svg).attrs("svg")[0];
    expect(root?.["stroke-width"]).toBe("2");
    expect(root?.["stroke-linecap"]).toBe("round");
    expect(root?.["stroke-linejoin"]).toBe("bevel");
    const stroked = parse(svg)
      .attrs("path")
      .filter((path) => path.stroke);
    expect(stroked).toHaveLength(1);
    expect(stroked[0]?.["stroke-width"]).toBe("2");
    expect(stroked[0]?.["stroke-linecap"]).toBe("round");
  });

  it("leaves the drawing as shipped when nothing is overridden", () => {
    const plain = serializeSvg(tree("GitMerge"), { size: 16 });
    const nulls = serializeSvg(tree("GitMerge"), {
      size: 16,
      stroke: { width: null, cap: null, join: null },
    });
    expect(nulls).toBe(plain);
    expect(plain).toContain('stroke-width="1.5"');
    expect(plain).toContain('stroke-linecap="square"');
  });

  it("bakes a paint in place of currentColor, for a file that has no surrounding text", () => {
    const svg = serializeSvg(tree("Check"), { size: 16, paint: "#0a0a0a" });
    expect(svg).toContain('fill="#0a0a0a"');
    expect(svg).not.toContain("currentColor");
  });

  it("resolves design-token variables, keeping a fallback when one is not found", () => {
    const svg = serializeSvg(tree("AccessibilityUnread"), {
      size: 16,
      resolveVar: (name) => (name === "--ds-blue-900" ? "rgb(0, 112, 243)" : undefined),
    });
    expect(svg).toContain('fill="rgb(0, 112, 243)"');
    expect(svg).not.toContain("var(--ds-blue-900)");
    const kept = serializeSvg(tree("AccessibilityUnread"), {
      size: 16,
      resolveVar: () => undefined,
    });
    expect(kept).toContain("var(--ds-blue-900)");
  });

  it("prefixes ids and every reference to them", () => {
    const svg = serializeSvg(tree("LogoGithub"), { size: 16, idPrefix: "logo-github" });
    const ids = [...svg.matchAll(/\bid="([^"]+)"/gu)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(id?.startsWith("logo-github-")).toBe(true);
      expect(svg).toContain(`url(#${id})`);
    }
  });

  it("escapes attribute values", () => {
    const node: SvgNode = {
      type: "svg",
      props: { viewBox: "0 0 16 16" },
      children: [{ type: "path", props: { d: 'M0 0"<&' }, children: [] }],
    };
    expect(serializeSvg(node, { size: 16 })).toContain('d="M0 0&quot;&lt;&amp;"');
  });
});

describe("spriteSvg", () => {
  const sprite = spriteSvg([
    { id: "logo-github", tree: tree("LogoGithub") },
    { id: "git-merge", tree: tree("GitMerge"), stroke: { width: 2, cap: null, join: null } },
  ]);

  it("wraps one symbol per icon in a single svg", () => {
    expect(sprite.startsWith('<svg xmlns="http://www.w3.org/2000/svg">')).toBe(true);
    expect(sprite.match(/<symbol /gu)).toHaveLength(2);
    expect(sprite).toContain('<symbol id="logo-github" viewBox="0 0 16 16"');
    expect(sprite).toContain('<symbol id="git-merge" viewBox="0 0 16 16"');
  });

  it("keeps currentColor so a <use> takes its colour from CSS", () => {
    expect(sprite).toContain("currentColor");
  });

  it("gives symbols no size and keeps their ids from colliding", () => {
    const symbols = parse(sprite).attrs("symbol");
    for (const symbol of symbols) {
      expect(symbol).not.toHaveProperty("width");
      expect(symbol).not.toHaveProperty("xmlns");
    }
    const ids = [...sprite.matchAll(/\bid="([^"]+)"/gu)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("applies each icon's own stroke override", () => {
    expect(sprite).toMatch(/<symbol id="git-merge"[^>]*stroke-width="2"/u);
    expect(sprite).not.toMatch(/<symbol id="logo-github"[^>]*stroke-width/u);
  });
});

describe("pngPlan", () => {
  it("offers 1x, 2x and 3x", () => {
    expect(PNG_SCALES).toEqual([1, 2, 3]);
  });

  it("multiplies the size by the scale and names the file after both", () => {
    expect(pngPlan("arrow-up", 24, 1)).toEqual({
      width: 24,
      height: 24,
      filename: "arrow-up-24.png",
    });
    expect(pngPlan("arrow-up", 24, 2)).toEqual({
      width: 48,
      height: 48,
      filename: "arrow-up-24@2x.png",
    });
    expect(pngPlan("check", 64, 3)).toMatchObject({ width: 192, height: 192 });
  });

  it("rasterises from an SVG already at the target pixel size, so nothing is upscaled", () => {
    const plan = pngPlan("check", 32, 3);
    const svg = serializeSvg(tree("Check"), { size: plan.width });
    expect(parse(svg).attrs("svg")[0]).toMatchObject({ width: "96", height: "96" });
  });
});
