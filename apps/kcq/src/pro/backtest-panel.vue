<script setup lang="ts">
import type { ChartController, KLineData, SymbolSpec } from "@363045841yyt/klinechart-core";
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import {
  type BacktestTrade,
  runStrategyBacktest,
  STRATEGY_CATALOG,
  type StrategyId,
  type TradeDirectionMode,
} from "./backtest-engine";
import { focusTradeOnChart, formatBarDate, plotBacktestTradesOnChart } from "./chart-bridge";

const props = defineProps<{
  controller: ChartController | null;
  onQuickOpenSymbol: (symbol: string, source: string, exchange: string) => void;
}>();

const bars = shallowRef<ReadonlyArray<KLineData>>([]);
const primarySpec = shallowRef<SymbolSpec | null>(null);

const strategyId = ref<StrategyId>("ma_cross");
const direction = ref<TradeDirectionMode>("long_only");
const fastInput = ref("10");
const slowInput = ref("30");
const stopLossInput = ref("5");
const takeProfitInput = ref("16");
const plottedDrawingIds = shallowRef<string[]>([]);
const selectedTradeId = ref<number | null>(null);

let unsubController: Array<() => void> = [];

const activeMeta = computed(
  () => STRATEGY_CATALOG.find((s) => s.id === strategyId.value) ?? STRATEGY_CATALOG[0],
);

function selectStrategy(id: StrategyId) {
  strategyId.value = id;
  const meta = STRATEGY_CATALOG.find((s) => s.id === id);
  if (meta) {
    fastInput.value = String(meta.defaultFast);
    slowInput.value = String(meta.defaultSlow);
  }
}

watch(
  () => props.controller,
  (ctrl) => {
    unsubController.forEach((fn) => {
      fn();
    });
    unsubController = [];
    plottedDrawingIds.value = [];
    if (!ctrl) {
      bars.value = [];
      primarySpec.value = null;
      return;
    }
    const sync = () => {
      bars.value = ctrl.data.peek();
      primarySpec.value = ctrl.symbols.peek()[0] ?? null;
    };
    sync();
    unsubController = [ctrl.data.subscribe(sync), ctrl.symbols.subscribe(sync)];
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  unsubController.forEach((fn) => {
    fn();
  });
});

const report = computed(() => {
  if (bars.value.length < 15) return null;
  const fastParam = Math.max(2, Number(fastInput.value) || activeMeta.value.defaultFast);
  const slowParam = Math.max(2, Number(slowInput.value) || activeMeta.value.defaultSlow);
  const stopLossPct = Math.max(0, Number(stopLossInput.value) || 0);
  const takeProfitPct = Math.max(0, Number(takeProfitInput.value) || 0);
  return runStrategyBacktest(bars.value, {
    strategyId: strategyId.value,
    direction: direction.value,
    fastParam,
    slowParam,
    initialCapital: 100_000,
    feeRatePct: 0.08,
    stopLossPct,
    takeProfitPct,
  });
});

const chartSvg = computed(() => {
  const r = report.value;
  if (!r || r.equityCurve.length < 2) return null;
  const pts = r.equityCurve;
  const w = 360;
  const h = 92;
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const p of pts) {
    if (p.equity < minVal) minVal = p.equity;
    if (p.benchmark < minVal) minVal = p.benchmark;
    if (p.equity > maxVal) maxVal = p.equity;
    if (p.benchmark > maxVal) maxVal = p.benchmark;
  }
  const span = Math.max(1, maxVal - minVal);
  const step = Math.max(1, Math.floor(pts.length / 120));
  const eqCoords: string[] = [];
  const benchCoords: string[] = [];
  for (let i = 0; i < pts.length; i += step) {
    const p = pts[i];
    if (!p) continue;
    const x = (i / (pts.length - 1)) * w;
    const yEq = h - 6 - ((p.equity - minVal) / span) * (h - 12);
    const yBm = h - 6 - ((p.benchmark - minVal) / span) * (h - 12);
    eqCoords.push(`${x.toFixed(1)},${yEq.toFixed(1)}`);
    benchCoords.push(`${x.toFixed(1)},${yBm.toFixed(1)}`);
  }
  const last = pts[pts.length - 1];
  if (!last) return null;
  const lastYEq = h - 6 - ((last.equity - minVal) / span) * (h - 12);
  const lastYBm = h - 6 - ((last.benchmark - minVal) / span) * (h - 12);
  eqCoords.push(`${w},${lastYEq.toFixed(1)}`);
  benchCoords.push(`${w},${lastYBm.toFixed(1)}`);

  const eqLine = `M ${eqCoords.join(" L ")}`;
  const eqArea = `${eqLine} L ${w},${h} L 0,${h} Z`;
  const benchLine = `M ${benchCoords.join(" L ")}`;
  return {
    eqLine,
    eqArea,
    benchLine,
    profitable: r.totalReturnPct >= 0,
  };
});

