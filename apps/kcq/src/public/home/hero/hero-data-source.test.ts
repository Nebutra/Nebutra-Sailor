import { describe, expect, it, vi } from "vitest";
import { CACHED_BARS, HERO_INSTRUMENT, HERO_QUERY } from "./bars";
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
    const stream = source.stream!({
      source: source.id,
      channel: "bars",
      instrumentIds: [instrument.id],
      period: HERO_QUERY.period,
      adjustment: HERO_QUERY.adjustment,
      barAggregation: HERO_QUERY.barAggregation,
    }, { onFrame, onOpen: vi.fn(), onClose: vi.fn() });
    stream.open();
    expect(onFrame).toHaveBeenCalledTimes(2);
    const updated = CACHED_BARS.slice(-2);
    setBars(updated);
    expect(onFrame).toHaveBeenLastCalledWith(expect.objectContaining({
      type: "snapshot",
      instrumentId: instrument.id,
      bars: updated,
    }));
    expect(await source.bars.fetch(request)).toEqual({ bars: updated, olderData: "exhausted" });
    stream.close();
    setBars(initial);
    expect(onFrame).toHaveBeenCalledTimes(3);
  });
});
