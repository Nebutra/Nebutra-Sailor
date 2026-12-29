/**
 * Shared multi-market feed for `/home`: starts immediately with real cached 120-bar daily series
 * for all four flagship markets (`600519`, `BTCUSDT`, `AAPL`, `NVDA`) and upgrades seamlessly to
 * live bars from `/market/{tdx,binance,python}`.
 */
import { createSharedComposable, tryOnScopeDispose } from "@vueuse/core";
import { computed, reactive, readonly, ref, shallowRef } from "vue";
import {
  type Bar,
  HERO_MARKETS,
  HERO_QUERY,
  type HeroMarketId,
  mergeBars,
  quoteOf,
  sameBars,
} from "../home/hero/bars";

export type FeedStatus = "idle" | "connecting" | "live" | "delayed";

const REFRESH_MS = 60_000;
const TIMEOUT_MS = 15_000;

function useMarketFeedState() {
  const activeId = ref<HeroMarketId>("600519");
  const seriesBySymbol = reactive<Record<HeroMarketId, readonly Bar[]>>({
    "600519": HERO_MARKETS[0]!.cachedBars,
    BTCUSDT: HERO_MARKETS[1]!.cachedBars,
    AAPL: HERO_MARKETS[2]!.cachedBars,
    NVDA: HERO_MARKETS[3]!.cachedBars,
  });
  const statusBySymbol = reactive<Record<HeroMarketId, FeedStatus>>({
    "600519": "idle",
    BTCUSDT: "idle",
    AAPL: "idle",
    NVDA: "idle",
  });
  const requests = ref(0);
  const activeMarket = computed(
    () => HERO_MARKETS.find((item) => item.id === activeId.value) ?? HERO_MARKETS[0]!,
  );
  const bars = shallowRef<readonly Bar[]>(seriesBySymbol["600519"]);
  const status = computed<FeedStatus>(() => statusBySymbol[activeId.value]);
  const quote = computed(() => quoteOf(seriesBySymbol[activeId.value], activeMarket.value.timezone));
  const quotes = computed(() => ({
    "600519": quoteOf(seriesBySymbol["600519"], HERO_MARKETS[0]!.timezone),
    BTCUSDT: quoteOf(seriesBySymbol.BTCUSDT, HERO_MARKETS[1]!.timezone),
    AAPL: quoteOf(seriesBySymbol.AAPL, HERO_MARKETS[2]!.timezone),
    NVDA: quoteOf(seriesBySymbol.NVDA, HERO_MARKETS[3]!.timezone),
  }));

  let timer = 0;
  let started = false;
  const inflight = new Map<HeroMarketId, Promise<boolean>>();

  async function refreshSymbol(id: HeroMarketId): Promise<boolean> {
    const existing = inflight.get(id);
    if (existing) return existing;
    const market = HERO_MARKETS.find((item) => item.id === id);
    if (!market) return false;
    if (statusBySymbol[id] === "idle") statusBySymbol[id] = "connecting";

    const run = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
      requests.value += 1;
      try {
        const { fetchMarketBars } = await import("../home/hero/live-chart");
        const live = await fetchMarketBars(window.location.origin, market, controller.signal);
        const next = mergeBars(market.cachedBars, live).slice(-HERO_QUERY.limit);
        if (!sameBars(seriesBySymbol[id], next)) {
          seriesBySymbol[id] = next;
          if (activeId.value === id) bars.value = next;
        }
        statusBySymbol[id] = "live";
        return true;
      } catch {
        if (statusBySymbol[id] !== "live") statusBySymbol[id] = "delayed";
        return false;
      } finally {
        window.clearTimeout(timeout);
        inflight.delete(id);
      }
    })();

    inflight.set(id, run);
    return run;
  }

  /** 只为尚未请求的品种读一次行情，已有请求由 refreshSymbol 统一管理。 */
  function ensureSeries(id: HeroMarketId) {
    if (statusBySymbol[id] === "idle") void refreshSymbol(id);
  }

  function selectMarket(id: HeroMarketId) {
    if (activeId.value === id) return;
    activeId.value = id;
    bars.value = seriesBySymbol[id];
    // 目录预取失败后，用户主动选择该品种时再请求一次。
    if (started && (statusBySymbol[id] === "idle" || statusBySymbol[id] === "delayed")) {
      void refreshSymbol(id);
    }
  }

  function start(): Promise<boolean> {
    if (!started) {
      started = true;
      timer = window.setInterval(() => {
        if (!document.hidden) void refreshSymbol(activeId.value);
      }, REFRESH_MS);
    }
    return refreshSymbol(activeId.value);
  }

  tryOnScopeDispose(() => window.clearInterval(timer));
  return {
    activeId,
    activeMarket,
    bars,
    status,
    quote,
    quotes,
    statusBySymbol: readonly(statusBySymbol),
    seriesBySymbol,
    requests,
    selectMarket,
    ensureSeries,
    start,
  };
}

export const useMarketFeed = createSharedComposable(useMarketFeedState);
