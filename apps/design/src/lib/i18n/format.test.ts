import { createElement, isValidElement, type ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { fill, placeholders, rich } from "@/lib/i18n/format";

describe("fill", () => {
  it("puts values into named slots, in whatever order the language wants them", () => {
    expect(fill("{done} of {total} documented", { done: 12, total: 40 })).toBe(
      "12 of 40 documented",
    );
    expect(fill("共 {total} 个，已记录 {done} 个", { done: 12, total: 40 })).toBe(
      "共 40 个，已记录 12 个",
    );
  });

  it("leaves a slot it has no value for visible, so a missing value is seen", () => {
    expect(fill("Hello {name}", {})).toBe("Hello {name}");
  });
});

describe("placeholders", () => {
  it("lists the slots a message has, sorted", () => {
    expect(placeholders("{b} and {a}, then {b}")).toEqual(["a", "b"]);
    expect(placeholders("none")).toEqual([]);
  });
});

describe("rich", () => {
  const children = (node: ReactElement) => (node.props as { children?: unknown[] }).children ?? [];

  it("interleaves text and elements at the slots", () => {
    const code = createElement("code", null, "pnpm add");
    const node = rich("Run {cmd} first.", { cmd: code });
    expect(isValidElement(node)).toBe(true);
    expect(children(node as ReactElement)).toEqual(["Run ", code, " first."]);
  });

  it("keeps Chinese word order", () => {
    const link = createElement("a", null, "Studio");
    const node = rich("或者用 {studio} 生成的预设代码", { studio: link });
    expect(children(node as ReactElement)).toEqual(["或者用 ", link, " 生成的预设代码"]);
  });

  it("drops empty runs between adjacent slots", () => {
    const a = createElement("b", null, "a");
    const b = createElement("i", null, "b");
    expect(children(rich("{a}{b}", { a, b }) as ReactElement)).toEqual([a, b]);
  });
});
