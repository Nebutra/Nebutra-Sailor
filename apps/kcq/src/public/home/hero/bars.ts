/**
 * Multi-market hero instruments and real cached daily bars (`hero-markets.json`), shared by the
 * prerendered TradingView-style market strip, 0ms SSR candlestick preview, agent replay, and lazy
 * live KCQ chart engine.
 */
import cached from "./cached-bars.json";
import heroMarketsRaw from "./hero-markets.json";
import logoApple from "./logos/apple.svg";
import logoBtc from "./logos/btc.svg";
import logoMoutai from "./logos/moutai.svg";
import logoNvidia from "./logos/nvidia.svg";

export interface Bar {
  readonly timestamp: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly volume: number;
}

export type HeroMarketId = "600519" | "BTCUSDT" | "AAPL" | "NVDA";

export interface HeroMarket {
  readonly id: HeroMarketId;
  readonly symbol: string;
  readonly exchange: string;
  readonly badge: string;
  readonly route: string;
  readonly sourceId: string;
  readonly adjustment: "none" | "qfq";
  readonly timezone: string;
  readonly logo: string;
  readonly instrument: {
    readonly id: string;
    readonly symbol: string;
    readonly exchange: string;
    readonly providerRef?: Readonly<Record<string, string | number | boolean>>;
  };
  readonly cachedBars: readonly Bar[];
}

const decodeBars = (rows: readonly (readonly number[])[]): readonly Bar[] =>
  rows.map(([timestamp, open, high, low, close, volume]) => ({
    timestamp: timestamp ?? 0,
    open: open ?? 0,
    high: high ?? 0,
    low: low ?? 0,
    close: close ?? 0,
    volume: volume ?? 0,
  }));

const rawMarkets = heroMarketsRaw.markets;

export const HERO_MARKETS: readonly HeroMarket[] = [
  {
    id: "600519",
    symbol: "600519",
    exchange: "SSE",
    badge: "A-SHARE",
    route: rawMarkets["600519"].route,
    sourceId: rawMarkets["600519"].sourceId,
    adjustment: "qfq",
    timezone: rawMarkets["600519"].timezone,
    logo: logoMoutai,
    instrument: rawMarkets["600519"].instrument,
    cachedBars: decodeBars(rawMarkets["600519"].bars),
  },
  {
    id: "BTCUSDT",
    symbol: "BTCUSDT",
    exchange: "BINANCE",
    badge: "CRYPTO",
    route: rawMarkets.BTCUSDT.route,
    sourceId: rawMarkets.BTCUSDT.sourceId,
    adjustment: "none",
    timezone: rawMarkets.BTCUSDT.timezone,
    logo: logoBtc,
    instrument: rawMarkets.BTCUSDT.instrument,
    cachedBars: decodeBars(rawMarkets.BTCUSDT.bars),
  },
  {
    id: "AAPL",
    symbol: "AAPL",
    exchange: "NASDAQ",
    badge: "US STOCK",
    route: rawMarkets.AAPL.route,
    sourceId: rawMarkets.AAPL.sourceId,
    adjustment: "none",
    timezone: rawMarkets.AAPL.timezone,
    logo: logoApple,
    instrument: rawMarkets.AAPL.instrument,
    cachedBars: decodeBars(rawMarkets.AAPL.bars),
  },
  {
    id: "NVDA",
    symbol: "NVDA",
    exchange: "NASDAQ",
    badge: "US STOCK",
    route: rawMarkets.NVDA.route,
    sourceId: rawMarkets.NVDA.sourceId,
    adjustment: "none",
    timezone: rawMarkets.NVDA.timezone,
    logo: logoNvidia,
    instrument: rawMarkets.NVDA.instrument,
    cachedBars: decodeBars(rawMarkets.NVDA.bars),
  },
];

/** GOTDX instrument reference for 600519 (Kweichow Moutai), as V1 instruments/search returns it. */
export const HERO_INSTRUMENT = rawMarkets["600519"].instrument;

