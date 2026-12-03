/**
 * Deterministic SVG geometry for the TradingView-style Chart Ideas & Indicator Scripts cards
 * (`home-ideas.vue`, modeled on `cn.tradingview.com` editorial chart cards). Every candle, band,
 * channel, MACD bar, and comparison line is computed directly from real `HERO_MARKETS` daily bars.
 */
import { type Bar, HERO_MARKETS, type HeroMarketId, movingAverage } from "./hero/bars";

export type IdeaPresetId =
  | "bollBreakout"
  | "cryptoNeckline"
  | "nvdaChannel"
  | "macdMomentum"
  | "squeezeRibbon"
  | "relativeStrength";

export interface IdeaCandle {
  readonly x: number;
  readonly bodyY: number;
  readonly bodyH: number;
  readonly wickY1: number;
  readonly wickY2: number;
  readonly up: boolean;
}

export interface IdeaHistogramBar {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly up: boolean;
}

export interface IdeaBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface IdeaLine {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly tone: "accent" | "up" | "amber";
  readonly dashed?: boolean;
}

export interface IdeaAxisTick {
  readonly y: number;
  readonly label: string;
}

export interface IdeaScene {
  readonly id: IdeaPresetId;
  readonly marketId: HeroMarketId;
  readonly symbol: string;
  readonly logo: string;
  readonly candleWidth: number;
  readonly candles: readonly IdeaCandle[];
  readonly bandPolygon?: string;
  readonly primaryCurve?: string;
  readonly secondaryCurve?: string;
  readonly tertiaryCurve?: string;
  readonly highlightBox?: IdeaBox;
  readonly lines: readonly IdeaLine[];
  readonly subDividerY?: number;
  readonly subZeroY?: number;
  readonly histogram: readonly IdeaHistogramBar[];
  readonly subCurveA?: string;
  readonly subCurveB?: string;
  readonly lastY: number;
  readonly lastLabel: string;
  readonly ticks: readonly IdeaAxisTick[];
}

const PLOT_LEFT = 12;
const PLOT_RIGHT = 324;
const PLOT_W = PLOT_RIGHT - PLOT_LEFT;

function ema(values: readonly number[], period: number): number[] {
  const k = 2 / (period + 1);
  const out: number[] = [];
  let prev = values[0] ?? 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i] ?? prev;
    prev = i === 0 ? v : v * k + prev * (1 - k);
    out.push(prev);
  }
  return out;
}

function formatAxis(value: number): string {
  return value >= 1000 ? value.toFixed(0) : value.toFixed(2);
}

function pathFromSeries(
  values: readonly (number | null)[],
  xOf: (index: number) => number,
  yOf: (val: number) => number,
): string {
  const parts: string[] = [];
  values.forEach((val, idx) => {
    if (val === null || Number.isNaN(val)) return;
    parts.push(`${parts.length === 0 ? "M" : "L"}${xOf(idx).toFixed(1)} ${yOf(val).toFixed(1)}`);
  });
  return parts.join(" ");
}

function bollinger(bars: readonly Bar[], count: number, period = 20, mult = 2) {
  const sliceOffset = Math.max(0, bars.length - count);
  const upper: (number | null)[] = [];
  const middle: (number | null)[] = [];
  const lower: (number | null)[] = [];
  for (let i = sliceOffset; i < bars.length; i++) {
    if (i + 1 < period) {
      upper.push(null);
      middle.push(null);
      lower.push(null);
      continue;
    }
    const win = bars.slice(i + 1 - period, i + 1);
    const mean = win.reduce((acc, b) => acc + b.close, 0) / period;
    const variance = win.reduce((acc, b) => acc + (b.close - mean) ** 2, 0) / period;
    const sd = Math.sqrt(variance);
    middle.push(mean);
    upper.push(mean + mult * sd);
    lower.push(mean - mult * sd);
  }
  return { upper, middle, lower };
}

