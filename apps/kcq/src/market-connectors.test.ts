// @vitest-environment jsdom
/** Hosted endpoints should survive preference migration, reset and stream creation. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWorkbenchMarketHost } from "./market-connectors";

// Exercise the real assembly without loading renderer or Agent browser bundles in jsdom.
vi.mock("@363045841yyt/klinechart", async () => ({
  // @ts-expect-error The narrow upstream module is resolved by this suite’s Vite config.
  ...(await import("@kcq-test/browser-market")),
  ...(await vi.importActual("@363045841yyt/klinechart-core/market-data")),
  ...(await vi.importActual("@363045841yyt/klinechart-core/market-data/sources")),
}));

const origin = "https://kcq.nebutra.com";
beforeEach(() => {
  const entries = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
    removeItem: (key: string) => {
      entries.delete(key);
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("production market connectors", () => {
  it("uses hosted defaults after a source connection reset and opens V1.1 streams", async () => {
    const urls: string[] = [];
    const fetchData = vi.fn(async () => Response.json({ data: { items: [] }, requestId: "test" }));
    vi.stubGlobal("fetch", fetchData);
    vi.stubGlobal(
      "EventSource",
      class {
        onopen = null;
        onerror = null;
        onmessage = null;
        constructor(url: string) {
          urls.push(url);
        }
        close() {}
      },
    );
    const host = createWorkbenchMarketHost(origin);
    try {
      const { registry } = host.context;
      expect(registry.getAll().map(({ source }) => source.id)).toEqual([
        "gotdx",
        "tradingview",
        "binance",
      ]);
      registry.setConfig("gotdx", { baseUrl: undefined });
      const source = registry.getRequired("gotdx");
      await source.catalog?.search({ keyword: "600519", limit: 3 });
      expect(fetchData).toHaveBeenCalledWith(
        origin + "/market/tdx/api/v1/market-data/instruments/search",
        expect.anything(),
      );
      const subscription = source.stream?.(
        {
          source: "gotdx",
          channel: "bars",
          instrumentIds: ["gotdx:SZ:000001"],
          period: "5min",
          adjustment: "none",
          barAggregation: "original",
        },
        { onOpen: vi.fn(), onFrame: vi.fn(), onClose: vi.fn() },
      );
      subscription?.open();
      subscription?.close();
      expect(urls).toEqual([
        origin +
          "/market/tdx/api/v1/market-data/sources/gotdx/stream?instruments=gotdx%3ASZ%3A000001&period=5min&adjustment=none&barAggregation=original",
      ]);
      expect(registry.getRequired("binance").trades).toBeDefined();
      expect(registry.getRequired("binance").source.displayName).toBe("Binance Spot");
    } finally {
      host.dispose();
    }
  });

  it("scopes hosted Binance catalog searches to spot while leaving custom external connectors untouched", async () => {
    const fetchData = vi.fn(async () => Response.json({ data: { items: [] }, requestId: "test" }));
    vi.stubGlobal("fetch", fetchData);
    const host = createWorkbenchMarketHost(origin);
    try {
      const { registry } = host.context;
      const binance = registry.getRequired("binance");
      await binance.catalog?.search({ keyword: "BTCUSDT", limit: 5 });
      expect(fetchData).toHaveBeenCalledWith(
        origin + "/market/binance/api/v1/market-data/instruments/search",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            sourceId: "binance",
            keyword: "BTCUSDT",
            limit: 5,
            market: "spot",
          }),
        }),
      );

      registry.setConfig("binance", { baseUrl: "https://custom-binance.example" });
      await binance.catalog?.search({ keyword: "BTCUSDT", limit: 5 });
      expect(fetchData).toHaveBeenCalledWith(
        "https://custom-binance.example/api/v1/market-data/instruments/search",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            sourceId: "binance",
            keyword: "BTCUSDT",
            limit: 5,
          }),
        }),
      );
    } finally {
      host.dispose();
    }
  });

  it("restores explicit external connector choices without replacing hosted defaults with localhost", () => {
    const stored = JSON.stringify({
      known: ["gotdx", "tradingview"],
      enabled: ["gotdx"],
      baseUrls: { gotdx: "http://127.0.0.1:8080", tradingview: "https://custom.example" },
    });
    localStorage.setItem("klinechart.aggregation-sources", stored);
    const host = createWorkbenchMarketHost(origin);
    try {
      const { registry } = host.context;
      expect(registry.getConfig("gotdx").baseUrl).toBeUndefined();
      expect(registry.getRequired("gotdx").source.defaultBaseUrl).toBe(origin + "/market/tdx");
      expect(registry.getConfig("tradingview").searchEnabled).toBe(false);
      expect(registry.getConfig("tradingview").baseUrl).toBe("https://custom.example");
      expect(localStorage.getItem("klinechart.aggregation-sources")).toBe(stored);
    } finally {
      host.dispose();
    }
  });
});
