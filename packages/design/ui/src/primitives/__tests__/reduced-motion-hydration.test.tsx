import type * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

// The server cannot read prefers-reduced-motion, so it always renders the
// full-motion first frame; the browser reads it on its very first render.
// Whatever a component puts in the markup must therefore not depend on it:
// React keeps the server's inline transform on hydration, and when the reduced
// `animate` target leaves that property out, nothing ever moves it back.
// Reduce the transition instead, never the targets.
const reduced = vi.hoisted(() => ({ value: false }));

vi.mock("../../shared/animation/motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../shared/animation/motion")>();
  return { ...actual, useReducedMotion: () => reduced.value };
});

const { AnimateIn } = await import("../animate-in");
const { NoisePatternCard } = await import("../noise-pattern-card");
const { AnimatedSpan } = await import("../terminal");
const { TreeNode, TreeNodeContent, TreeProvider } = await import("../tree");

function firstFrame(reduce: boolean, element: React.ReactElement) {
  reduced.value = reduce;
  return renderToString(element);
}

const cases: [string, React.ReactElement][] = [
  [
    "AnimateIn",
    <AnimateIn key="a" preset="fadeUp">
      <p>content</p>
    </AnimateIn>,
  ],
  [
    "AnimateIn inView",
    <AnimateIn inView key="b" preset="emerge">
      <p>content</p>
    </AnimateIn>,
  ],
  ["NoisePatternCard", <NoisePatternCard key="c">card</NoisePatternCard>],
  ["AnimatedSpan", <AnimatedSpan key="d">$ pnpm add @nebutra/ui</AnimatedSpan>],
  [
    "Tree with an expanded group",
    <TreeProvider defaultExpandedIds={["root"]} key="e">
      <TreeNode nodeId="root">
        root
        <TreeNodeContent hasChildren>
          <TreeNode nodeId="leaf">leaf</TreeNode>
        </TreeNodeContent>
      </TreeNode>
    </TreeProvider>,
  ],
];

describe("first frame under prefers-reduced-motion", () => {
  afterEach(() => {
    reduced.value = false;
  });

  it.each(cases)("%s renders the same markup either way", (_name, element) => {
    expect(firstFrame(true, element)).toBe(firstFrame(false, element));
  });
});
