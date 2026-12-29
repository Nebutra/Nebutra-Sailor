import { describe, expect, it, vi } from "vitest";
import { CACHED_BARS, HERO_INSTRUMENT, HERO_MARKETS, HERO_QUERY } from "./bars";
import { createHeroDataSource } from "./hero-data-source";

describe("landing chart data source", () => {
  it("serves bounded history and publishes snapshots and releases closed streams", async () => {
    const initial = CACHED_BARS.slice(-4);
    const { source, setBars } = createHeroDataSource(initial);
    const signal = new AbortController().signal;
    const instrument = await source.instruments.resolve(HERO_INSTRUMENT.id, signal);
    const request = { ...HERO_QUERY, instrument, signal, limit: 2 };
    const { bars, olderData } = await source.bars.fetch({
      ...request,
      beforeTimestamp: initial[3]!.timestamp,
    });
    expect(bars).toEqual(initial.slice(1, 3));
    expect(olderData).toBe("available");

    const onFrame = vi.fn();
    const stream = source.streams.bars(
      {
        source: source.id,
        channel: "bars",
        instrumentIds: [instrument.id],
        period: HERO_QUERY.period,
        adjustment: HERO_QUERY.adjustment,
        aggregation: HERO_QUERY.aggregation,
      },
      { onFrame, onOpen: vi.fn(), onClose: vi.fn() },
    );
    stream.open();
    expect(onFrame).toHaveBeenCalledTimes(2);
    const updated = CACHED_BARS.slice(-2);
    setBars(updated);
    expect(onFrame).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: "snapshot",
        instrumentId: instrument.id,
        bars: updated,
      }),
    );
    expect(await source.bars.fetch(request)).toEqual({ bars: updated, olderData: "exhausted" });
    stream.close();
    setBars(initial);
    expect(onFrame).toHaveBeenCalledTimes(3);
  });

  it("isolates bar snapshots and live streams per flagship hero market", async () => {
    const { source, setMarketBars } = createHeroDataSource();
    const signal = new AbortController().signal;
    const moutai = await source.instruments.resolve(HERO_MARKETS[0]!.instrument.id, signal);
    const btc = await source.instruments.resolve(HERO_MARKETS[1]!.instrument.id, signal);
    expect(moutai.marketModelId).toBe("CN");
    expect(btc.marketModelId).toBe("BINANCE_SPOT");

    const moutaiFrames = vi.fn();
    const btcFrames = vi.fn();
    const s1 = source.streams.bars(
      {
        source: source.id,
        channel: "bars",
        instrumentIds: [moutai.id],
        period: "D",
        adjustment: "qfq",
        aggregation: "original",
      },
      { onFrame: moutaiFrames, onOpen: vi.fn(), onClose: vi.fn() },
    );
    const s2 = source.streams.bars(
      {
        source: source.id,
        channel: "bars",
        instrumentIds: [btc.id],
        period: "D",
        adjustment: "none",
        aggregation: "original",
      },
      { onFrame: btcFrames, onOpen: vi.fn(), onClose: vi.fn() },
    );
    s1.open();
    s2.open();
    expect(moutaiFrames).toHaveBeenCalledTimes(2);
    expect(btcFrames).toHaveBeenCalledTimes(2);

    const nextBtc = HERO_MARKETS[1]!.cachedBars.slice(-5);
    setMarketBars("BTCUSDT", nextBtc);

    // Updating BTCUSDT must never notify 600519's stream or contaminate 600519's snapshot.
    expect(moutaiFrames).toHaveBeenCalledTimes(2);
    expect(btcFrames).toHaveBeenCalledTimes(3);
    expect(btcFrames).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: "snapshot",
        instrumentId: btc.id,
        bars: nextBtc,
      }),
    );

    const btcFetched = await source.bars.fetch({
      instrument: btc,
      period: "D",
      adjustment: "none",
      aggregation: "original",
      limit: 120,
      signal,
    });
    expect(btcFetched.bars).toEqual(nextBtc);
    expect(btcFetched.bars.every((bar) => bar.close > 10_000)).toBe(true);

    s1.close();
    s2.close();
  });
});
