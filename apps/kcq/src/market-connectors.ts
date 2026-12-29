/** Workbench hosts share the canonical market registry, persistence and connection lifecycle. */
import {
  createBinanceMarketDataProvider,
  createGotdxMarketDataProvider,
  createMarketDataHost,
  createPersistedMarketDataHost,
  createTradingviewMarketDataProvider,
} from "@363045841yyt/klinechart";

export function createWorkbenchMarketHost(origin: string) {
  const hostedBinanceUrl = origin + "/market/binance";
  return createPersistedMarketDataHost({
    createContext: (options) => {
      const context = createMarketDataHost();
      const { registry } = context;
      registry.register(
        createGotdxMarketDataProvider(registry, {
          ...options,
          defaultBaseUrl: origin + "/market/tdx",
        }),
      );
      registry.register(
        createTradingviewMarketDataProvider(registry, {
          ...options,
          defaultBaseUrl: origin + "/market/python",
        }),
      );
      const binanceProvider = createBinanceMarketDataProvider(registry, {
        ...options,
        defaultBaseUrl: hostedBinanceUrl,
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
