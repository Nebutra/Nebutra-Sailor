/** 对照真实行情目录检查来源、交易所和工作台入口，防止品种图标与行情源混用。 */
import { describe, expect, it } from "vitest";
import { APP_PATH } from "../../main-route";
import { PUBLIC_MESSAGES } from "../messages";
import { CONNECTORS } from "./use-connectors";

describe("hosted connector examples", () => {
  it("opens a daily chart on the matching provider and exchange", () => {
    expect(CONNECTORS.map(({ source }) => source)).toEqual(["gotdx", "tradingview", "binance"]);
    for (const { source, market, href } of CONNECTORS) {
      const url = new URL(href, "https://example.org");
      expect(url.pathname).toBe(APP_PATH);
      expect(Object.fromEntries(url.searchParams)).toEqual({
        source,
        symbol: market.instrument.symbol,
        exchange: market.instrument.exchange,
        period: "D",
        tab: "new",
      });
      expect(market.instrument.id.split(":")[0]).toBe(source);
      expect(market.cachedBars.length).toBeGreaterThanOrEqual(24);
    }
  });

  it("labels the data sources separately from their example instruments in both locales", () => {
    for (const { home } of Object.values(PUBLIC_MESSAGES)) {
      const { items } = home.developers.connectors;
      expect(items.tradingview.name).toBe("TradingView");
      expect(items.binance.name).toBe("Binance");
      expect(items.gotdx.markets).toContain("GoTDX");
      for (const { source, market } of CONNECTORS) {
        expect(items[source].name).not.toBe(home.chart.markets[market.id]);
      }
    }
  });
});
