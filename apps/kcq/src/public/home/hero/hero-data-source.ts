import {
  type DataSourceInstrument,
  InstrumentType,
  KLineAdjustment,
  type MarketDataSource,
} from "@363045841yyt/klinechart-core/market-data";
import {
  type Bar,
  HERO_INSTRUMENT,
  HERO_MARKETS,
  HERO_QUERY,
  type HeroMarket,
  type HeroMarketId,
} from "./bars";

const DISPLAY_NAMES: Record<HeroMarketId, string> = {
  "600519": "Kweichow Moutai",
  BTCUSDT: "Bitcoin / USDT",
  AAPL: "Apple Inc.",
  NVDA: "NVIDIA Corp.",
};

function toInstrument(market: HeroMarket): DataSourceInstrument {
  const isCrypto = market.id === "BTCUSDT";
  const isChinaStock = market.id === "600519";
  return {
    ...market.instrument,
    name: DISPLAY_NAMES[market.id],
    instrumentType: isCrypto ? InstrumentType.Crypto : InstrumentType.Stock,
    sessionId: isChinaStock ? "CN" : isCrypto ? "BINANCE_SPOT" : "US",
    timezone: market.timezone,
    volumeUnit: isCrypto ? "baseAsset" : "share",
    capabilities: {
      bars: {
        periods: [HERO_QUERY.period],
        adjustments: [KLineAdjustment.Qfq, KLineAdjustment.None],
      },
      liveBars: true,
    },
  };
}

/**
 * Present the hero's multi-market real-data snapshots (`600519`, `BTCUSDT`, `AAPL`, `NVDA`)
 * through an isolated chart data source where each symbol owns its own bar buffer and live stream.
 */
export function createHeroDataSource(
  initialBars?: readonly Bar[],
  initialMarketId: HeroMarketId = "600519",
) {
  const instrumentsById = new Map<string, DataSourceInstrument>();
  const barsByInstrumentId = new Map<string, readonly Bar[]>();
  const instrumentIdByMarket = new Map<HeroMarketId, string>();
  const subscribersByInstrument = new Map<string, Set<() => void>>();

  for (const market of HERO_MARKETS) {
    const inst = toInstrument(market);
    instrumentsById.set(inst.id, inst);
    instrumentIdByMarket.set(market.id, inst.id);
    barsByInstrumentId.set(
      inst.id,
      market.id === initialMarketId && initialBars ? initialBars : market.cachedBars,
    );
  }

  const source: MarketDataSource = {
    id: HERO_QUERY.sourceId,
    name: "Hero Market Feed",
    capabilities: {
      instrumentTypes: [InstrumentType.Stock, InstrumentType.Crypto],
      bars: {
        periods: [HERO_QUERY.period],
        adjustments: [KLineAdjustment.Qfq, KLineAdjustment.None],
      },
      liveBars: true,
    },
    instruments: {
      async search({ keyword, signal }) {
        signal?.throwIfAborted();
        const q = keyword.trim().toUpperCase();
        return [...instrumentsById.values()].filter((inst) =>
          inst.symbol.toUpperCase().includes(q),
        );
      },
      async resolve(id, signal) {
        signal.throwIfAborted();
        const found = instrumentsById.get(id);
        if (!found) throw new Error(`Unknown hero instrument: ${id}`);
        return found;
      },
    },
    stream(request, handlers) {
      let sequence = 0;
      const targetId = request.instrumentIds[0] ?? HERO_INSTRUMENT.id;
      const publish = () => {
        const snapshot = barsByInstrumentId.get(targetId) ?? [];
        handlers.onFrame({
          type: "snapshot",
          seq: ++sequence,
          ts: Date.now(),
          instrumentId: targetId,
          bars: snapshot,
        });
      };
      return {
        open() {
          const snapshot = barsByInstrumentId.get(targetId) ?? [];
          handlers.onOpen();
          handlers.onFrame({
            type: "hello",
            seq: ++sequence,
            ts: Date.now(),
            instruments: request.instrumentIds,
            snapshotSize: snapshot.length,
            period: request.period,
            adjustment: request.adjustment,
            barAggregation: request.barAggregation,
          });
          let bucket = subscribersByInstrument.get(targetId);
          if (!bucket) {
            bucket = new Set();
            subscribersByInstrument.set(targetId, bucket);
          }
          bucket.add(publish);
          publish();
        },
        close() {
          subscribersByInstrument.get(targetId)?.delete(publish);
        },
      };
    },
    bars: {
      async fetch({ instrument, beforeTimestamp, limit, signal }) {
        signal.throwIfAborted();
        const snapshot = barsByInstrumentId.get(instrument.id) ?? [];
        const available =
          beforeTimestamp === undefined
            ? snapshot
            : snapshot.filter((bar) => bar.timestamp < beforeTimestamp);
        return {
          bars: available.slice(-limit),
          olderData: available.length > limit ? "available" : "exhausted",
        };
      },
    },
  };

  function setInstrumentBars(instrumentId: string, bars: readonly Bar[]) {
    barsByInstrumentId.set(instrumentId, bars);
    const bucket = subscribersByInstrument.get(instrumentId);
    if (bucket) {
      for (const publish of bucket) publish();
    }
  }

  function setMarketBars(marketId: HeroMarketId, bars: readonly Bar[]) {
    const instrumentId = instrumentIdByMarket.get(marketId);
    if (instrumentId) setInstrumentBars(instrumentId, bars);
  }

  return {
    source,
    setBars(bars: readonly Bar[]) {
      setInstrumentBars(HERO_INSTRUMENT.id, bars);
    },
    setMarketBars,
  };
}
