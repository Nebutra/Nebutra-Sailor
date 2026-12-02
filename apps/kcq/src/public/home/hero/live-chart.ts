import {
  createDefinitionRegistry,
  createMarketRuntime,
  createPlotIndicatorDefinition,
  type DefinitionRegistry,
  type IndicatorSeries,
  ShapeSize,
  systemClock,
} from "@363045841yyt/klinechart-core";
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
  DrawingInteractionController,
  type DrawingToolId,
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
  applyStageStep(step: number, mainIndicator?: "BOLL" | "MA"): void;
  setDrawingTool(toolId: DrawingToolId): void;
  getDrawingTool(): DrawingToolId;
  clearDrawings(): void;
  undoDrawing(): boolean;
  redoDrawing(): boolean;
  fitVisibleBars(barsCount: number): void;
  geometry(): ChartGeometry;
  barAt(x: number): Bar | null;
  onGeometry(listener: (geometry: ChartGeometry) => void): () => void;
  dispose(): Promise<void>;
}

const MIN_K_WIDTH = 1;
const MAX_K_WIDTH = 24;
const POINTER_EVENTS = ["pointerdown", "pointermove", "pointerup", "pointerleave", "pointercancel"] as const;

function registerHeroIndicators(definitions: DefinitionRegistry): void {
  const registerOne = (
    name: string,
    position: "main" | "sub",
    computeFn: (closes: readonly number[]) => IndicatorSeries,
  ) => {
    const sourceDef = { kind: "indicator" as const, name, position, inputs: {} };
    const definition = createPlotIndicatorDefinition({
      ...sourceDef,
      source: "script",
      document: {
        identity: "user",
        revision: 1,
        source: `// ${name}`,
        folder: "",
        definition: sourceDef,
      },
      compute: ({ bars }) => ({ series: computeFn(bars.map((b) => b.close)) }),
    });
    definitions.register([
      {
        kind: "definition",
        candidate: { key: name, origin: "third-party", identity: "native" },
        definition,
      },
    ]);
  };

  const sma = (vals: readonly number[], period: number) =>
    vals.map((_, idx) => {
      if (idx + 1 < period) return undefined;
      let sum = 0;
      for (let j = idx - period + 1; j <= idx; j++) sum += vals[j] ?? 0;
      return sum / period;
    });

  const ema = (vals: readonly number[], period: number) => {
    const k = 2 / (period + 1);
    const out: number[] = [];
    let prev = vals[0] ?? 0;
    for (const v of vals) {
      prev = v * k + prev * (1 - k);
      out.push(prev);
    }
    return out;
  };

  registerOne("MA", "main", (closes) => {
    const ma7 = sma(closes, 7);
    const ma25 = sma(closes, 25);
    return {
      plots: [
        {
          kind: "line",
          id: "ma7",
          label: "MA7",
          visible: true,
          offset: 0,
          size: ShapeSize.auto,
          dash: [],
          data: ma7.map((v) => (v === undefined ? undefined : { value: v, color: "#FFB74D" })),
        },
        {
          kind: "line",
          id: "ma25",
          label: "MA25",
          visible: true,
          offset: 0,
          size: ShapeSize.auto,
          dash: [],
          data: ma25.map((v) => (v === undefined ? undefined : { value: v, color: "#2962FF" })),
        },
      ],
      fills: [],
    };
  });

  registerOne("BOLL", "main", (closes) => {
    const period = 20;
    const upper: (number | undefined)[] = [];
    const mid: (number | undefined)[] = [];
    const lower: (number | undefined)[] = [];
    for (let i = 0; i < closes.length; i++) {
      if (i + 1 < period) {
        upper.push(undefined);
        mid.push(undefined);
        lower.push(undefined);
        continue;
      }
      const win = closes.slice(i - period + 1, i + 1);
      const mean = win.reduce((s, v) => s + v, 0) / period;
      const sd = Math.sqrt(win.reduce((s, v) => s + (v - mean) ** 2, 0) / period);
      mid.push(mean);
      upper.push(mean + 2 * sd);
      lower.push(mean - 2 * sd);
    }
    return {
      plots: [
        {
          kind: "line",
          id: "up",
          label: "UP",
          visible: true,
          offset: 0,
          size: ShapeSize.auto,
          dash: [],
          data: upper.map((v) => (v === undefined ? undefined : { value: v, color: "#E57373" })),
        },
        {
          kind: "line",
          id: "mid",
          label: "MID",
          visible: true,
          offset: 0,
          size: ShapeSize.auto,
          dash: [],
          data: mid.map((v) => (v === undefined ? undefined : { value: v, color: "#FFB74D" })),
        },
        {
          kind: "line",
          id: "dn",
          label: "DN",
          visible: true,
          offset: 0,
          size: ShapeSize.auto,
          dash: [],
          data: lower.map((v) => (v === undefined ? undefined : { value: v, color: "#64B5F6" })),
        },
      ],
      fills: [
        {
          id: "boll_band",
          from: "up",
          to: "dn",
          visible: true,
          colors: mid.map((v) => (v === undefined ? null : "rgba(41, 98, 255, 0.06)")),
        },
      ],
    };
  });

  registerOne("MACD", "sub", (closes) => {
    const fast = ema(closes, 12);
    const slow = ema(closes, 26);
    const dif = fast.map((f, i) => f - (slow[i] ?? f));
    const dea = ema(dif, 9);
    const hist = dif.map((d, i) => (d - (dea[i] ?? d)) * 2);
    return {
      plots: [
        {
          kind: "columns",
          id: "hist",
          label: "BAR",
          visible: true,
          offset: 0,
          baseline: 0,
          size: ShapeSize.auto,
          data: hist.map((v, i) => {
            const prev = i > 0 ? (hist[i - 1] ?? 0) : 0;
            const color =
              v >= 0
                ? v >= prev
                  ? "#26A69A"
                  : "rgba(38, 166, 154, 0.55)"
                : v <= prev
                  ? "#EF5350"
                  : "rgba(239, 83, 80, 0.55)";
            return { value: v, color };
          }),
        },
        {
          kind: "line",
          id: "dif",
          label: "DIF",
          visible: true,
          offset: 0,
          size: ShapeSize.auto,
          dash: [],
          data: dif.map((v) => ({ value: v, color: "#42A5F5" })),
        },
        {
          kind: "line",
          id: "dea",
          label: "DEA",
          visible: true,
          offset: 0,
          size: ShapeSize.auto,
          dash: [],
          data: dea.map((v) => ({ value: v, color: "#FFB74D" })),
        },
      ],
      fills: [],
    };
  });
}

