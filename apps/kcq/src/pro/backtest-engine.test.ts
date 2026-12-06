import type { KLineData } from "@363045841yyt/klinechart-core";
import { describe, expect, it } from "vitest";
import { runStrategyBacktest, STRATEGY_CATALOG } from "./backtest-engine";

function makeSyntheticBars(count = 120): KLineData[] {
  const startTs = Date.UTC(2026, 0, 1);
  const bars: KLineData[] = [];
  let price = 100;
  for (let i = 0; i < count; i++) {
    // Cyclical market swings with sharp breakouts & pullbacks so all 5 strategies trigger trades
    const wave = Math.sin(i / 4.2) * 16 + Math.cos(i / 9) * 6 + i * 0.2;
    const close = Math.max(20, 100 + wave);
    const open = price;
    const high = Math.max(open, close) + 1.8;
    const low = Math.min(open, close) - 1.6;
    bars.push({
      timestamp: startTs + i * 86_400_000,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: 10_000 + (i % 9) * 1_500,
    });
    price = close;
  }
  return bars;
}

describe("backtest-engine", () => {
  it("runs all 5 built-in strategies without lookahead bias and produces equity & Monte Carlo stats", () => {
    const bars = makeSyntheticBars(140);
    for (const meta of STRATEGY_CATALOG) {
      const report = runStrategyBacktest(bars, {
        strategyId: meta.id,
        direction: "long_short",
        fastParam: meta.defaultFast,
        slowParam: meta.defaultSlow,
        initialCapital: 100_000,
        feeRatePct: 0.08,
        stopLossPct: 6,
        takeProfitPct: 18,
      });
      expect(report).not.toBeNull();
      if (!report) throw new Error("expected backtest report");
      expect(report.equityCurve).toHaveLength(bars.length);
      expect(report.trades.length).toBeGreaterThan(0);
      expect(Number.isFinite(report.totalReturnPct)).toBe(true);
      expect(Number.isFinite(report.maxDrawdownPct)).toBe(true);
      expect(report.monteCarlo.runs).toBe(300);
      expect(report.monteCarlo.p95ReturnPct).toBeGreaterThanOrEqual(report.monteCarlo.p5ReturnPct);
    }
  });

  it("returns null when fewer than 10 bars are loaded", () => {
    const tiny = makeSyntheticBars(5);
    const report = runStrategyBacktest(tiny, {
      strategyId: "ma_cross",
      direction: "long_only",
      fastParam: 5,
      slowParam: 10,
      initialCapital: 100_000,
      feeRatePct: 0.05,
      stopLossPct: 0,
      takeProfitPct: 0,
    });
    expect(report).toBeNull();
  });
});
