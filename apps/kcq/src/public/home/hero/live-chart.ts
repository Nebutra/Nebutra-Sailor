import { createDefinitionRegistry, createMarketRuntime, systemClock } from "@363045841yyt/klinechart-core";
/**
 * The /home hero Superchart: the real KCQ engine, headless (`createChartController`), on bars read
 * through the core market-data transport from the public read-only `/market/{tdx,binance,python}`
 * routes.
 *
 * This module is the one lazy chunk allowed to load the chart core on public pages
 * (scripts/public-boundary.mjs PUBLIC_LAZY_ALLOWLIST). It never touches auth, the workbench, the
 * Vue chart package, the Agent runtime or persistence.
 */
import {
  type ChartController,
  createChartController,
} from "@363045841yyt/klinechart-core/controllers";
import {
  createHttpMarketDataTransport,
  createMarketDataHost,
  type InstrumentDescriptor,
} from "@363045841yyt/klinechart-core/market-data";
import { wrapHostedMarketFetch } from "../../../v1-wire-bridge";
import { type Bar, HERO_MARKETS, HERO_QUERY, type HeroMarket, type HeroMarketId } from "./bars";
import { createHeroDataSource } from "./hero-data-source";

/** Read live daily bars for any hero market; rejects on transport or protocol failure. */
export async function fetchMarketBars(
  origin: string,
  market: HeroMarket,
  signal?: AbortSignal,
): Promise<Bar[]> {
  const transport = createHttpMarketDataTransport({
    baseUrl: origin + market.route,
    sourceLabel: market.sourceId,
    fetchImpl: wrapHostedMarketFetch((input, init) => globalThis.fetch(input, init), origin),
  });
  const series = await transport.fetchBars(
    {
      sourceId: market.sourceId,
      period: "D",
      adjustment: market.adjustment,
      barAggregation: "original",
      limit: HERO_QUERY.limit,
      instrument: market.instrument,
    },
    signal,
  );
  const bars = series.items.map(({ timestamp, open, high, low, close, volume }) => ({
    timestamp,
    open,
    high,
    low,
    close,
    volume: volume ?? 0,
  }));
  if (bars.length < 2) throw new Error("The feed returned too few bars");
  return bars;
}

/** Default 600519 live-bar reader kept for direct callers. */
export async function fetchLiveBars(origin: string, signal?: AbortSignal): Promise<Bar[]> {
  const primary = HERO_MARKETS[0];
  if (!primary) throw new Error("No hero markets configured");
  return fetchMarketBars(origin, primary, signal);
}

export interface CandleGeometry {
  readonly timestamp: number;
  readonly x: number;
  readonly width: number;
  readonly open: number;
  readonly close: number;
  readonly high: number;
  readonly low: number;
  readonly up: boolean;
}

export interface ChartGeometry {
  readonly width: number;
  readonly height: number;
  readonly candles: readonly CandleGeometry[];
  readonly lastPriceY: number | null;
}

export interface HeroChart {
  readonly controller: ChartController;
  setBars(bars: readonly Bar[]): void;
  setMarket(marketId: HeroMarketId, bars: readonly Bar[]): Promise<void>;
  setMode(mode: "light" | "dark"): void;
  geometry(): ChartGeometry;
  barAt(x: number): Bar | null;
  onGeometry(listener: (geometry: ChartGeometry) => void): () => void;
  dispose(): Promise<void>;
}

const MIN_K_WIDTH = 1;
const MAX_K_WIDTH = 24;
const POINTER_EVENTS = ["pointerdown", "pointermove", "pointerup", "pointerleave", "pointercancel"] as const;

