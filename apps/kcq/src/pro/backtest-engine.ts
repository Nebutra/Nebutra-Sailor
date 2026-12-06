import type { KLineData } from "@363045841yyt/klinechart-core";

export type StrategyId =
  | "ma_cross"
  | "boll_breakout"
  | "rsi_reversal"
  | "macd_momentum"
  | "donchian_turtle";

export type TradeDirectionMode = "long_only" | "long_short";

export interface StrategyMeta {
  readonly id: StrategyId;
  readonly label: string;
  readonly tagline: string;
  readonly fastLabel: string;
  readonly slowLabel: string;
  readonly defaultFast: number;
  readonly defaultSlow: number;
}

export const STRATEGY_CATALOG: ReadonlyArray<StrategyMeta> = [
  {
    id: "ma_cross",
    label: "双均线金叉死叉",
    tagline: "短期均线上穿长期均线顺势入场，下穿离场，适合趋势波段行情",
    fastLabel: "快线周期",
    slowLabel: "慢线周期",
    defaultFast: 10,
    defaultSlow: 30,
  },
  {
    id: "boll_breakout",
    label: "布林带开口突破",
    tagline: "收盘突破布林带上轨追多，跌破中轨止盈，捕捉主升浪爆发",
    fastLabel: "布林周期",
    slowLabel: "标准差倍数(×10)",
    defaultFast: 20,
    defaultSlow: 20,
  },
  {
    id: "rsi_reversal",
    label: "RSI 超卖低吸",
    tagline: "RSI 跌入超卖区低吸潜伏，反弹至超买区兑现利润，适合箱体震荡",
    fastLabel: "超卖买点",
    slowLabel: "超买卖点",
    defaultFast: 32,
    defaultSlow: 68,
  },
  {
    id: "macd_momentum",
    label: "MACD 动能共振",
    tagline: "DIF 金叉 DEA 且红柱放大做多，死叉离场，兼顾趋势与动量",
    fastLabel: "快 EMA",
    slowLabel: "慢 EMA",
    defaultFast: 12,
    defaultSlow: 26,
  },
  {
    id: "donchian_turtle",
    label: "海龟高低点突破",
    tagline: "突破近 N 根 K 线最高价进场，跌破近 M 根最低价防守退出",
    fastLabel: "突破周期 N",
    slowLabel: "防守周期 M",
    defaultFast: 20,
    defaultSlow: 10,
  },
];

export interface BacktestConfig {
  readonly strategyId: StrategyId;
  readonly direction: TradeDirectionMode;
  readonly fastParam: number;
  readonly slowParam: number;
  readonly initialCapital: number;
  readonly feeRatePct: number;
  readonly stopLossPct: number;
  readonly takeProfitPct: number;
}

export interface BacktestTrade {
  readonly id: number;
  readonly side: "long" | "short";
  readonly entryIndex: number;
  readonly entryTime: number;
  readonly entryPrice: number;
  readonly exitIndex: number;
  readonly exitTime: number;
  readonly exitPrice: number;
  readonly pnlPct: number;
  readonly pnlCash: number;
  readonly equityAfter: number;
  readonly barsHeld: number;
  readonly exitReason: "信号平仓" | "止盈触发" | "止损保护" | "期末结算";
}

export interface EquityPoint {
  readonly timestamp: number;
  readonly equity: number;
  readonly benchmark: number;
  readonly drawdownPct: number;
}

export interface MonteCarloSummary {
  readonly runs: number;
  readonly p5ReturnPct: number;
  readonly p50ReturnPct: number;
  readonly p95ReturnPct: number;
  readonly worstP95DrawdownPct: number;
}

export interface BacktestReport {
  readonly barCount: number;
  readonly fromTimestamp: number;
  readonly toTimestamp: number;
  readonly initialCapital: number;
  readonly finalEquity: number;
  readonly totalReturnPct: number;
  readonly benchmarkReturnPct: number;
  readonly excessReturnPct: number;
  readonly winRatePct: number;
  readonly profitFactor: number;
  readonly maxDrawdownPct: number;
  readonly sharpeRatio: number;
  readonly avgWinPct: number;
  readonly avgLossPct: number;
  readonly trades: ReadonlyArray<BacktestTrade>;
  readonly equityCurve: ReadonlyArray<EquityPoint>;
  readonly monteCarlo: MonteCarloSummary;
}