export function buildIdeaScene(id: IdeaPresetId): IdeaScene {
  const marketMap: Record<IdeaPresetId, HeroMarketId> = {
    bollBreakout: "600519",
    cryptoNeckline: "BTCUSDT",
    nvdaChannel: "NVDA",
    macdMomentum: "BTCUSDT",
    squeezeRibbon: "600519",
    relativeStrength: "NVDA",
  };
  const marketId = marketMap[id];
  const market = HERO_MARKETS.find((m) => m.id === marketId)!;
  const fullBars = market.cachedBars;
  const count = 48;
  const slice = fullBars.slice(-count);
  const hasSubPane = id === "macdMomentum";
  const topPad = 24;
  const mainBottom = hasSubPane ? 142 : 198;
  const mainH = mainBottom - topPad;

  const boll = id === "bollBreakout" || id === "squeezeRibbon" ? bollinger(fullBars, count, 20, 2) : null;

  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  slice.forEach((b, idx) => {
    if (b.low < min) min = b.low;
    if (b.high > max) max = b.high;
    const upVal = boll?.upper[idx];
    const loVal = boll?.lower[idx];
    if (upVal !== null && upVal !== undefined && upVal > max) max = upVal;
    if (loVal !== null && loVal !== undefined && loVal < min) min = loVal;
  });
  const pad = (max - min || 1) * 0.08;
  min -= pad;
  max += pad;
  const span = max - min || 1;

  const step = PLOT_W / slice.length;
  const candleWidth = Number(Math.max(2.6, Math.min(5.2, step * 0.62)).toFixed(2));
  const xOf = (idx: number) => PLOT_LEFT + (idx + 0.5) * step;
  const yOf = (price: number) => topPad + (1 - (price - min) / span) * mainH;

  const candles: IdeaCandle[] = slice.map((b, idx) => {
    const cx = xOf(idx);
    const openY = yOf(b.open);
    const closeY = yOf(b.close);
    return {
      x: Number((cx - candleWidth / 2).toFixed(2)),
      bodyY: Number(Math.min(openY, closeY).toFixed(2)),
      bodyH: Number(Math.max(1.4, Math.abs(closeY - openY)).toFixed(2)),
      wickY1: Number(yOf(b.high).toFixed(2)),
      wickY2: Number(yOf(b.low).toFixed(2)),
      up: b.close >= b.open,
    };
  });

  const ticks: IdeaAxisTick[] = [0.18, 0.5, 0.82].map((ratio) => ({
    y: Number((topPad + ratio * mainH).toFixed(1)),
    label: formatAxis(max - ratio * span),
  }));

  const lastClose = slice.at(-1)?.close ?? min;
  const lastY = Number(yOf(lastClose).toFixed(1));

  let bandPolygon: string | undefined;
  let primaryCurve: string | undefined;
  let secondaryCurve: string | undefined;
  let tertiaryCurve: string | undefined;
  let highlightBox: IdeaBox | undefined;
  const lines: IdeaLine[] = [];
  const histogram: IdeaHistogramBar[] = [];
  let subDividerY: number | undefined;
  let subZeroY: number | undefined;
  let subCurveA: string | undefined;
  let subCurveB: string | undefined;

  if (id === "bollBreakout" && boll) {
    primaryCurve = pathFromSeries(boll.upper, xOf, yOf);
    secondaryCurve = pathFromSeries(boll.middle, xOf, yOf);
    tertiaryCurve = pathFromSeries(boll.lower, xOf, yOf);
    const topPts: string[] = [];
    const botPts: string[] = [];
    boll.upper.forEach((u, i) => {
      const l = boll.lower[i];
      if (u === null || l === null || l === undefined) return;
      topPts.push(`${xOf(i).toFixed(1)},${yOf(u).toFixed(1)}`);
      botPts.unshift(`${xOf(i).toFixed(1)},${yOf(l).toFixed(1)}`);
    });
    if (topPts.length > 1) bandPolygon = `${topPts.join(" ")} ${botPts.join(" ")}`;

    const boxSlice = slice.slice(18, 40);
    const boxHigh = Math.max(...boxSlice.map((b) => b.high));
    const boxLow = Math.min(...boxSlice.map((b) => b.low));
    highlightBox = {
      x: Number(xOf(18).toFixed(1)),
      y: Number(yOf(boxHigh).toFixed(1)),
      w: Number((xOf(40) - xOf(18)).toFixed(1)),
      h: Number(Math.max(14, yOf(boxLow) - yOf(boxHigh)).toFixed(1)),
    };
    lines.push({
      x1: Number(xOf(16).toFixed(1)),
      y1: Number(yOf(boxHigh).toFixed(1)),
      x2: PLOT_RIGHT,
      y2: Number(yOf(boxHigh).toFixed(1)),
      tone: "accent",
      dashed: true,
    });
  } else if (id === "cryptoNeckline") {
    const swingA = slice[6]!;
    const swingB = slice[34]!;
    const resistance = Math.max(...slice.slice(12, 44).map((b) => b.high));
    const slope = (swingB.low - swingA.low) / 28;
    const endSupport = swingA.low + slope * 40;
    lines.push(
      {
        x1: Number(xOf(6).toFixed(1)),
        y1: Number(yOf(swingA.low).toFixed(1)),
        x2: Number(xOf(46).toFixed(1)),
        y2: Number(yOf(endSupport).toFixed(1)),
        tone: "up",
      },
      {
        x1: Number(xOf(10).toFixed(1)),
        y1: Number(yOf(resistance).toFixed(1)),
        x2: PLOT_RIGHT,
        y2: Number(yOf(resistance).toFixed(1)),
        tone: "amber",
        dashed: true,
      },
    );
    const retestLow = Math.min(...slice.slice(28, 38).map((b) => b.low));
    const retestHigh = Math.max(...slice.slice(28, 38).map((b) => b.close));
    highlightBox = {
      x: Number(xOf(28).toFixed(1)),
      y: Number(yOf(retestHigh).toFixed(1)),
      w: Number((xOf(39) - xOf(28)).toFixed(1)),
      h: Number(Math.max(12, yOf(retestLow) - yOf(retestHigh)).toFixed(1)),
    };
    primaryCurve = pathFromSeries(movingAverage(fullBars, 20).slice(-count), xOf, yOf);
  } else if (id === "nvdaChannel") {
    const closes = slice.map((b) => b.close);
    const n = closes.length;
    const meanX = (n - 1) / 2;
    const meanY = closes.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let den = 0;
    closes.forEach((c, i) => {
      num += (i - meanX) * (c - meanY);
      den += (i - meanX) ** 2;
    });
    const slope = den ? num / den : 0;
    const intercept = meanY - slope * meanX;
    let maxDev = 0;
    slice.forEach((b, i) => {
      const mid = intercept + slope * i;
      maxDev = Math.max(maxDev, Math.abs(b.high - mid), Math.abs(mid - b.low));
    });
    const dev = maxDev * 0.82;
    const xStart = Number(xOf(3).toFixed(1));
    const xEnd = Number(xOf(n - 1).toFixed(1));
    const midStart = intercept + slope * 3;
    const midEnd = intercept + slope * (n - 1);
    bandPolygon = [
      `${xStart},${yOf(midStart + dev).toFixed(1)}`,
      `${xEnd},${yOf(midEnd + dev).toFixed(1)}`,
      `${xEnd},${yOf(midEnd - dev).toFixed(1)}`,
      `${xStart},${yOf(midStart - dev).toFixed(1)}`,
    ].join(" ");
    lines.push(
      {
        x1: xStart,
        y1: Number(yOf(midStart + dev).toFixed(1)),
        x2: xEnd,
        y2: Number(yOf(midEnd + dev).toFixed(1)),
        tone: "accent",
      },
      {
        x1: xStart,
        y1: Number(yOf(midStart).toFixed(1)),
        x2: xEnd,
        y2: Number(yOf(midEnd).toFixed(1)),
        tone: "amber",
        dashed: true,
      },
      {
        x1: xStart,
        y1: Number(yOf(midStart - dev).toFixed(1)),
        x2: xEnd,
        y2: Number(yOf(midEnd - dev).toFixed(1)),
        tone: "up",
      },
    );
  } else if (id === "macdMomentum") {
    const allCloses = fullBars.map((b) => b.close);
    const ema9 = ema(allCloses, 9).slice(-count);
    const ema21 = ema(allCloses, 21).slice(-count);
    primaryCurve = pathFromSeries(ema9, xOf, yOf);
    secondaryCurve = pathFromSeries(ema21, xOf, yOf);

    const ema12 = ema(allCloses, 12);
    const ema26 = ema(allCloses, 26);
    const difAll = ema12.map((v, idx) => v - (ema26[idx] ?? v));
    const deaAll = ema(difAll, 9);
    const dif = difAll.slice(-count);
    const dea = deaAll.slice(-count);
    const hist = dif.map((v, idx) => (v - (dea[idx] ?? v)) * 2);

    subDividerY = 152;
    const subTop = 158;
    const subBot = 206;
    subZeroY = (subTop + subBot) / 2;
    const maxAbs = Math.max(
      1e-6,
      ...dif.map((v) => Math.abs(v)),
      ...dea.map((v) => Math.abs(v)),
      ...hist.map((v) => Math.abs(v)),
    );
    const subY = (val: number) => subZeroY! - (val / maxAbs) * ((subBot - subTop) / 2 - 2);
    hist.forEach((val, idx) => {
      const yVal = subY(val);
      histogram.push({
        x: Number((xOf(idx) - candleWidth / 2).toFixed(2)),
        y: Number(Math.min(subZeroY!, yVal).toFixed(2)),
        w: candleWidth,
        h: Number(Math.max(1.2, Math.abs(yVal - subZeroY!)).toFixed(2)),
        up: val >= 0,
      });
    });
    subCurveA = pathFromSeries(dif, xOf, subY);
    subCurveB = pathFromSeries(dea, xOf, subY);
  } else if (id === "squeezeRibbon" && boll) {
    primaryCurve = pathFromSeries(movingAverage(fullBars, 10).slice(-count), xOf, yOf);
    secondaryCurve = pathFromSeries(movingAverage(fullBars, 20).slice(-count), xOf, yOf);
    tertiaryCurve = pathFromSeries(movingAverage(fullBars, 40).slice(-count), xOf, yOf);
    const topPts: string[] = [];
    const botPts: string[] = [];
    boll.upper.forEach((u, i) => {
      const l = boll.lower[i];
      if (u === null || l === null || l === undefined) return;
      topPts.push(`${xOf(i).toFixed(1)},${yOf(u).toFixed(1)}`);
      botPts.unshift(`${xOf(i).toFixed(1)},${yOf(l).toFixed(1)}`);
    });
    if (topPts.length > 1) bandPolygon = `${topPts.join(" ")} ${botPts.join(" ")}`;
  } else if (id === "relativeStrength") {
    const peer = HERO_MARKETS.find((m) => m.id === "AAPL")!.cachedBars.slice(-count);
    const baseMain = slice[0]?.close || 1;
    const basePeer = peer[0]?.close || 1;
    const peerMapped = peer.map((b) => (b.close / basePeer) * baseMain);
    primaryCurve = pathFromSeries(movingAverage(fullBars, 14).slice(-count), xOf, yOf);
    secondaryCurve = pathFromSeries(peerMapped, xOf, yOf);
  }

  return {
    id,
    marketId,
    symbol: market.symbol,
    logo: market.logo,
    candleWidth,
    candles,
    bandPolygon,
    primaryCurve,
    secondaryCurve,
    tertiaryCurve,
    highlightBox,
    lines,
    subDividerY,
    subZeroY,
    histogram,
    subCurveA,
    subCurveB,
    lastY,
    lastLabel: formatAxis(lastClose),
    ticks,
  };
}
