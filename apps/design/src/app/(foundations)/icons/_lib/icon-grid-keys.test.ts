import { describe, expect, it } from "vitest";
import { moveFocus, rangeBetween, toggleIn } from "./icon-grid-keys";

// A 10-item grid, 4 columns:
//   0 1 2 3
//   4 5 6 7
//   8 9
const grid = { count: 10, columns: 4, rtl: false };
const key = (k: string, mods: { ctrl?: boolean } = {}) => ({ key: k, ctrl: mods.ctrl ?? false });

describe("moveFocus", () => {
  it("steps along a row with the horizontal arrows and stops at the ends", () => {
    expect(moveFocus(5, key("ArrowRight"), grid)).toBe(6);
    expect(moveFocus(5, key("ArrowLeft"), grid)).toBe(4);
    expect(moveFocus(0, key("ArrowLeft"), grid)).toBe(0);
    expect(moveFocus(9, key("ArrowRight"), grid)).toBe(9);
  });

  it("mirrors the horizontal arrows in a right-to-left grid", () => {
    const rtl = { ...grid, rtl: true };
    expect(moveFocus(5, key("ArrowRight"), rtl)).toBe(4);
    expect(moveFocus(5, key("ArrowLeft"), rtl)).toBe(6);
  });

  it("moves a whole row with the vertical arrows, landing on the last item of a short row", () => {
    expect(moveFocus(1, key("ArrowDown"), grid)).toBe(5);
    expect(moveFocus(6, key("ArrowDown"), grid)).toBe(9);
    expect(moveFocus(9, key("ArrowDown"), grid)).toBe(9);
    expect(moveFocus(5, key("ArrowUp"), grid)).toBe(1);
    expect(moveFocus(2, key("ArrowUp"), grid)).toBe(2);
  });

  it("jumps to the start and end of the row, or of the grid with Ctrl", () => {
    expect(moveFocus(6, key("Home"), grid)).toBe(4);
    expect(moveFocus(5, key("End"), grid)).toBe(7);
    expect(moveFocus(8, key("End"), grid)).toBe(9);
    expect(moveFocus(6, key("Home", { ctrl: true }), grid)).toBe(0);
    expect(moveFocus(2, key("End", { ctrl: true }), grid)).toBe(9);
  });

  it("pages by three rows", () => {
    const tall = { count: 40, columns: 4, rtl: false };
    expect(moveFocus(1, key("PageDown"), tall)).toBe(13);
    expect(moveFocus(13, key("PageUp"), tall)).toBe(1);
    expect(moveFocus(38, key("PageDown"), tall)).toBe(39);
  });

  it("returns null for keys it does not handle and for an empty grid", () => {
    expect(moveFocus(1, key("a"), grid)).toBeNull();
    expect(moveFocus(0, key("ArrowRight"), { ...grid, count: 0 })).toBeNull();
  });

  it("treats a lost focus index as the first item", () => {
    expect(moveFocus(-1, key("ArrowRight"), grid)).toBe(0);
    expect(moveFocus(42, key("ArrowLeft"), grid)).toBe(8);
  });
});

describe("rangeBetween", () => {
  const names = ["A", "B", "C", "D", "E"];

  it("takes every name between two, in either order, inclusive", () => {
    expect(rangeBetween(names, "B", "D")).toEqual(["B", "C", "D"]);
    expect(rangeBetween(names, "D", "B")).toEqual(["B", "C", "D"]);
    expect(rangeBetween(names, "C", "C")).toEqual(["C"]);
  });

  it("falls back to the target alone when the anchor is not in the list", () => {
    expect(rangeBetween(names, "Z", "C")).toEqual(["C"]);
    expect(rangeBetween(names, null, "C")).toEqual(["C"]);
  });
});

describe("toggleIn", () => {
  it("adds a missing name and removes a present one without touching the input", () => {
    const start = new Set(["A"]);
    expect([...toggleIn(start, "B")]).toEqual(["A", "B"]);
    expect([...toggleIn(start, "A")]).toEqual([]);
    expect([...start]).toEqual(["A"]);
  });
});
