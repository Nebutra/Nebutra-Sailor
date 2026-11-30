import type { DataSourceInstrument, MarketDataSource } from "@363045841yyt/klinechart-core/market-data";
import { type Bar, HERO_INSTRUMENT, HERO_QUERY } from "./bars";

/** Present the hero's current real-data snapshot through an isolated chart data source. */
export function createHeroDataSource(initialBars: readonly Bar[]) {
  const instrument: DataSourceInstrument = {
    ...HERO_INSTRUMENT,
    name: "Kweichow Moutai",
    assetClass: "stock",
    sessionId: "CN",
    timezone: "Asia/Shanghai",
    volumeUnit: "share",
    capabilities: {
      bars: { periods: [HERO_QUERY.period], adjustments: [HERO_QUERY.adjustment] },
      liveBars: true,
    },
  };
  let snapshot = initialBars;
  const subscribers = new Set<() => void>();
  const source: MarketDataSource = {
    id: HERO_QUERY.sourceId,
    name: "GoTDX",
    capabilities: { ...instrument.capabilities, assetClasses: [instrument.assetClass] },
    instruments: {
      async search({ keyword, signal }) {
        signal?.throwIfAborted();
        return instrument.symbol.includes(keyword.trim()) ? [instrument] : [];
      },
      async resolve(id, signal) {
        signal.throwIfAborted();
        if (id !== instrument.id) throw new Error(`Unknown hero instrument: ${id}`);
        return instrument;
      },
    },
    bars: {
      async fetch({ beforeTimestamp, limit, signal }) {
        signal.throwIfAborted();
        const available =
          beforeTimestamp === undefined
            ? snapshot
            : snapshot.filter((bar) => bar.timestamp < beforeTimestamp);
        return {
          bars: available.slice(-limit),
          olderData: available.length > limit ? "available" : "exhausted",
        };
      },
      subscribe({ signal }, observer) {
        signal.throwIfAborted();
        const invalidate = () => observer.invalidate();
        subscribers.add(invalidate);
        observer.status("connected");
        return () => {
          subscribers.delete(invalidate);
        };
      },
    },
  };
  return {
    source,
    setBars(bars: readonly Bar[]) {
      snapshot = bars;
      for (const invalidate of subscribers) invalidate();
    },
  };
}
