import type { ChartController } from "@363045841yyt/klinechart-core";
import type { KLinePeriod, MarketDataProvider } from "@363045841yyt/klinechart-core/market-data";
import type { KcqActivationPayload } from "@nebutra/analytics/events";
import { shallowRef } from "vue";
import { drawHorizontalPriceLine, jumpChartToDate } from "./pro/chart-bridge";

export interface SuperchartOpenOptions {
  readonly symbol: string;
  readonly source?: string;
  readonly exchange?: string;
  readonly period?: string;
  readonly indicators?: readonly string[];
  readonly hlines?: readonly number[];
  readonly gotoDate?: string;
  readonly eventLabel?: string;
  readonly forceReplace?: boolean;
}

export const MARKET_SHORTCUTS = [
  {
    id: "cn",
    label: "A 股 · 贵州茅台",
    source: "gotdx",
    symbol: "600519",
    exchange: "SH",
    market: "CN",
    period: "D",
  },
  {
    id: "crypto",
    label: "加密 · BTC / USDT",
    source: "binance",
    symbol: "BTCUSDT",
    exchange: "BINANCE",
    market: "crypto",
    period: "D",
  },
  {
    id: "us",
    label: "美股 · Apple",
    source: "tradingview",
    symbol: "AAPL",
    exchange: "NASDAQ",
    market: "US",
    period: "D",
  },
] as const;
export type MarketShortcutId = (typeof MARKET_SHORTCUTS)[number]["id"];

const DEEP_LINK_TARGETS: ReadonlyArray<{
  symbol: string;
  source: string;
  exchange: string;
  period: "D";
}> = [
  { symbol: "600519", source: "gotdx", exchange: "SH", period: "D" },
  { symbol: "BTCUSDT", source: "binance", exchange: "BINANCE", period: "D" },
  { symbol: "AAPL", source: "tradingview", exchange: "NASDAQ", period: "D" },
  { symbol: "NVDA", source: "tradingview", exchange: "NASDAQ", period: "D" },
];

