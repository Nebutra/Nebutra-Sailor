/** Workbench hosts share the canonical market registry, persistence and connection lifecycle. */
import {
  createBinanceMarketDataProvider,
  createGotdxMarketDataProvider,
  createMarketDataHost,
  createPersistedMarketDataHost,
  createTradingviewMarketDataProvider,
} from "@363045841yyt/klinechart";

export function createWorkbenchMarketHost(origin: string) {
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
      registry.register(
        createBinanceMarketDataProvider(registry, {
          ...options,
          defaultBaseUrl: origin + "/market/binance",
        }),
      );
      return context;
    },
    resolveLegacyBaseUrl: (_source, value) => {
      const url = new URL(value);
      if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return undefined;
      return value;
    },
  });
}
