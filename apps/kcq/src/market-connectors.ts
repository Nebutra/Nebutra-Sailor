/** Workbench hosts share the canonical market registry, persistence and connection lifecycle. */
import {
  createBinanceMarketDataProvider,
  createGotdxMarketDataProvider,
  createMarketDataHost,
  createPersistedMarketDataHost,
  createTradingviewMarketDataProvider,
} from "@363045841yyt/klinechart";
import { wrapHostedEventStream, wrapHostedMarketFetch } from "./v1-wire-bridge";

export function createWorkbenchMarketHost(origin: string) {
  const hostedBinanceUrl = origin + "/market/binance";
  const hostedBinanceSearchUrl = hostedBinanceUrl + "/api/v1/market-data/instruments/search";
  return createPersistedMarketDataHost({
    createContext: (options) => {
      const context = createMarketDataHost();
      const { registry } = context;
      const bridgedOptions = {
        ...options,
        fetchImpl: wrapHostedMarketFetch(options.fetchImpl, origin),
        openEventStream: wrapHostedEventStream(options.openEventStream, origin),
      };
      const binanceFetch: typeof fetch = (input, init) => {
        const url =
          typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url === hostedBinanceSearchUrl && typeof init?.body === "string") {
          try {
            const parsed = JSON.parse(init.body) as Record<string, unknown>;
            if (parsed && typeof parsed === "object" && !("market" in parsed)) {
              return bridgedOptions.fetchImpl(input, {
                ...init,
                body: JSON.stringify({ ...parsed, market: "spot" }),
              });
            }
          } catch {
            // Preserve unmodified payload when body is not valid JSON.
          }
        }
        return bridgedOptions.fetchImpl(input, init);
      };
      registry.register(
        createGotdxMarketDataProvider(registry, {
          ...bridgedOptions,
          defaultBaseUrl: origin + "/market/tdx",
        }),
      );
      registry.register(
        createTradingviewMarketDataProvider(registry, {
          ...bridgedOptions,
          defaultBaseUrl: origin + "/market/python",
        }),
      );
      const binanceProvider = createBinanceMarketDataProvider(registry, {
        ...bridgedOptions,
        defaultBaseUrl: hostedBinanceUrl,
        fetchImpl: binanceFetch,
      });
      registry.register({
        ...binanceProvider,
        source: {
          ...binanceProvider.source,
          displayName: "Binance Spot",
          description: "Binance 现货 K 线、盘口深度与逐笔成交",
        },
      });
      return context;
    },
    resolveLegacyBaseUrl: (_source, value) => {
      const url = new URL(value);
      if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return undefined;
      return value;
    },
  });
}
