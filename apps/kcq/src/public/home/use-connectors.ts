/** 行情源与真实示例品种配对，直接复用首页的行情和工作台的深链接参数。 */
import { useIntersectionObserver } from "@vueuse/core";
import { computed, shallowRef } from "vue";
import { APP_PATH } from "../../main-route";
import { useMarketFeed } from "../state/use-market-feed";
import { HERO_MARKETS, HERO_QUERY, type HeroMarketId, miniAreaChart } from "./hero/bars";

/** 用行情目录里的交易所代码，避免把展示用的 SSE 传给要求 SH 的接口。 */
function example(source: "gotdx" | "tradingview" | "binance", id: HeroMarketId) {
  const market = HERO_MARKETS.find((item) => item.id === id && item.sourceId === source);
  if (!market) throw new Error(`Missing connector example: ${source}/${id}`);
  const { symbol, exchange } = market.instrument;
  const params = new URLSearchParams({ symbol, source, exchange, period: HERO_QUERY.period, tab: "new" });
  return { source, market, href: `${APP_PATH}?${params}` };
}

export const CONNECTORS = [
  example("gotdx", "600519"),
  example("tradingview", "NVDA"),
  example("binance", "BTCUSDT"),
];

/** 只观察可见的走势，手机隐藏图形时无需请求，横屏显示时再补齐。 */
export function useConnectors() {
  // v-for 首次挂载时替换空引用，避免向 shallowRef 内的空数组追加时观察器收不到通知。
  const trends = shallowRef<SVGSVGElement[] | null>(null);
  const feed = useMarketFeed();
  const { stop } = useIntersectionObserver(
    trends,
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      stop();
      for (const { market } of CONNECTORS) feed.ensureSeries(market.id);
    },
    { rootMargin: "160px" },
  );
  const rows = computed(() =>
    CONNECTORS.map(({ source, market, href }) => ({
      source,
      href,
      id: market.id,
      cached: feed.statusBySymbol[market.id] !== "live",
      date: feed.quotes.value[market.id]?.date,
      chart: miniAreaChart(feed.seriesBySymbol[market.id], 164, 46, 24),
    })),
  );
  return { trends, rows };
}