function sma(values: readonly number[], period: number): number[] {
  const p = Math.max(1, Math.round(period));
  const out = new Array<number>(values.length).fill(0);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i] ?? 0;
    if (i >= p) sum -= values[i - p] ?? 0;
    out[i] = sum / Math.min(i + 1, p);
  }
  return out;
}

function ema(values: readonly number[], period: number): number[] {
  const p = Math.max(1, Math.round(period));
  const k = 2 / (p + 1);
  const out = new Array<number>(values.length).fill(0);
  if (values.length === 0) return out;
  out[0] = values[0] ?? 0;
  for (let i = 1; i < values.length; i++) {
    out[i] = (values[i] ?? 0) * k + (out[i - 1] ?? 0) * (1 - k);
  }
  return out;
}

function rsiSeries(closes: readonly number[], period = 14): number[] {
  const out = new Array<number>(closes.length).fill(50);
  if (closes.length < 3) return out;
  const p = Math.min(Math.max(2, period), closes.length - 1);
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= p; i++) {
    const diff = (closes[i] ?? 0) - (closes[i - 1] ?? 0);
    if (diff > 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= p;
  avgLoss /= p;
  out[p] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = p + 1; i < closes.length; i++) {
    const diff = (closes[i] ?? 0) - (closes[i - 1] ?? 0);
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (p - 1) + gain) / p;
    avgLoss = (avgLoss * (p - 1) + loss) / p;
    out[i] = avgLoss === 0 ? (avgGain > 0 ? 100 : 50) : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

/** Generate target position (-1, 0, +1) at the close of each bar. */
function computeSignals(bars: ReadonlyArray<KLineData>, config: BacktestConfig): Int8Array {
  const n = bars.length;
  const signals = new Int8Array(n);
  if (n < 5) return signals;

  const closes = bars.map((b) => b.close);
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const allowShort = config.direction === "long_short";

  if (config.strategyId === "ma_cross") {
    const fastP = Math.max(2, Math.round(config.fastParam));
    const slowP = Math.max(fastP + 1, Math.round(config.slowParam));
    const fast = sma(closes, fastP);
    const slow = sma(closes, slowP);
    for (let i = slowP; i < n; i++) {
      if ((fast[i] ?? 0) > (slow[i] ?? 0)) signals[i] = 1;
      else if ((fast[i] ?? 0) < (slow[i] ?? 0)) signals[i] = allowShort ? -1 : 0;
      else signals[i] = signals[i - 1] ?? 0;
    }
    return signals;
  }

  if (config.strategyId === "boll_breakout") {
    const period = Math.max(5, Math.round(config.fastParam));
    const mult = Math.max(0.8, config.slowParam / 10);
    const mid = sma(closes, period);
    let pos: -1 | 0 | 1 = 0;
    for (let i = period; i < n; i++) {
      let sq = 0;
      const m = mid[i] ?? 0;
      for (let j = i - period + 1; j <= i; j++) {
        const d = (closes[j] ?? 0) - m;
        sq += d * d;
      }
      const std = Math.sqrt(sq / period);
      const upper = m + mult * std;
      const lower = m - mult * std;
      const c = closes[i] ?? 0;
      if (pos === 0) {
        if (c > upper) pos = 1;
        else if (allowShort && c < lower) pos = -1;
      } else if (pos === 1 && c < m) {
        pos = 0;
      } else if (pos === -1 && c > m) {
        pos = 0;
      }
      signals[i] = pos;
    }
    return signals;
  }

  if (config.strategyId === "rsi_reversal") {
    const buyLevel = Math.min(48, Math.max(10, config.fastParam));
    const sellLevel = Math.max(buyLevel + 8, Math.min(92, config.slowParam));
    const rsi = rsiSeries(closes, 14);
    let pos: -1 | 0 | 1 = 0;
    for (let i = 15; i < n; i++) {
      const r = rsi[i] ?? 50;
      if (pos === 0) {
        if (r <= buyLevel) pos = 1;
        else if (allowShort && r >= sellLevel) pos = -1;
      } else if (pos === 1 && r >= sellLevel) {
        pos = 0;
      } else if (pos === -1 && r <= buyLevel) {
        pos = 0;
      }
      signals[i] = pos;
    }
    return signals;
  }

  if (config.strategyId === "macd_momentum") {
    const fastP = Math.max(3, Math.round(config.fastParam));
    const slowP = Math.max(fastP + 2, Math.round(config.slowParam));
    const fast = ema(closes, fastP);
    const slow = ema(closes, slowP);
    const dif = fast.map((v, idx) => v - (slow[idx] ?? 0));
    const dea = ema(dif, 9);
    for (let i = slowP; i < n; i++) {
      const d = dif[i] ?? 0;
      const s = dea[i] ?? 0;
      if (d > s && d - s > 0) signals[i] = 1;
      else if (d < s) signals[i] = allowShort ? -1 : 0;
      else signals[i] = signals[i - 1] ?? 0;
    }
    return signals;
  }

  // donchian_turtle
  const entryLookback = Math.max(4, Math.round(config.fastParam));
  const exitLookback = Math.max(2, Math.round(config.slowParam));
  const warmup = Math.max(entryLookback, exitLookback);
  let pos: -1 | 0 | 1 = 0;
  for (let i = warmup; i < n; i++) {
    let highest = -Infinity;
    let lowest = Infinity;
    for (let j = i - entryLookback; j < i; j++) {
      if ((highs[j] ?? -Infinity) > highest) highest = highs[j] ?? -Infinity;
      if ((lows[j] ?? Infinity) < lowest) lowest = lows[j] ?? Infinity;
    }
    let exitLow = Infinity;
    let exitHigh = -Infinity;
    for (let j = i - exitLookback; j < i; j++) {
      if ((lows[j] ?? Infinity) < exitLow) exitLow = lows[j] ?? Infinity;
      if ((highs[j] ?? -Infinity) > exitHigh) exitHigh = highs[j] ?? -Infinity;
    }
    const c = closes[i] ?? 0;
    if (pos === 0) {
      if (c > highest) pos = 1;
      else if (allowShort && c < lowest) pos = -1;
    } else if (pos === 1 && c < exitLow) {
      pos = 0;
    } else if (pos === -1 && c > exitHigh) {
      pos = 0;
    }
    signals[i] = pos;
  }
  return signals;
}

/** Deterministic PRNG (Mulberry32) so Monte Carlo stress tests are fast & reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runMonteCarlo(trades: ReadonlyArray<BacktestTrade>, runs = 300): MonteCarloSummary {
  if (trades.length < 2) {
    const single = trades[0]?.pnlPct ?? 0;
    return {
      runs,
      p5ReturnPct: single,
      p50ReturnPct: single,
      p95ReturnPct: single,
      worstP95DrawdownPct: single < 0 ? Math.abs(single) : 0,
    };
  }
  const rand = mulberry32(20261204 + trades.length);
  const returns: number[] = [];
  const maxDds: number[] = [];
  const mults = trades.map((t) => Math.max(0.05, 1 + t.pnlPct / 100));

  for (let r = 0; r < runs; r++) {
    let eq = 1;
    let peak = 1;
    let maxDd = 0;
    // Bootstrap resample with replacement to stress sequence clustering & tail streaks
    for (let k = 0; k < mults.length; k++) {
      const idx = Math.floor(rand() * mults.length);
      eq *= mults[idx] ?? 1;
      if (eq > peak) peak = eq;
      const dd = ((peak - eq) / peak) * 100;
      if (dd > maxDd) maxDd = dd;
    }
    returns.push((eq - 1) * 100);
    maxDds.push(maxDd);
  }

  returns.sort((a, b) => a - b);
  maxDds.sort((a, b) => a - b);
  const pick = (arr: readonly number[], q: number) =>
    arr[Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * q)))] ?? 0;

  return {
    runs,
    p5ReturnPct: Number(pick(returns, 0.05).toFixed(2)),
    p50ReturnPct: Number(pick(returns, 0.5).toFixed(2)),
    p95ReturnPct: Number(pick(returns, 0.95).toFixed(2)),
    worstP95DrawdownPct: Number(pick(maxDds, 0.95).toFixed(2)),
  };
}

export function runStrategyBacktest(
  bars: ReadonlyArray<KLineData>,
  config: BacktestConfig,
): BacktestReport | null {
  if (bars.length < 10) return null;
  const initialCapital = Math.max(1_000, config.initialCapital || 100_000);
  const feeRate = Math.max(0, config.feeRatePct) / 100;
  const slRatio = config.stopLossPct > 0 ? config.stopLossPct / 100 : 0;
  const tpRatio = config.takeProfitPct > 0 ? config.takeProfitPct / 100 : 0;

  const signals = computeSignals(bars, config);
  const trades: BacktestTrade[] = [];
  const equityCurve: EquityPoint[] = [];

  let equity = initialCapital;
  let peakEquity = initialCapital;
  let maxDrawdownPct = 0;

  let activeSide: "long" | "short" | null = null;
  let entryIdx = 0;
  let entryTime = 0;
  let entryPrice = 0;
  let capitalAtEntry = initialCapital;

  const firstClose = bars[0]?.close || 1;

  const closePosition = (
    exitIdx: number,
    exitPrice: number,
    reason: BacktestTrade["exitReason"],
  ) => {
    if (!activeSide || entryPrice <= 0) return;
    const rawMove =
      activeSide === "long"
        ? (exitPrice - entryPrice) / entryPrice
        : (entryPrice - exitPrice) / entryPrice;
    const netReturn = rawMove - feeRate * 2;
    const nextEquity = Math.max(1, capitalAtEntry * (1 + netReturn));
    const pnlCash = nextEquity - capitalAtEntry;
    trades.push({
      id: trades.length + 1,
      side: activeSide,
      entryIndex: entryIdx,
      entryTime,
      entryPrice: Number(entryPrice.toFixed(4)),
      exitIndex: exitIdx,
      exitTime: bars[exitIdx]?.timestamp ?? entryTime,
      exitPrice: Number(exitPrice.toFixed(4)),
      pnlPct: Number((netReturn * 100).toFixed(2)),
      pnlCash: Number(pnlCash.toFixed(2)),
      equityAfter: Number(nextEquity.toFixed(2)),
      barsHeld: Math.max(1, exitIdx - entryIdx),
      exitReason: reason,
    });
    equity = nextEquity;
    activeSide = null;
  };

  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i];
    if (!bar) continue;
    // 1. Check intrabar Stop-Loss / Take-Profit for open position
    if (activeSide === "long") {
      const stopPrice = slRatio > 0 ? entryPrice * (1 - slRatio) : 0;
      const targetPrice = tpRatio > 0 ? entryPrice * (1 + tpRatio) : Infinity;
      if (slRatio > 0 && bar.low <= stopPrice) {
        closePosition(i, Math.min(bar.open, stopPrice), "止损保护");
      } else if (tpRatio > 0 && bar.high >= targetPrice) {
        closePosition(i, Math.max(bar.open, targetPrice), "止盈触发");
      }
    } else if (activeSide === "short") {
      const stopPrice = slRatio > 0 ? entryPrice * (1 + slRatio) : Infinity;
      const targetPrice = tpRatio > 0 ? entryPrice * (1 - tpRatio) : 0;
      if (slRatio > 0 && bar.high >= stopPrice) {
        closePosition(i, Math.max(bar.open, stopPrice), "止损保护");
      } else if (tpRatio > 0 && bar.low <= targetPrice) {
        closePosition(i, Math.min(bar.open, targetPrice), "止盈触发");
      }
    }

    // 2. Process previous bar's close signal at current bar's open (zero lookahead bias!)
    if (i > 0) {
      const desired = signals[i - 1] ?? 0;
      const desiredSide: "long" | "short" | null =
        desired === 1 ? "long" : desired === -1 ? "short" : null;
      if (activeSide && desiredSide !== activeSide) {
        closePosition(i, bar.open, "信号平仓");
      }
      if (!activeSide && desiredSide && i < bars.length - 1) {
        activeSide = desiredSide;
        entryIdx = i;
        entryTime = bar.timestamp;
        entryPrice = bar.open;
        capitalAtEntry = equity;
      }
    }

    // 3. Mark-to-market equity at bar close
    let markEquity = equity;
    if (activeSide && entryPrice > 0) {
      const floatingMove =
        activeSide === "long"
          ? (bar.close - entryPrice) / entryPrice
          : (entryPrice - bar.close) / entryPrice;
      markEquity = Math.max(1, capitalAtEntry * (1 + floatingMove - feeRate));
    }
    if (markEquity > peakEquity) peakEquity = markEquity;
    const ddPct = peakEquity > 0 ? ((peakEquity - markEquity) / peakEquity) * 100 : 0;
    if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;

    equityCurve.push({
      timestamp: bar.timestamp,
      equity: Number(markEquity.toFixed(2)),
      benchmark: Number(((initialCapital * bar.close) / firstClose).toFixed(2)),
      drawdownPct: Number((-ddPct).toFixed(2)),
    });
  }

  // Close any open position at final bar close
  if (activeSide) {
    const lastIdx = bars.length - 1;
    closePosition(lastIdx, bars[lastIdx]?.close ?? entryPrice, "期末结算");
    if (equityCurve.length > 0) {
      const lastPt = equityCurve[equityCurve.length - 1];
      if (lastPt) {
        if (equity > peakEquity) peakEquity = equity;
        const ddPct = peakEquity > 0 ? ((peakEquity - equity) / peakEquity) * 100 : 0;
        if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;
        equityCurve[equityCurve.length - 1] = {
          ...lastPt,
          equity: Number(equity.toFixed(2)),
          drawdownPct: Number((-ddPct).toFixed(2)),
        };
      }
    }
  }

  const wins = trades.filter((t) => t.pnlCash > 0);
  const losses = trades.filter((t) => t.pnlCash <= 0);
  const grossProfit = wins.reduce((acc, t) => acc + t.pnlCash, 0);
  const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.pnlCash, 0));
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 9.99 : 0;
  const winRatePct = trades.length > 0 ? (wins.length / trades.length) * 100 : 0;

  // Compute bar-to-bar Sharpe ratio (annualized √252)
  let sharpeRatio = 0;
  if (equityCurve.length > 5) {
    const barReturns: number[] = [];
    for (let i = 1; i < equityCurve.length; i++) {
      const prev = equityCurve[i - 1]?.equity ?? 0;
      const curr = equityCurve[i]?.equity ?? 0;
      if (prev > 0) barReturns.push((curr - prev) / prev);
    }
    const mean = barReturns.reduce((a, b) => a + b, 0) / barReturns.length;
    const variance =
      barReturns.reduce((acc, r) => acc + (r - mean) * (r - mean), 0) / barReturns.length;
    const std = Math.sqrt(variance);
    if (std > 1e-9) {
      sharpeRatio = (mean / std) * Math.sqrt(252);
    }
  }

  const lastClose = bars[bars.length - 1]?.close ?? firstClose;
  const totalReturnPct = ((equity - initialCapital) / initialCapital) * 100;
  const benchmarkReturnPct = ((lastClose - firstClose) / firstClose) * 100;

  return {
    barCount: bars.length,
    fromTimestamp: bars[0]?.timestamp ?? 0,
    toTimestamp: bars[bars.length - 1]?.timestamp ?? 0,
    initialCapital,
    finalEquity: Number(equity.toFixed(2)),
    totalReturnPct: Number(totalReturnPct.toFixed(2)),
    benchmarkReturnPct: Number(benchmarkReturnPct.toFixed(2)),
    excessReturnPct: Number((totalReturnPct - benchmarkReturnPct).toFixed(2)),
    winRatePct: Number(winRatePct.toFixed(1)),
    profitFactor: Number(profitFactor.toFixed(2)),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    sharpeRatio: Number(sharpeRatio.toFixed(2)),
    avgWinPct:
      wins.length > 0
        ? Number((wins.reduce((a, t) => a + t.pnlPct, 0) / wins.length).toFixed(2))
        : 0,
    avgLossPct:
      losses.length > 0
        ? Number((losses.reduce((a, t) => a + t.pnlPct, 0) / losses.length).toFixed(2))
        : 0,
    trades,
    equityCurve,
    monteCarlo: runMonteCarlo(trades, 300),
  };
}
