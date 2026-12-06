import type { ChartController, DrawingObject, KLineData } from "@363045841yyt/klinechart-core";
import type { BacktestTrade } from "./backtest-engine";

const MAIN_PANE = "main";
const COLOR_UP = "rgb(8, 153, 129)";
const COLOR_DOWN = "rgb(242, 54, 69)";
const COLOR_ACCENT = "rgb(41, 98, 255)";
const COLOR_AMBER = "rgb(245, 158, 11)";

export interface HoveredBarSnapshot {
  readonly timestamp: number;
  readonly dateText: string;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly volume: number;
  readonly changePct: number;
  readonly amplitudePct: number;
  readonly ma20: number;
  readonly distMa20Pct: number;
  readonly isHovered: boolean;
}

export interface TrendlineCandidate {
  readonly id: string;
  readonly kindLabel: string;
  readonly conditionDefault: "price_above" | "trendline_break_up";
  readonly priceOrSlopeLabel: string;
  readonly threshold: number;
  readonly anchor1Ts?: number;
  readonly anchor1Price?: number;
  readonly anchor2Ts?: number;
  readonly anchor2Price?: number;
}

function resolveMainPaneId(controller: ChartController): string {
  return controller.paneLayout.peek()[0]?.id ?? MAIN_PANE;
}

export function drawHorizontalPriceLine(
  controller: ChartController,
  price: number,
  label: string,
  tone: "support" | "resistance" | "accent" = "accent",
): DrawingObject | null {
  if (!Number.isFinite(price) || price <= 0) return null;
  const stroke = tone === "support" ? COLOR_UP : tone === "resistance" ? COLOR_DOWN : COLOR_ACCENT;
  try {
    const obj = controller.createDrawing({
      kind: "horizontal-line",
      paneId: resolveMainPaneId(controller),
      anchors: [{ price }],
      style: {
        stroke,
        strokeWidth: 1.5,
        strokeStyle: "dashed",
        textColor: stroke,
        fontSize: 11,
      },
      labels: {
        horizontal: {
          text: label,
          position: "end",
        },
      },
    });
    controller.setSelectedDrawingIds([]);
    return obj;
  } catch {
    return null;
  }
}

export function drawRiskRewardOverlay(
  controller: ChartController,
  params: {
    side: "long" | "short";
    entry: number;
    stop: number;
    target: number;
    rrRatio: number;
    previousIds: readonly string[];
  },
): string[] {
  if (params.previousIds.length > 0) {
    try {
      controller.removeBatch(params.previousIds);
    } catch {
      // Ignore already-deleted drawings
    }
  }
  const bars = controller.data.peek();
  if (bars.length < 2) return [];
  const paneId = resolveMainPaneId(controller);
  const startIdx = Math.max(0, bars.length - Math.min(22, bars.length));
  const tStart = bars[startIdx]?.timestamp ?? 0;
  const lastTs = bars[bars.length - 1]?.timestamp ?? 0;
  const prevTs = bars[bars.length - 2]?.timestamp ?? 0;
  const step = Math.max(60_000, lastTs - prevTs);
  const tEnd = lastTs + step * 6;

  const created: string[] = [];
  try {
    const rewardBox = controller.createDrawing({
      kind: "rectangle",
      paneId,
      anchors: [
        { timestamp: tStart, price: params.entry },
        { timestamp: tEnd, price: params.target },
      ],
      style: {
        stroke: COLOR_UP,
        strokeWidth: 1.5,
        strokeStyle: "solid",
        fill: COLOR_UP,
        fillOpacity: 0.16,
        textColor: COLOR_UP,
        fontSize: 11,
      },
      labels: {
        top: {
          text: `止盈目标 ${params.target.toFixed(2)}`,
          position: "end",
        },
      },
    });
    created.push(rewardBox.id);

    const riskBox = controller.createDrawing({
      kind: "rectangle",
      paneId,
      anchors: [
        { timestamp: tStart, price: params.stop },
        { timestamp: tEnd, price: params.entry },
      ],
      style: {
        stroke: COLOR_DOWN,
        strokeWidth: 1.5,
        strokeStyle: "solid",
        fill: COLOR_DOWN,
        fillOpacity: 0.16,
        textColor: COLOR_DOWN,
        fontSize: 11,
      },
      labels: {
        bottom: {
          text: `止损防守 ${params.stop.toFixed(2)}`,
          position: "end",
        },
      },
    });
    created.push(riskBox.id);

    const entryLine = controller.createDrawing({
      kind: "horizontal-line",
      paneId,
      anchors: [{ price: params.entry }],
      style: {
        stroke: COLOR_ACCENT,
        strokeWidth: 1.5,
        strokeStyle: "dashed",
        textColor: COLOR_ACCENT,
        fontSize: 11,
      },
      labels: {
        horizontal: {
          text: `${params.side === "long" ? "做多" : "做空"}入场 ${params.entry.toFixed(2)} · 盈亏比 1:${params.rrRatio.toFixed(2)}`,
          position: "end",
        },
      },
    });
    created.push(entryLine.id);
    controller.setSelectedDrawingIds([]);
  } catch {
    // Return partial IDs if any succeeded
  }
  return created;
}

