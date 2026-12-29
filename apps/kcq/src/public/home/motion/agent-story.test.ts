/** 用实际行情验证滚动行程、折线端点和缺口处理。 */
import { describe, expect, it } from "vitest";
import { series } from "../agent/series";
import { lineTip, storyFrame, storyProgress } from "./agent-story";

describe("scroll-driven market comparison", () => {
  it.each([
    [903, 524],
    [720, 463],
    [844, 355],
    [568, 355],
    [393, 386],
  ])("finishes within a %i px viewport for a %i px chart", (viewport, height) => {
    expect(storyProgress(viewport, height, viewport)).toBe(0);
    expect(storyProgress(viewport - height, height, viewport)).toBe(1);
    expect(storyProgress(-height, height, viewport)).toBe(1);
  });

  it("reverses at the same positions without restarting or rounding to steps", () => {
    const positions = [900, 650, 525, 400, 525, 650, 900];
    const progress = positions.map((top) => storyProgress(top, 500, 900));
    expect(progress).toEqual([0, 0.5, 0.75, 1, 0.75, 0.5, 0]);
    expect(storyFrame(0.751).comparison).toBeGreaterThan(storyFrame(0.75).comparison);
  });

  it("marks the close before drawing the comparison and introducing its return", () => {
    expect(storyFrame(0)).toEqual({ lift: 1, guide: 0, stock: 0, comparison: 0, label: 0 });
    expect(storyFrame(0.6)).toMatchObject({ guide: 1, stock: 1, comparison: 0, label: 0 });
    expect(storyFrame(0.82).comparison).toBeCloseTo(0.5);
    expect(storyFrame(1)).toEqual({ lift: 0, guide: 1, stock: 1, comparison: 1, label: 1 });
  });

  it("lands on the complete chart after a fling or a zero-height measurement", () => {
    expect(storyProgress(-5000, 480, 820)).toBe(1);
    expect(storyProgress(320, 0, 820)).toBe(1);
  });

  it("moves the tip along the rebased CSI 300 path, including both ends", () => {
    const { reference } = series;
    expect(lineTip(reference, 0)).toEqual({ index: 0, value: reference[0] });
    expect(lineTip(reference, 1)).toEqual({ index: reference.length - 1, value: reference.at(-1) });
    const middle = lineTip(reference, 0.5);
    expect(middle?.index).toBe(29.5);
    expect(middle?.value).toBeCloseTo((reference[29]! + reference[30]!) / 2);
  });

  it("never joins across a missing close", () => {
    const gap = [...series.reference];
    gap[1] = null;
    expect(lineTip(gap, 0.5 / (gap.length - 1))).toBeUndefined();
    expect(lineTip(gap, 1.5 / (gap.length - 1))).toBeUndefined();
  });
});
