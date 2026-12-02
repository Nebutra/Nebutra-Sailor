import { describe, expect, it, vi } from "vitest";
import {
  resolveHostedSymbolLogoBase,
  toCanonicalPeriod,
  toV1WirePeriod,
  wrapHostedEventStream,
  wrapHostedMarketFetch,
} from "./v1-wire-bridge";

describe("v1-wire-bridge", () => {
  it("maps unified Pine/TradingView timeframes to V1 wire periods and back", () => {
    expect(toV1WirePeriod("D")).toBe("daily");
    expect(toV1WirePeriod("5")).toBe("5min");
    expect(toV1WirePeriod("240")).toBe("4h");
    expect(toV1WirePeriod("12M")).toBe("yearly");
    expect(toCanonicalPeriod("daily")).toBe("D");
    expect(toCanonicalPeriod("5min")).toBe("5");
    expect(toCanonicalPeriod("4h")).toBe("240");
    expect(toCanonicalPeriod("yearly")).toBe("12M");
  });

  it("bridges hosted /market/python symbol-logos to CORS-simple TradingView scanner POSTs", async () => {
    const fetchSpy = vi.fn(async () =>
      Response.json({ data: [{ s: "SSE:600519", d: ["moutai"] }] }),
    );
    const wrapped = wrapHostedMarketFetch(fetchSpy, "https://kcq.nebutra.com");
    const body = JSON.stringify({ symbols: { tickers: ["SSE:600519"] }, columns: ["logoid"] });
    const res = await wrapped(
      "https://kcq.nebutra.com/market/python/api/v1/market-data/symbol-logos/china",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      },
    );
    expect(res.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith("https://scanner.tradingview.com/china/scan", {
      method: "POST",
      credentials: "omit",
      body,
      signal: undefined,
    });
  });

  it("resolves symbol-logo base URL from configured or default TradingView connector", () => {
    const context = {
      registry: {
        get: (id: string) =>
          id === "tradingview"
            ? { source: { defaultBaseUrl: "https://kcq.nebutra.com/market/python/" } }
            : undefined,
        getConfig: () => ({ baseUrl: undefined as string | undefined }),
      },
    };
    expect(resolveHostedSymbolLogoBase(context)).toBe(
      "https://kcq.nebutra.com/market/python/api/v1/market-data/symbol-logos",
    );
  });

  it("rewrites stream period query to V1 wire period and normalizes hello frames", () => {
    let openedUrl = "";
    let capturedHandlers: Parameters<Parameters<typeof wrapHostedEventStream>[0]>[1] | null = null;
    const wrappedStream = wrapHostedEventStream((url, handlers) => {
      openedUrl = url;
      capturedHandlers = handlers;
      return { close: vi.fn() };
    }, "https://kcq.nebutra.com");

    const received: string[] = [];
    wrappedStream(
      "https://kcq.nebutra.com/market/tdx/api/v1/market-data/sources/gotdx/stream?instruments=gotdx%3ASH%3A600519&period=D",
      {
        onOpen: vi.fn(),
        onError: vi.fn(),
        onData: (raw) => received.push(raw),
      },
    );
    expect(openedUrl).toContain("period=daily");
    if (!capturedHandlers) throw new Error("Expected stream handlers");
    const handlers: Parameters<Parameters<typeof wrapHostedEventStream>[0]>[1] = capturedHandlers;
    handlers.onData(
      JSON.stringify({
        type: "hello",
        seq: 1,
        ts: 1700000000000,
        instruments: ["gotdx:SH:600519"],
        snapshotSize: 0,
        period: "daily",
        adjustment: "none",
        barAggregation: "original",
      }),
    );
    expect(JSON.parse(received[0] ?? "{}")).toMatchObject({ type: "hello", period: "D" });
  });
});