export const HERO_QUERY = {
  sourceId: "gotdx",
  period: "D",
  adjustment: "qfq",
  barAggregation: "original",
  limit: 120,
} as const;

/** Same-origin, read-only connector route (infra/kcq/kcq.nginx.conf `/market/tdx`). */
export const HERO_FEED_PATH = "/market/tdx";

export const CACHED_BARS: readonly Bar[] = decodeBars(cached.bars);

/** Trading date (exchange time zone) of a bar, as `YYYY-MM-DD`. */
export function tradingDate(timestamp: number, timeZone: string = cached.timezone): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(timestamp);
}

export interface Quote {
  readonly last: number;
  readonly change: number;
  readonly changePercent: number;
  readonly date: string;
}

export function quoteOf(bars: readonly Bar[], timeZone: string = cached.timezone): Quote | null {
  const last = bars.at(-1);
  const previous = bars.at(-2);
  if (!last) return null;
  const base = previous?.close ?? last.open;
  return {
    last: last.close,
    change: last.close - base,
    changePercent: base ? ((last.close - base) / base) * 100 : 0,
    date: tradingDate(last.timestamp, timeZone),
  };
}

/** Simple moving average of closes; `null` until the window is full. */
export function movingAverage(bars: readonly Bar[], window: number): (number | null)[] {
  let sum = 0;
  return bars.map((bar, index) => {
    sum += bar.close;
    if (index >= window) sum -= bars[index - window]?.close ?? 0;
    return index >= window - 1 ? sum / window : null;
  });
}