export function plotBacktestTradesOnChart(
  controller: ChartController,
  trades: ReadonlyArray<BacktestTrade>,
  previousIds: readonly string[],
): string[] {
  if (previousIds.length > 0) {
    try {
      controller.removeBatch(previousIds);
    } catch {
      // Ignore
    }
  }
  const paneId = resolveMainPaneId(controller);
  const created: string[] = [];
  // Plot the latest 24 trades so the chart stays crisp & readable
  const recent = trades.slice(-24);
  for (const trade of recent) {
    const win = trade.pnlPct >= 0;
    const stroke = win ? COLOR_UP : COLOR_DOWN;
    try {
      const segment = controller.createDrawing({
        kind: "arrow",
        paneId,
        anchors: [
          { timestamp: trade.entryTime, price: trade.entryPrice },
          { timestamp: trade.exitTime, price: trade.exitPrice },
        ],
        style: {
          stroke,
          strokeWidth: 2,
          strokeStyle: "dashed",
          textColor: stroke,
          fontSize: 11,
        },
        labels: {
          line: {
            text: `${trade.side === "long" ? "多" : "空"} ${trade.pnlPct >= 0 ? "+" : ""}${trade.pnlPct.toFixed(1)}%`,
            position: "end",
          },
        },
      });
      created.push(segment.id);
    } catch {
      // Continue
    }
  }
  controller.setSelectedDrawingIds([]);
  return created;
}

export function focusTradeOnChart(controller: ChartController, trade: BacktestTrade): void {
  const bars = controller.data.peek();
  if (bars.length < 2) return;
  const firstTs = bars[0]?.timestamp ?? 0;
  const lastTs = bars[bars.length - 1]?.timestamp ?? firstTs;
  const step = Math.max(60_000, (lastTs - firstTs) / bars.length);
  const pad = step * 14;
  controller.frameTimeRange(trade.entryTime - pad, trade.exitTime + pad);
}

export async function jumpChartToDate(
  controller: ChartController,
  dateStr: string,
  eventLabel?: string,
): Promise<{ ok: boolean; message: string; drawingId?: string }> {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    return { ok: false, message: "请输入 YYYY-MM-DD 格式的日期" };
  }
  const targetUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 8, 0, 0);
  if (!Number.isFinite(targetUtc)) {
    return { ok: false, message: "日期无效" };
  }

  try {
    await controller.ensureCoverageFrom(targetUtc - 25 * 86_400_000);
  } catch {
    // Proceed with currently buffered bars if historical pagination is exhausted
  }

  const bars = controller.data.peek();
  if (bars.length === 0) {
    return { ok: false, message: "当前图表尚未加载行情数据" };
  }

  // Find closest bar to targetUtc
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < bars.length; i++) {
    const barTs = bars[i]?.timestamp ?? 0;
    const dist = Math.abs(barTs - targetUtc);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }

  const fromIdx = Math.max(0, bestIdx - 22);
  const toIdx = Math.min(bars.length - 1, bestIdx + 22);
  const anchorBar = bars[bestIdx];
  if (!anchorBar) return { ok: false, message: "未找到对应日期 K 线" };
  const lastBarTs = bars[bars.length - 1]?.timestamp ?? anchorBar.timestamp;
  const prevBarTs = bars[bars.length - 2]?.timestamp ?? anchorBar.timestamp;
  const spanStep = bars.length >= 2 ? Math.max(60_000, lastBarTs - prevBarTs) : 86_400_000;
  controller.frameTimeRange(
    (bars[fromIdx]?.timestamp ?? anchorBar.timestamp) - spanStep * 2,
    (bars[toIdx]?.timestamp ?? anchorBar.timestamp) + spanStep * 4,
  );

  let drawingId: string | undefined;
  if (eventLabel) {
    try {
      const vline = controller.createDrawing({
        kind: "vertical-line",
        paneId: resolveMainPaneId(controller),
        anchors: [{ timestamp: anchorBar.timestamp }],
        style: {
          stroke: COLOR_AMBER,
          strokeWidth: 1.5,
          strokeStyle: "dashed",
          textColor: COLOR_AMBER,
          fontSize: 11,
        },
        labels: {
          vertical: {
            text: eventLabel,
            position: "start",
          },
        },
      });
      drawingId = vline.id;
      controller.setSelectedDrawingIds([]);
    } catch {
      // Optional event marker
    }
  }

  return {
    ok: true,
    message: `已定位至 ${formatBarDate(anchorBar.timestamp)} 附近 K 线`,
    drawingId,
  };
}

