import { describe, expect, it, vi } from "vitest";
import { CACHED_BARS, HERO_INSTRUMENT, HERO_QUERY } from "./bars";
import { createHeroDataSource } from "./hero-data-source";

describe("landing chart data source", () => {
  it("serves bounded history and invalidates existing subscriptions when the snapshot changes", async () => {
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

    const invalidate = vi.fn();
    const unsubscribe = source.bars.subscribe!(request, {
      invalidate,
      update: vi.fn(),
      status: vi.fn(),
      error: vi.fn(),
    });
    const updated = CACHED_BARS.slice(-2);
    setBars(updated);
    expect(invalidate).toHaveBeenCalledOnce();
    expect(await source.bars.fetch(request)).toEqual({ bars: updated, olderData: "exhausted" });
    unsubscribe();
    setBars(initial);
    expect(invalidate).toHaveBeenCalledOnce();
  });
});