export function createQuickStart({
  getController,
  getProvider,
  track,
}: {
  getController: () => ChartController | null;
  getProvider: (id: string) => Pick<MarketDataProvider, "catalog"> | undefined;
  track: (event: KcqActivationPayload) => unknown;
}) {
  const loading = shallowRef(false);
  const error = shallowRef("");
  let pending: AbortController | undefined;
  let generation = 0;
  function cancel() {
    generation++;
    pending?.abort();
    pending = undefined;
    loading.value = false;
    error.value = "";
  }
  async function select(id: MarketShortcutId) {
    const chart = getController();
    if (!chart || chart.data.peek().length || chart.dataLoading.peek()) return;
    const initialSymbols = chart.symbols.peek();
    if (initialSymbols.some((spec) => spec.instrument.symbol.trim())) return;
    cancel();
    const preset = MARKET_SHORTCUTS.find((item) => item.id === id);
    if (!preset) return;
    const request = new AbortController();
    pending = request;
    const current = generation;
    loading.value = true;
    error.value = "";
    void track({ action: "preset_selected", preset: id });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      request.abort();
    }, 12_000);
    const isCurrent = () =>
      current === generation &&
      chart === getController() &&
      chart.symbols.peek() === initialSymbols &&
      chart.data.peek().length === 0;
    try {
      const provider = getProvider(preset.source);
      if (!provider?.catalog) throw new Error("Unavailable catalog");
      // Race the signal as custom providers may not implement cancellation themselves.
      const cancelled = new Promise<never>((_, reject) =>
        request.signal.addEventListener("abort", () => reject(new Error("Aborted")), {
          once: true,
        }),
      );
      const items = await Promise.race([
        provider.catalog.search({ keyword: preset.symbol, limit: 10, signal: request.signal }),
        cancelled,
      ]);
      if (!isCurrent() || request.signal.aborted) return;
      const instrument = items.find(
        (item) =>
          item.source === preset.source &&
          item.symbol === preset.symbol &&
          item.exchange === preset.exchange &&
          item.capabilities.bars?.periods.includes(preset.period) &&
          item.capabilities.bars.adjustments.includes("none"),
      );
      if (!instrument) {
        error.value = "未找到可用商品，请重试或从工具栏搜索。";
        void track({ action: "preset_failed", preset: id });
        return;
      }
      await chart.setPrimaryMarket({ instrument, period: preset.period, adjust: "none" });
    } catch {
      if (!isCurrent()) return;
      error.value = timedOut
        ? "行情搜索超时，请重试或更换市场。"
        : "行情搜索暂不可用，请重试或从工具栏搜索。";
      void track({ action: "preset_failed", preset: id });
    } finally {
      clearTimeout(timer);
      if (current === generation) {
        pending = undefined;
        loading.value = false;
      }
    }
  }
  async function openSuperchart(opts: SuperchartOpenOptions): Promise<boolean> {
    const ticker = opts.symbol.trim().toUpperCase();
    if (!ticker) return false;
    const chart = getController();
    if (!chart) return false;
    if (!opts.forceReplace) {
      if (chart.data.peek().length || chart.dataLoading.peek()) return false;
      const initialSymbols = chart.symbols.peek();
      if (initialSymbols.some((spec) => spec.instrument.symbol.trim())) return false;
    }

    const known = DEEP_LINK_TARGETS.find((item) => item.symbol === ticker);
    const inferredSource =
      opts.source ||
      known?.source ||
      (/^\d{6}$/.test(ticker)
        ? "gotdx"
        : ticker.endsWith("USDT") || ticker.endsWith("USDC")
          ? "binance"
          : "tradingview");
    const preferredExchange =
      opts.exchange ||
      known?.exchange ||
      (inferredSource === "gotdx"
        ? /^[569]/.test(ticker)
          ? "SH"
          : "SZ"
        : inferredSource === "binance"
          ? "BINANCE"
          : "NASDAQ");
    const desiredPeriod = (opts.period || "D") as KLinePeriod;

    cancel();
    const request = new AbortController();
    pending = request;
    const current = generation;
    loading.value = true;
    error.value = "";
    const timer = setTimeout(() => request.abort(), 12_000);
    try {
      const provider = getProvider(inferredSource);
      if (!provider?.catalog) return false;
      const items = await provider.catalog.search({
        keyword: ticker,
        limit: 12,
        signal: request.signal,
      });
      if (current !== generation || request.signal.aborted) return false;
      const exactSymbolItems = items.filter(
        (item) => item.source === inferredSource && item.symbol.toUpperCase() === ticker,
      );
      const instrument =
        exactSymbolItems.find(
          (item) =>
            item.exchange.toUpperCase() === preferredExchange.toUpperCase() &&
            item.capabilities.bars?.periods.includes(desiredPeriod),
        ) ??
        exactSymbolItems.find((item) => item.capabilities.bars?.periods.includes(desiredPeriod)) ??
        exactSymbolItems[0];
      if (!instrument) return false;
      const effectivePeriod = instrument.capabilities.bars?.periods.includes(desiredPeriod)
        ? desiredPeriod
        : (instrument.capabilities.bars?.periods[0] ?? ("D" as KLinePeriod));
      const adjust = instrument.capabilities.bars?.adjustments.includes("qfq") ? "qfq" : "none";
      await chart.setPrimaryMarket({ instrument, period: effectivePeriod, adjust });

      if (opts.indicators && opts.indicators.length > 0) {
        const cleanIds = opts.indicators.map((id) => id.trim().toUpperCase()).filter(Boolean);
        if (cleanIds.length > 0) {
          try {
            await chart.loadIndicators(cleanIds);
            const activeIds = new Set(chart.indicators.peek().map((inst) => inst.definitionId));
            for (const id of cleanIds) {
              if (!activeIds.has(id)) {
                chart.addIndicator(id);
              }
            }
          } catch {
            // Optional deep-link indicator mount
          }
        }
      }

      if (opts.hlines && opts.hlines.length > 0) {
        for (const price of opts.hlines) {
          if (Number.isFinite(price) && price > 0) {
            drawHorizontalPriceLine(chart, price, `AI 关键位 ${price}`, "accent");
          }
        }
      }

      if (opts.gotoDate) {
        await jumpChartToDate(chart, opts.gotoDate, opts.eventLabel);
      }
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
      if (current === generation) {
        pending = undefined;
        loading.value = false;
      }
    }
  }

  async function selectByTicker(rawTicker: string) {
    await openSuperchart({ symbol: rawTicker });
  }
  return { loading, error, select, selectByTicker, openSuperchart, cancel };
}