export async function mountHeroChart(
  container: HTMLDivElement,
  options: { marketId?: HeroMarketId; bars: readonly Bar[]; mode: "light" | "dark" },
): Promise<HeroChart> {
  const doc = container.ownerDocument;
  const scroller = doc.createElement("div");
  scroller.className = "hero-engine-scroller";
  const content = doc.createElement("div");
  content.className = "scroll-content";
  const canvasLayer = doc.createElement("div");
  canvasLayer.className = "hero-engine-canvas";
  const xAxisCanvas = doc.createElement("canvas");
  xAxisCanvas.hidden = true;
  const rightAxisLayer = doc.createElement("div");
  rightAxisLayer.className = "hero-engine-price-axis";
  canvasLayer.append(xAxisCanvas);
  content.append(canvasLayer);
  scroller.append(content);
  container.append(scroller, rightAxisLayer);

  let currentMarketId: HeroMarketId = options.marketId ?? "600519";
  let switchSeq = 0;

  const feed = createHeroDataSource(options.bars, currentMarketId);
  const marketDataContext = createMarketDataHost();
  marketDataContext.registerDataSource(feed.source);

  const resolvedByMarket = new Map<HeroMarketId, InstrumentDescriptor>();
  for (const market of HERO_MARKETS) {
    const inst = await marketDataContext.resolveInstrument(feed.source.id, market.instrument.id);
    resolvedByMarket.set(market.id, inst);
  }

  const initialMarket = HERO_MARKETS.find((item) => item.id === currentMarketId) ?? HERO_MARKETS[0]!;
  const initialInstrument = resolvedByMarket.get(initialMarket.id)!;

  const definitions = createDefinitionRegistry();
  const runtime = createMarketRuntime({ market: marketDataContext, definitions, clock: systemClock });
  const controller = await createChartController({
    container: scroller,
    canvasLayer,
    rightAxisLayer,
    xAxisCanvas,
    runtime,
    layoutRestore: false,
    symbols: [
      {
        instrument: initialInstrument,
        period: HERO_QUERY.period,
        adjust: initialMarket.adjustment,
        incremental: false,
      },
    ],
    theme: options.mode,
    rightAxisWidth: 0,
    minKWidth: MIN_K_WIDTH,
    maxKWidth: MAX_K_WIDTH,
    priceLabelWidth: 72,
    bottomAxisHeight: 0,
    initialZoomLevel: 1,
    settings: {
      theme: options.mode,
      showGridLines: true,
      showLastPriceCountdown: false,
      mainLeftAxisDisplaySetting: "none",
      // TradingView standard candlestick convention across global & crypto markets.
      isAsiaMarket: false,
    },
  }).catch((error: unknown) => {
    runtime.dispose();
    definitions.dispose();
    marketDataContext.dispose();
    scroller.remove();
    rightAxisLayer.remove();
    throw error;
  });

  // Add a clean Moving Average overlay on the Superchart main pane.
  await controller
    .loadIndicators(["MA"])
    .then(() => controller.addIndicator("MA", { p1: 7, p2: 25 }))
    .catch(() => null);

  const fit = () => {
    const { plotWidth } = controller.viewport.peek();
    const count = Math.max(1, controller.data.peek().length);
    const levels = controller.getZoomLevelCount();
    const kWidth = Math.min(MAX_K_WIDTH, Math.max(MIN_K_WIDTH, plotWidth / (count * 1.45)));
    const level = 1 + Math.floor(((kWidth - MIN_K_WIDTH) / (MAX_K_WIDTH - MIN_K_WIDTH)) * (levels - 1));
    controller.zoomToLevel(Math.max(1, level));
    controller.scrollToRight();
  };
  fit();
  const refit = new ResizeObserver(() => fit());
  refit.observe(container);

  const forward = (event: PointerEvent) => controller.handlePointerEvent(event);
  const onScroll = () => controller.handleScrollEvent();
  for (const type of POINTER_EVENTS) scroller.addEventListener(type, forward);
  scroller.addEventListener("scroll", onScroll, { passive: true });

  const geometry = (): ChartGeometry => {
    const viewport = controller.viewport.peek();
    const data = controller.data.peek();
    const candles: CandleGeometry[] = [];
    const from = Math.max(0, viewport.visibleFrom);
    const to = Math.min(data.length, viewport.visibleTo);
    for (let index = from; index < to; index++) {
      const bar = data[index];
      if (!bar) continue;
      const x = controller.getXAtLogicalIndex(index);
      if (x === null) continue;
      candles.push({
        timestamp: bar.timestamp,
        x,
        width: viewport.kWidth,
        open: controller.priceToY("main", bar.open),
        close: controller.priceToY("main", bar.close),
        high: controller.priceToY("main", bar.high),
        low: controller.priceToY("main", bar.low),
        up: bar.close >= bar.open,
      });
    }
    const last = data.at(-1);
    return {
      width: viewport.plotWidth,
      height: viewport.plotHeight,
      candles,
      lastPriceY: last ? controller.priceToY("main", last.close) : null,
    };
  };

  const listeners = new Set<(geometry: ChartGeometry) => void>();
  let queued = 0;
  const notify = () => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      const next = geometry();
      for (const listener of listeners) listener(next);
    });
  };
  const unsubscribe = [
    controller.viewport.subscribe(notify),
    controller.data.subscribe(() => {
      fit();
      notify();
    }),
  ];

  async function setMarket(marketId: HeroMarketId, bars: readonly Bar[]): Promise<void> {
    feed.setMarketBars(marketId, bars);
    if (marketId === currentMarketId) return;
    const market = HERO_MARKETS.find((item) => item.id === marketId);
    const instrument = resolvedByMarket.get(marketId);
    if (!market || !instrument) return;
    currentMarketId = marketId;
    const seq = ++switchSeq;
    await controller.setPrimaryMarket({
      instrument,
      period: HERO_QUERY.period,
      adjust: market.adjustment,
      incremental: false,
    });
    if (seq !== switchSeq) return;
    controller.resetPanePriceAxis("main");
    fit();
    notify();
  }

  return {
    controller,
    setBars(bars) {
      feed.setMarketBars(currentMarketId, bars);
    },
    setMarket,
    setMode(mode) {
      controller.setTheme(mode);
    },
    geometry,
    barAt(x) {
      const index = controller.getLogicalIndexAtX(x);
      const bar = index === null ? undefined : controller.data.peek()[index];
      return bar
        ? {
            timestamp: bar.timestamp,
            open: bar.open,
            high: bar.high,
            low: bar.low,
            close: bar.close,
            volume: bar.volume ?? 0,
          }
        : null;
    },
    onGeometry(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async dispose() {
      cancelAnimationFrame(queued);
      refit.disconnect();
      for (const stop of unsubscribe) stop();
      for (const type of POINTER_EVENTS) scroller.removeEventListener(type, forward);
      scroller.removeEventListener("scroll", onScroll);
      try {
        await controller.dispose();
      } finally {
        runtime.dispose();
        definitions.dispose();
        marketDataContext.dispose();
        scroller.remove();
        rightAxisLayer.remove();
      }
    },
  };
}