/** SVG polyline points (`x,y ...`) for a compact 24-bar market-capsule sparkline. */
export function sparklinePoints(bars: readonly Bar[], width = 56, height = 20): string {
  const slice = bars.slice(-24);
  if (slice.length < 2) return "";
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const bar of slice) {
    if (bar.close < min) min = bar.close;
    if (bar.close > max) max = bar.close;
  }
  const span = max - min || 1;
  return slice
    .map((bar, index) => {
      const x = (index / (slice.length - 1)) * width;
      const y = height - 2 - ((bar.close - min) / span) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export interface MiniAreaGeometry {
  readonly linePath: string;
  readonly areaPath: string;
  readonly low: number;
  readonly high: number;
  readonly positionPct: number;
  readonly returnPct: number;
}

/**
 * TradingView Market Summary mini-area card geometry (`home-02-y900.png`): 60-bar area path,
 * high/low range gauge position, and trailing window return.
 */
export function miniAreaChart(
  bars: readonly Bar[],
  width = 280,
  height = 68,
  window = 60,
): MiniAreaGeometry {
  const slice = bars.slice(-window);
  if (slice.length < 2) {
    return { linePath: "", areaPath: "", low: 0, high: 0, positionPct: 50, returnPct: 0 };
  }
  let closeMin = Number.POSITIVE_INFINITY;
  let closeMax = Number.NEGATIVE_INFINITY;
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const bar of slice) {
    if (bar.close < closeMin) closeMin = bar.close;
    if (bar.close > closeMax) closeMax = bar.close;
    if (bar.low < low) low = bar.low;
    if (bar.high > high) high = bar.high;
  }
  const closeSpan = closeMax - closeMin || 1;
  const rangeSpan = high - low || 1;
  const pts = slice.map((bar, index) => {
    const x = (index / (slice.length - 1)) * width;
    const y = height - 4 - ((bar.close - closeMin) / closeSpan) * (height - 10);
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  const linePath = pts.join(" ");
  const areaPath = `${linePath} L${width.toFixed(1)} ${height} L0 ${height} Z`;
  const first = slice[0]?.close ?? 0;
  const last = slice.at(-1)?.close ?? 0;
  return {
    linePath,
    areaPath,
    low,
    high,
    positionPct: Math.min(100, Math.max(0, ((last - low) / rangeSpan) * 100)),
    returnPct: first ? ((last - first) / first) * 100 : 0,
  };
}

export interface SsrCandle {
  readonly x: number;
  readonly bodyY: number;
  readonly bodyH: number;
  readonly wickY1: number;
  readonly wickY2: number;
  readonly up: boolean;
}

/**
 * Deterministic SSR candlestick + MA20 geometry (`960 × 340` plot box) so the hero renders a sharp,
 * authentic Superchart on the very first HTML frame (`0ms`) before the interactive engine hydrates.
 */
export function buildSsrPreview(bars: readonly Bar[], count = 76) {
  const W = 900;
  const H = 320;
  const PAD_Y = 22;
  const slice = bars.slice(-count);
  if (slice.length === 0) return { candles: [] as SsrCandle[], maPath: "", lastY: H / 2, lastPrice: 0 };
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const b of slice) {
    if (b.low < min) min = b.low;
    if (b.high > max) max = b.high;
  }
  const span = max - min || 1;
  const yOf = (price: number) => PAD_Y + (1 - (price - min) / span) * (H - PAD_Y * 2);
  const step = W / slice.length;
  const bodyW = Math.max(3, Math.min(9, step * 0.64));
  const candles: SsrCandle[] = slice.map((b, i) => {
    const cx = (i + 0.5) * step;
    const openY = yOf(b.open);
    const closeY = yOf(b.close);
    const top = Math.min(openY, closeY);
    const height = Math.max(1.5, Math.abs(closeY - openY));
    return {
      x: Number((cx - bodyW / 2).toFixed(2)),
      bodyY: Number(top.toFixed(2)),
      bodyH: Number(height.toFixed(2)),
      wickY1: Number(yOf(b.high).toFixed(2)),
      wickY2: Number(yOf(b.low).toFixed(2)),
      up: b.close >= b.open,
    };
  });
  const maFull = movingAverage(bars, 20).slice(-slice.length);
  const maParts: string[] = [];
  maFull.forEach((val, i) => {
    if (val === null) return;
    const cx = (i + 0.5) * step;
    maParts.push(`${maParts.length === 0 ? "M" : "L"}${cx.toFixed(1)} ${yOf(val).toFixed(1)}`);
  });
  const last = slice.at(-1);
  return {
    bodyW: Number(bodyW.toFixed(2)),
    candles,
    maPath: maParts.join(" "),
    lastY: Number(yOf(last?.close ?? min).toFixed(1)),
    lastPrice: last?.close ?? 0,
  };
}

/**
 * The series the hero shows: cached bars extended by the live ones. Live bars win on equal
 * timestamps. When the live window does not reach back to the cache (a stale cache), the live bars
 * stand alone, so the merge can never leave a hole between the two sets.
 */
export function mergeBars(base: readonly Bar[], incoming: readonly Bar[]): Bar[] {
  if (incoming.length === 0) return [...base];
  const lastBase = base.at(-1)?.timestamp ?? Number.NEGATIVE_INFINITY;
  const firstIncoming = incoming[0];
  if (firstIncoming && firstIncoming.timestamp > lastBase) return [...incoming];
  const byTime = new Map(base.map((bar) => [bar.timestamp, bar]));
  for (const bar of incoming) byTime.set(bar.timestamp, bar);
  return [...byTime.values()].sort((a, b) => a.timestamp - b.timestamp);
}

/** Whether two series draw the same chart. */
export function sameBars(a: readonly Bar[], b: readonly Bar[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index++) {
    const x = a[index];
    const y = b[index];
    if (
      !x ||
      !y ||
      x.timestamp !== y.timestamp ||
      x.open !== y.open ||
      x.high !== y.high ||
      x.low !== y.low ||
      x.close !== y.close ||
      x.volume !== y.volume
    ) {
      return false;
    }
  }
  return true;
}

/** Longest calendar gap between consecutive bars, in days. */
export function largestGapDays(bars: readonly Bar[]): number {
  let largest = 0;
  for (let index = 1; index < bars.length; index++) {
    const cur = bars[index];
    const prev = bars[index - 1];
    if (cur && prev) {
      largest = Math.max(largest, (cur.timestamp - prev.timestamp) / 86_400_000);
    }
  }
  return largest;
}