export function formatBarDate(ts: number): string {
  const d = new Date(ts);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  if (hh === "00" && min === "00") return `${yyyy}-${mm}-${dd}`;
  if (hh === "08" && min === "00") return `${yyyy}-${mm}-${dd}`;
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function readBarSnapshotAt(
  bars: ReadonlyArray<KLineData>,
  hoverIndex: number | null,
): HoveredBarSnapshot | null {
  if (bars.length === 0) return null;
  const validHover =
    hoverIndex !== null && hoverIndex >= 0 && hoverIndex < bars.length ? hoverIndex : null;
  const idx = validHover ?? bars.length - 1;
  const bar = bars[idx];
  if (!bar) return null;
  const prevClose = idx > 0 ? (bars[idx - 1]?.close ?? bar.open) : bar.open;
  const changePct = prevClose > 0 ? ((bar.close - prevClose) / prevClose) * 100 : 0;
  const amplitudePct = prevClose > 0 ? ((bar.high - bar.low) / prevClose) * 100 : 0;

  let sum20 = 0;
  const start20 = Math.max(0, idx - 19);
  const count20 = idx - start20 + 1;
  for (let i = start20; i <= idx; i++) sum20 += bars[i]?.close ?? 0;
  const ma20 = sum20 / count20;
  const distMa20Pct = ma20 > 0 ? ((bar.close - ma20) / ma20) * 100 : 0;

  return {
    timestamp: bar.timestamp,
    dateText: formatBarDate(bar.timestamp),
    open: bar.open,
    high: bar.high,
    low: bar.low,
    close: bar.close,
    volume: bar.volume ?? 0,
    changePct: Number(changePct.toFixed(2)),
    amplitudePct: Number(amplitudePct.toFixed(2)),
    ma20: Number(ma20.toFixed(4)),
    distMa20Pct: Number(distMa20Pct.toFixed(2)),
    isHovered: validHover !== null,
  };
}

export function extractTrendlineCandidates(
  drawings: ReadonlyArray<DrawingObject>,
): TrendlineCandidate[] {
  const out: TrendlineCandidate[] = [];
  for (const d of drawings) {
    if (d.ownerId) continue;
    if (d.kind === "horizontal-line" || d.kind === "horizontal-ray") {
      const a0 = d.anchors[0];
      if (a0 && "price" in a0 && typeof a0.price === "number" && Number.isFinite(a0.price)) {
        out.push({
          id: d.id,
          kindLabel: "水平画线",
          conditionDefault: "price_above",
          priceOrSlopeLabel: `价位 ${a0.price.toFixed(2)}`,
          threshold: Number(a0.price.toFixed(4)),
        });
      }
    } else if (d.kind === "trend-line" || d.kind === "ray" || d.kind === "extended-line") {
      const a0 = d.anchors[0];
      const a1 = d.anchors[1];
      if (
        a0 &&
        a1 &&
        "price" in a0 &&
        "price" in a1 &&
        typeof a0.price === "number" &&
        typeof a1.price === "number" &&
        typeof a0.time === "number" &&
        typeof a1.time === "number" &&
        a0.time !== a1.time
      ) {
        out.push({
          id: d.id,
          kindLabel: "趋势斜线",
          conditionDefault: "trendline_break_up",
          priceOrSlopeLabel: `${a0.price.toFixed(2)} → ${a1.price.toFixed(2)}`,
          threshold: Number(a1.price.toFixed(4)),
          anchor1Ts: a0.time,
          anchor1Price: a0.price,
          anchor2Ts: a1.time,
          anchor2Price: a1.price,
        });
      }
    }
  }
  return out;
}
