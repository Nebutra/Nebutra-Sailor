import { describe, expect, it, vi } from "vitest";
import {
  resolveHostedSymbolLogoBase,
  toCanonicalPeriod,
  toV1WirePeriod,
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
      "https://kcq.nebutra.com/market/python/api/v2/market-data/symbol-logos/china",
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
      "https://kcq.nebutra.com/market/python/api/v2/market-data/symbol-logos",
    );
  });

  it("leaves native V2 payloads intact and adapts only the BYOK gateway", async () => {
    const origin = "https://kcq.nebutra.com";
    const send = vi.fn<typeof fetch>(async () => Response.json({ data: { period: "daily" } }));
    const request = wrapHostedMarketFetch(send, origin);
    const body = JSON.stringify({ period: "D", aggregation: "original" });
    await request(origin + "/market/tdx/api/v2/market-data/bars", { body });
    expect(send.mock.calls[0]?.[1]?.body).toBe(body);
    await request(origin + "/market/byok/connections/a/api/v2/market-data/bars", { body });
    expect(JSON.parse(String(send.mock.calls[1]?.[1]?.body))).toEqual({
      period: "daily",
      barAggregation: "original",
    });
  });
});
