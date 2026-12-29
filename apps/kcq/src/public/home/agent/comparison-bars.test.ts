import { describe, expect, it } from "vitest";
import hero from "../hero/cached-bars.json";
import comparison from "./comparison-bars.json";

import { series } from "./series";

describe("agent replay comparison series", () => {
  it("covers the hero's trading days with real CSI 300 closes", () => {
    expect(comparison.symbol).toBe("000300");
    expect(comparison.bars.map(([timestamp]) => timestamp)).toEqual(hero.bars.map(([timestamp]) => timestamp));
    const missing = comparison.bars.filter(([, close]) => close === null).length;
    expect(missing).toBeLessThanOrEqual(3);
    for (const [, close] of comparison.bars) if (close !== null) expect(close).toBeGreaterThan(1000);
  });

  it("rebases both series on the same session and excludes unfinished daily bars", () => {
    const first = series.bars[0]!;
    const last = series.bars.at(-1)!;
    expect(series.bars).toHaveLength(60);
    expect(series.reference[0]).toBe(first.close);
    const at = (timestamp: number) => comparison.bars.find(([time]) => time === timestamp)![1]!;
    expect(series.reference.at(-1)).toBeCloseTo(first.close * at(last.timestamp) / at(first.timestamp));
    expect(last.timestamp).toBeLessThanOrEqual(Date.parse(comparison.fetchedAt));
    expect(last.timestamp).toBeLessThanOrEqual(Date.parse(hero.fetchedAt));
  });
});
