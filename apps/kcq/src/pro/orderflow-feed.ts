import type { KLineData } from "@363045841yyt/klinechart-core";

export interface DepthRow {
  readonly price: number;
  readonly size: number;
  readonly total: number;
  readonly pctOfMax: number;
}

export interface LiveTapeTrade {
  readonly id: string;
  readonly timestamp: number;
  readonly timeText: string;
  readonly price: number;
  readonly size: number;
  readonly notional: number;
  readonly side: "buy" | "sell";
  readonly isWhale: boolean;
}

export interface BarFlowSummary {
  readonly buyVolume: number;
  readonly sellVolume: number;
  readonly netDelta: number;
  readonly buyRatioPct: number;
  readonly cvdPoints: ReadonlyArray<number>;
  readonly volumeClusters: ReadonlyArray<{
    readonly price: number;
    readonly volume: number;
    readonly pctOfMax: number;
    readonly role: "support" | "resistance";
  }>;
}

export function computeBarOrderflow(bars: ReadonlyArray<KLineData>): BarFlowSummary {
  if (bars.length === 0) {
    return {
      buyVolume: 0,
      sellVolume: 0,
      netDelta: 0,
      buyRatioPct: 50,
      cvdPoints: [],
      volumeClusters: [],
    };
  }
  const windowBars = bars.slice(-60);
  let buyVol = 0;
  let sellVol = 0;
  let cvd = 0;
  const cvdPoints: number[] = [];

  let minLow = Infinity;
  let maxHigh = -Infinity;
  for (const b of windowBars) {
    if (b.low < minLow) minLow = b.low;
    if (b.high > maxHigh) maxHigh = b.high;
    const vol = b.volume ?? 0;
    const range = b.high - b.low;
    // Close-Location-Value (CLV) decomposition of bar buying vs selling pressure
    const buyShare =
      range > 1e-9
        ? Math.min(1, Math.max(0, (b.close - b.low) / range))
        : b.close >= b.open
          ? 0.65
          : 0.35;
    const bBuy = vol * buyShare;
    const bSell = vol * (1 - buyShare);
    buyVol += bBuy;
    sellVol += bSell;
    cvd += bBuy - bSell;
    cvdPoints.push(cvd);
  }

  const total = buyVol + sellVol;
  const buyRatioPct = total > 0 ? (buyVol / total) * 100 : 50;

  // Build 8-bucket Visible Volume Profile clusters for instant click-to-draw S/R levels
  const lastClose = windowBars[windowBars.length - 1]!.close;
  const buckets = 8;
  const span = Math.max(1e-6, maxHigh - minLow);
  const step = span / buckets;
  const vols = new Array<number>(buckets).fill(0);
  for (const b of windowBars) {
    const typical = (b.high + b.low + b.close) / 3;
    const idx = Math.min(buckets - 1, Math.max(0, Math.floor((typical - minLow) / step)));
    vols[idx] = (vols[idx] ?? 0) + (b.volume ?? 0);
  }
  const maxCluster = Math.max(1, ...vols);
  const volumeClusters = vols
    .map((v, idx) => {
      const price = minLow + (idx + 0.5) * step;
      return {
        price: Number(price.toFixed(price >= 100 ? 2 : 4)),
        volume: v,
        pctOfMax: Math.round((v / maxCluster) * 100),
        role: (price <= lastClose ? "support" : "resistance") as "support" | "resistance",
      };
    })
    .sort((a, b) => b.price - a.price);

  return {
    buyVolume: buyVol,
    sellVolume: sellVol,
    netDelta: buyVol - sellVol,
    buyRatioPct: Number(buyRatioPct.toFixed(1)),
    cvdPoints,
    volumeClusters,
  };
}

export function parseBinanceDepthSnapshot(
  raw: unknown,
  levels = 8,
): {
  asks: DepthRow[];
  bids: DepthRow[];
  bidRatioPct: number;
  spread: number;
} | null {
  if (!raw || typeof raw !== "object") return null;
  const data = (raw as { data?: { bids?: unknown; asks?: unknown } }).data;
  if (!data || !Array.isArray(data.bids) || !Array.isArray(data.asks)) return null;

  const parseSide = (rows: unknown[], take: number) => {
    const out: Array<{ price: number; size: number; total: number }> = [];
    let running = 0;
    for (const r of rows.slice(0, take)) {
      if (!Array.isArray(r) || r.length < 2) continue;
      const price = Number(r[0]);
      const size = Number(r[1]);
      if (!Number.isFinite(price) || !Number.isFinite(size) || price <= 0) continue;
      running += size;
      out.push({ price, size, total: running });
    }
    return out;
  };

  const rawBids = parseSide(data.bids, levels);
  const rawAsks = parseSide(data.asks, levels);
  if (rawBids.length === 0 && rawAsks.length === 0) return null;

  const maxTotal = Math.max(
    1e-9,
    rawBids[rawBids.length - 1]?.total ?? 0,
    rawAsks[rawAsks.length - 1]?.total ?? 0,
  );
  const bids: DepthRow[] = rawBids.map((r) => ({
    ...r,
    pctOfMax: Math.min(100, Math.round((r.total / maxTotal) * 100)),
  }));
  // Display asks from highest down to best ask right above the mid-price bar
  const asks: DepthRow[] = rawAsks
    .map((r) => ({
      ...r,
      pctOfMax: Math.min(100, Math.round((r.total / maxTotal) * 100)),
    }))
    .reverse();

  const bidSum = rawBids.reduce((a, r) => a + r.size, 0);
  const askSum = rawAsks.reduce((a, r) => a + r.size, 0);
  const totalBook = bidSum + askSum;
  const bidRatioPct = totalBook > 0 ? Number(((bidSum / totalBook) * 100).toFixed(1)) : 50;
  const bestAsk = rawAsks[0]?.price ?? 0;
  const bestBid = rawBids[0]?.price ?? 0;
  const spread = bestAsk > 0 && bestBid > 0 ? Math.max(0, bestAsk - bestBid) : 0;

  return { asks, bids, bidRatioPct, spread };
}

export function formatTimeClock(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function formatCompactNumber(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(2)} 亿`;
  if (abs >= 1e4) return `${sign}${(abs / 1e4).toFixed(2)} 万`;
  if (abs >= 100) return `${sign}${abs.toFixed(0)}`;
  return `${sign}${abs.toFixed(3)}`;
}