export async function mountHeroChart(
  container: HTMLDivElement,
  options: {
    marketId?: HeroMarketId;
    bars: readonly Bar[];
    mode: "light" | "dark";
    preset?: "summary" | "workstation";
  },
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
  registerHeroIndicators(definitions);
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

  const isWorkstation = options.preset === "workstation";
  const drawingSession = new DrawingInteractionController(controller);
  drawingSession.setMagnetMode("off");
  drawingSession.setContinuousDrawing(false);
  controller.registerDrawingSession(drawingSession);

  if (isWorkstation) {
    await controller.loadIndicators(["BOLL", "MACD", "MA"]).catch(() => null);
  } else {
    // Add a clean Moving Average overlay on the Market Summary main pane.
    await controller
      .loadIndicators(["MA"])
      .then(() => controller.addIndicator("MA", { p1: 7, p2: 25 }))
      .catch(() => null);
  }

  let visibleBarsCap: number | null = isWorkstation ? 72 : null;
  const fit = () => {
    const { plotWidth } = controller.viewport.peek();
    const total = Math.max(1, controller.data.peek().length);
    const count = visibleBarsCap ? Math.min(total, Math.max(16, visibleBarsCap)) : total;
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
    stageDrawingIds = [];
    appliedStep = 0;
    controller.resetPanePriceAxis("main");
    fit();
    notify();
  }

  let appliedStep = 0;
  let appliedMainInd: "BOLL" | "MA" = "BOLL";
  let stageDrawingIds: string[] = [];

  function placeStageDrawings() {
    for (const id of stageDrawingIds) {
      try {
        controller.removeDrawing(id);
      } catch {}
    }
    stageDrawingIds = [];
    const data = controller.data.peek();
    if (data.length < 16) return;
    const win = data.slice(-42);
    let lowBar = win[0]!;
    let highBar = win[0]!;
    for (const b of win) {
      if (b.low < lowBar.low) lowBar = b;
      if (b.high > highBar.high) highBar = b;
    }
    const lastBar = win.at(-1)!;
    const anchorStart = lowBar.timestamp === lastBar.timestamp ? win[0]! : lowBar;
    const targetPrice = anchorStart.low + (highBar.high - anchorStart.low) * 0.58;
    try {
      const trend = controller.createDrawing({
        kind: "trend-line",
        paneId: "main",
        anchors: [
          { timestamp: anchorStart.timestamp, price: anchorStart.low },
          { timestamp: lastBar.timestamp, price: targetPrice },
        ],
        style: { stroke: "#2962FF", strokeWidth: 2, strokeStyle: "solid" },
      });
      stageDrawingIds.push(trend.id);
    } catch {}
    try {
      const level = controller.createDrawing({
        kind: "horizontal-line",
        paneId: "main",
        anchors: [{ price: highBar.high }],
        style: { stroke: "#7C4DFF", strokeWidth: 1.5, strokeStyle: "dashed" },
      });
      stageDrawingIds.push(level.id);
    } catch {}
  }

  function applyStageStep(step: number, mainIndicator: "BOLL" | "MA" = appliedMainInd) {
    const prevMain = appliedMainInd;
    appliedMainInd = mainIndicator;
    if (step === 0) {
      controller.removeIndicatorsByDefinition("BOLL");
      controller.removeIndicatorsByDefinition("MA");
      controller.removeIndicatorsByDefinition("MACD");
      for (const id of stageDrawingIds) {
        try {
          controller.removeDrawing(id);
        } catch {}
      }
      stageDrawingIds = [];
      appliedStep = 0;
      notify();
      return;
    }
    if (prevMain !== mainIndicator || appliedStep < 1) {
      controller.removeIndicatorsByDefinition("BOLL");
      controller.removeIndicatorsByDefinition("MA");
      if (mainIndicator === "BOLL") {
        controller.addIndicator("BOLL", {}, "main");
      } else {
        controller.addIndicator("MA", { p1: 7, p2: 25 }, "main");
      }
    }
    if (step >= 2 && appliedStep < 2) {
      controller.removeIndicatorsByDefinition("MACD");
      controller.addIndicator("MACD");
    } else if (step < 2 && appliedStep >= 2) {
      controller.removeIndicatorsByDefinition("MACD");
    }
    if (step >= 3) {
      if (appliedStep < 3 || stageDrawingIds.length === 0) {
        placeStageDrawings();
      }
    } else if (stageDrawingIds.length > 0) {
      for (const id of stageDrawingIds) {
        try {
          controller.removeDrawing(id);
        } catch {}
      }
      stageDrawingIds = [];
    }
    appliedStep = step;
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
    applyStageStep,
    setDrawingTool(toolId) {
      controller.setDrawingToolId(toolId);
    },
    getDrawingTool() {
      return controller.getDrawingToolId();
    },
    clearDrawings() {
      stageDrawingIds = [];
      controller.clearDrawings();
    },
    undoDrawing() {
      return controller.undoDrawing();
    },
    redoDrawing() {
      return controller.redoDrawing();
    },
    fitVisibleBars(barsCount) {
      visibleBarsCap = barsCount;
      fit();
      notify();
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
