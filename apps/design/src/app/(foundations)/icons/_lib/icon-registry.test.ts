import * as AllIcons from "@nebutra/icons";
import { describe, expect, it } from "vitest";
import { CATALOG, ICON_COUNT, iconRecord, isIcon, STROKE_EDITABLE } from "./icon-registry";

const NAMES = Object.keys(AllIcons).filter((name) => name !== "IconProps");

describe("icon registry", () => {
  it("holds every component the package exports, and nothing else", () => {
    expect(ICON_COUNT).toBe(NAMES.length);
    expect(CATALOG.map((entry) => entry.name).sort()).toEqual([...NAMES].sort());
    expect(isIcon("IconProps")).toBe(false);
    expect(isIcon("NotAnIcon")).toBe(false);
    expect(isIcon("Check")).toBe(true);
  });

  it("keeps the component, its drawing tree and its drawing kind together", () => {
    const merge = iconRecord("GitMerge");
    expect(merge?.Icon).toBe(AllIcons.GitMerge);
    expect(merge?.tree.type).toBe("svg");
    expect(merge?.drawing.kind).toBe("stroke");
    expect(iconRecord("Nope")).toBeUndefined();
  });

  it("files the catalog under the drawing the tree reports", () => {
    for (const entry of CATALOG) {
      expect(entry.drawing, entry.name).toBe(iconRecord(entry.name)?.drawing.kind);
    }
  });

  it("lets the stroke be edited only on stroked icons that are not brand marks", () => {
    expect(STROKE_EDITABLE.has("GitMerge")).toBe(true);
    expect(STROKE_EDITABLE.has("Check")).toBe(false);
    for (const entry of CATALOG) {
      const editable = entry.drawing === "stroke" && entry.category !== "brands";
      expect(STROKE_EDITABLE.has(entry.name), entry.name).toBe(editable);
      expect(iconRecord(entry.name)?.strokeEditable, entry.name).toBe(editable);
    }
    expect(STROKE_EDITABLE.size).toBeGreaterThan(0);
  });
});