function togglePlotTradesOnChart() {
  if (!props.controller || !report.value) return;
  if (plottedDrawingIds.value.length > 0) {
    try {
      props.controller.removeBatch(plottedDrawingIds.value);
    } catch {
      // Ignore
    }
    plottedDrawingIds.value = [];
    return;
  }
  plottedDrawingIds.value = plotBacktestTradesOnChart(
    props.controller,
    report.value.trades,
    plottedDrawingIds.value,
  );
}

function jumpToTrade(trade: BacktestTrade) {
  if (!props.controller) return;
  selectedTradeId.value = trade.id;
  focusTradeOnChart(props.controller, trade);
}

function signedPct(v: number): string {
  return `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
}
</script>

<template>
  <div class="pro-panel-stack">
    <div v-if="bars.length < 15" class="pro-empty-card">
      <div class="pro-empty-title">加载任意品种 K 线后，即可一键跑出完整历史回测报告</div>
      <p class="pro-empty-desc">
        内置 5 套经典量化策略，零未来函数（前一根收盘出信号、下一根开盘成交），支持手续费、止盈止损、300 次蒙特卡洛抗压测试与买卖点直接画上主图。
      </p>
      <div class="pro-quick-row">
        <button
          type="button"
          class="pro-btn pro-btn--primary"
          @click="props.onQuickOpenSymbol('600519', 'gotdx', 'SH')"
        >
          用 贵州茅台 体验回测
        </button>
        <button
          type="button"
          class="pro-btn"
          @click="props.onQuickOpenSymbol('BTCUSDT', 'binance', 'BINANCE')"
        >
          用 BTCUSDT 体验回测
        </button>
        <button
          type="button"
          class="pro-btn"
          @click="props.onQuickOpenSymbol('NVDA', 'tradingview', 'NASDAQ')"
        >
          用 英伟达 体验回测
        </button>
      </div>
    </div>

    <template v-else-if="report">
      <!-- Top Strategy & Parameter Bar -->
      <div class="bt-toolbar">
        <div class="pro-pill-switch bt-strategy-pills" role="tablist" aria-label="回测策略选择">
          <button
            v-for="item in STRATEGY_CATALOG"
            :key="item.id"
            type="button"
            role="tab"
            :aria-selected="strategyId === item.id"
            class="pro-pill-btn"
            :class="{ 'is-active': strategyId === item.id }"
            @click="selectStrategy(item.id)"
          >
            {{ item.label }}
          </button>
        </div>

        <div class="bt-params">
          <label class="pro-inline-field">
            <span>{{ activeMeta.fastLabel }}</span>
            <input
              v-model="fastInput"
              type="text"
              inputmode="numeric"
              class="pro-input pro-input--xs"
            />
          </label>
          <label class="pro-inline-field">
            <span>{{ activeMeta.slowLabel }}</span>
            <input
              v-model="slowInput"
              type="text"
              inputmode="numeric"
              class="pro-input pro-input--xs"
            />
          </label>
          <label class="pro-inline-field">
            <span>止损%</span>
            <input
              v-model="stopLossInput"
              type="text"
              inputmode="decimal"
              class="pro-input pro-input--xs"
            />
          </label>
          <label class="pro-inline-field">
            <span>止盈%</span>
            <input
              v-model="takeProfitInput"
              type="text"
              inputmode="decimal"
              class="pro-input pro-input--xs"
            />
          </label>
          <div class="pro-pill-switch" role="group" aria-label="多空方向">
            <button
              type="button"
              class="pro-pill-btn"
              :class="{ 'is-active': direction === 'long_only' }"
              @click="direction = 'long_only'"
            >
              仅做多
            </button>
            <button
              type="button"
              class="pro-pill-btn"
              :class="{ 'is-active': direction === 'long_short' }"
              @click="direction = 'long_short'"
            >
              多空双向
            </button>
          </div>
          <button
            type="button"
            class="pro-btn"
            :class="{ 'pro-btn--primary': plottedDrawingIds.length === 0 }"
            @click="togglePlotTradesOnChart"
          >
            {{ plottedDrawingIds.length > 0 ? "清除图上买卖点" : "在图上标出买卖点" }}
          </button>
        </div>
      </div>

      <!-- KPI Strip + Equity Curve + Trade Table -->
      <div class="pro-panel-grid bt-body-grid">
        <section class="pro-subcard">
          <div class="bt-kpi-grid">
            <div class="bt-kpi">
              <span>策略净收益</span>
              <strong :class="report.totalReturnPct >= 0 ? 'tone-up' : 'tone-down'">
                {{ signedPct(report.totalReturnPct) }}
              </strong>
              <small>基准 {{ signedPct(report.benchmarkReturnPct) }}</small>
            </div>
            <div class="bt-kpi">
              <span>胜率 ({{ report.trades.length }}笔)</span>
              <strong>{{ report.winRatePct.toFixed(1) }}%</strong>
              <small>均盈 {{ signedPct(report.avgWinPct) }}</small>
            </div>
            <div class="bt-kpi">
              <span>盈亏比</span>
              <strong>{{ report.profitFactor.toFixed(2) }}</strong>
              <small>夏普 {{ report.sharpeRatio.toFixed(2) }}</small>
            </div>
            <div class="bt-kpi">
              <span>历史最大回撤</span>
              <strong class="tone-down">-{{ report.maxDrawdownPct.toFixed(2) }}%</strong>
              <small>蒙特卡洛 -{{ report.monteCarlo.worstP95DrawdownPct.toFixed(1) }}%</small>
            </div>
          </div>

          <!-- Equity vs Buy & Hold SVG -->
          <div v-if="chartSvg" class="bt-curve-wrap">
            <div class="bt-curve-legend">
              <span>
                <i class="legend-dot legend-dot--strategy" />
                策略净值 ¥{{ report.finalEquity.toLocaleString() }}
              </span>
              <span class="pro-muted-note">
                <i class="legend-dot legend-dot--bench" />
                同期死拿不动基准（共 {{ report.barCount }} 根 K 线）
              </span>
            </div>
            <svg
              viewBox="0 0 360 92"
              preserveAspectRatio="none"
              class="bt-svg"
              aria-label="策略净值对比曲线"
            >
              <path
                :d="chartSvg.eqArea"
                :fill="
                  chartSvg.profitable ? 'rgba(8, 153, 129, 0.15)' : 'rgba(242, 54, 69, 0.15)'
                "
              />
              <path
                :d="chartSvg.benchLine"
                fill="none"
                stroke="currentColor"
                stroke-opacity="0.32"
                stroke-dasharray="3 3"
                stroke-width="1.3"
              />
              <path
                :d="chartSvg.eqLine"
                fill="none"
                :stroke="chartSvg.profitable ? 'var(--klc-color-up, rgb(8 153 129))' : 'var(--klc-color-down, rgb(242 54 69))'"
                stroke-width="2"
              />
            </svg>
            <div class="bt-mc-strip">
              <span>300 次蒙特卡洛打乱顺序抗压测试：</span>
              <span>最差 5% <strong>{{ signedPct(report.monteCarlo.p5ReturnPct) }}</strong></span>
              <span>中位 <strong>{{ signedPct(report.monteCarlo.p50ReturnPct) }}</strong></span>
              <span>顺风 95% <strong class="tone-up">{{ signedPct(report.monteCarlo.p95ReturnPct) }}</strong></span>
            </div>
          </div>
        </section>

        <!-- Trade List (Click to center K-line chart!) -->
        <section class="pro-subcard">
          <header class="pro-subcard__head">
            <strong class="pro-subcard__title">
              逐笔交易复盘（点任意一笔自动定位上方 K 线）
            </strong>
            <span class="pro-muted-note">{{ activeMeta.tagline }}</span>
          </header>

          <div v-if="report.trades.length === 0" class="tape-empty">
            当前参数区间未触发交易信号，可适当调小周期参数。
          </div>
          <div v-else class="bt-trade-table">
            <div class="bt-trade-head">
              <span># / 方向</span>
              <span>开仓 → 平仓时间</span>
              <span>价格区间</span>
              <span>单笔盈亏</span>
            </div>
            <button
              v-for="trade in [...report.trades].reverse().slice(0, 30)"
              :key="trade.id"
              type="button"
              class="bt-trade-row"
              :class="{ 'is-selected': selectedTradeId === trade.id }"
              @click="jumpToTrade(trade)"
            >
              <span>
                <strong>#{{ trade.id }}</strong>
                <em :class="trade.side === 'long' ? 'tone-up' : 'tone-down'">
                  {{ trade.side === "long" ? "做多" : "做空" }}
                </em>
              </span>
              <span class="pro-muted-note">
                {{ formatBarDate(trade.entryTime).slice(5) }} →
                {{ formatBarDate(trade.exitTime).slice(5) }}
              </span>
              <span>{{ trade.entryPrice }} → {{ trade.exitPrice }}</span>
              <span :class="trade.pnlPct >= 0 ? 'tone-up' : 'tone-down'">
                <strong>{{ signedPct(trade.pnlPct) }}</strong>
                <small class="pro-muted-note">({{ trade.exitReason }})</small>
              </span>
            </button>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
