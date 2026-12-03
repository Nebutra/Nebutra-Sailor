import { describe, expect, it } from "vitest";
import { HERO_MARKETS, miniAreaChart } from "./hero/bars";
import { buildIdeaScene, type IdeaPresetId } from "./ideas-scene";

const ALL_PRESETS: readonly IdeaPresetId[] = [
  "bollBreakout",
  "cryptoNeckline",
  "nvdaChannel",
  "macdMomentum",
  "squeezeRibbon",
  "relativeStrength",
];

describe("TradingView-style market pulse & chart idea scenes", () => {
  it("computes bounded 60-day mini-area geometry for every featured market", () => {
    for (const market of HERO_MARKETS) {
      const geo = miniAreaChart(market.cachedBars);
      expect(geo.linePath).toMatch(/^M0\.0 /);
      expect(geo.areaPath).toMatch(/Z$/);
      expect(geo.high).toBeGreaterThanOrEqual(geo.low);
      expect(geo.positionPct).toBeGreaterThanOrEqual(0);
      expect(geo.positionPct).toBeLessThanOrEqual(100);
    }
  });

  it("builds deterministic candlestick & overlay scenes for all 6 editorial presets", () => {
    for (const id of ALL_PRESETS) {
      const scene = buildIdeaScene(id);
      expect(scene.candles.length).toBe(48);
      expect(scene.ticks).toHaveLength(3);
      expect(scene.lastY).toBeGreaterThan(0);
      expect(scene.lastY).toBeLessThan(220);
      for (const c of scene.candles) {
        expect(c.wickY1).toBeLessThanOrEqual(c.wickY2);
        expect(c.bodyH).toBeGreaterThan(0);
      }
    }
    const macd = buildIdeaScene("macdMomentum");
    expect(macd.histogram.length).toBe(48);
    expect(macd.subCurveA).toMatch(/^M/);
    expect(macd.subCurveB).toMatch(/^M/);
  });
});
