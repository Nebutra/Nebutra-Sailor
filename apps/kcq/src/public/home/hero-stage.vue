<!--
  Authentic KLineChartQuant Workstation Stage (`TradingView /features/` Monumental Frame + 1:1 KCQ `/app` UIUX):
  - Uses the official circular `kcq-button-mark-blue.svg` emblem & 1:1 KCQ `WorkspaceTabBar`, `TopToolbar`,
    `LeftToolbar`, `RangePresetBar`, `AgentWorkspace` (`AgentToolCallRow` + `AgentContextBar` + `AgentComposer`),
    and right icon rail.
  - Mounts the REAL `@363045841yyt/klinechart-core` (`live-chart.ts`) interactive Canvas2D chart engine
    (drag to pan, interactive left-rail drawing tools, range presets, multi-market tabs).
  - Drives an elegant, choreographed live AI Agent timeline (typewriter prompt -> spinning tool disclosures ->
    live step-by-step Canvas2D mutation: BOLL(20,2) -> MACD(12,26,9) sub-pane -> Trendline & Key Resistance).
-->
<script setup lang="ts">
import type { DrawingToolId } from "@363045841yyt/klinechart-core/controllers";
import { usePreferredReducedMotion } from "@vueuse/core";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import kcqMarkBlue from "../brand/kcq-button-mark-blue.svg";
import KcqIcon from "../components/kcq-icon.vue";
import { APP_PATH } from "../routes";
import { usePublicLocale } from "../state/use-public-locale";
import { useTheme } from "../state/use-theme";
import {
  type Bar,
  buildSsrPreview,
  HERO_MARKETS,
  type HeroMarketId,
  tradingDate,
} from "./hero/bars";
import HeroTimeAxis from "./hero/hero-time-axis.vue";
import type { ChartGeometry, HeroChart } from "./hero/live-chart";

interface StepMessage {
  readonly label: string;
  readonly ms: string;
}

type RangePresetKey = "1M" | "3M" | "6M" | "1Y" | "ALL";
const RANGE_BARS: Record<RangePresetKey, number> = {
  "1M": 24,
  "3M": 56,
  "6M": 88,
  "1Y": 110,
  ALL: 120,
};

const { t, tm, rt } = useI18n();
const { intl } = usePublicLocale();
const { mode } = useTheme();
const motionPref = usePreferredReducedMotion();
const reducedMotion = computed(() => motionPref.value === "reduce");

const activeId = ref<HeroMarketId>("600519");
const activeRange = ref<RangePresetKey>("3M");
const activeTool = ref<DrawingToolId>("cursor");
const mainInd = ref<"BOLL" | "MA">("BOLL");

const chartShown = ref(false);
const geometry = shallowRef<ChartGeometry | null>(null);
const hoverBar = shallowRef<Bar | null>(null);
const userInteracting = ref(false);

// Choreographed AI Agent timeline state
const typedCount = ref(999);
const completedSteps = ref(3);
const runningStep = ref(-1);
const summaryVisible = ref(true);

const chartHost = ref<HTMLDivElement>();
const chartMount = ref<HTMLDivElement>();

const activeMarket = computed(
  () => HERO_MARKETS.find((m) => m.id === activeId.value) ?? HERO_MARKETS[0]!,
);
const activeBars = computed(() => activeMarket.value.cachedBars);
const ssrPreview = computed(() => buildSsrPreview(activeBars.value, 64));
const displayBar = computed(() => hoverBar.value ?? activeBars.value.at(-1) ?? null);
const prevClose = computed(() => activeBars.value.at(-2)?.close ?? displayBar.value?.open ?? 0);

const barDelta = computed(() => {
  const b = displayBar.value;
  if (!b) return { diff: 0, pct: 0, up: true };
  const base = hoverBar.value ? b.open : prevClose.value || b.open;
  const diff = b.close - base;
  const pct = base ? (diff / base) * 100 : 0;
  return { diff, pct, up: diff >= 0 };
});

const bollReadout = computed(() => {
  const bars = activeBars.value;
  const win = bars.slice(-20);
  if (win.length === 0) return { up: "0.00", mid: "0.00", dn: "0.00" };
  const mean = win.reduce((s, b) => s + b.close, 0) / win.length;
  const sd = Math.sqrt(win.reduce((s, b) => s + (b.close - mean) ** 2, 0) / win.length);
  return {
    up: fmtPrice(mean + 2 * sd),
    mid: fmtPrice(mean),
    dn: fmtPrice(mean - 2 * sd),
  };
});

function fmtPrice(value: number): string {
  const digits = activeId.value === "BTCUSDT" ? 2 : 2;
  return new Intl.NumberFormat(intl.value, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function fmtCompact(value: number): string {
  return new Intl.NumberFormat(intl.value, {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

const scenario = computed(() => {
  const baseKey = `home.hero.stage.scenarios.${activeId.value}`;
  const rawSteps = tm(`${baseKey}.steps`) as unknown as StepMessage[];
  return {
    prompt: t(`${baseKey}.prompt`),
    summary: t(`${baseKey}.summary`),
    steps: rawSteps.map((s, idx) => ({
      label:
        idx === 0 && mainInd.value === "MA"
          ? rt(s.label).replace("BOLL (20, 2)", "MA (7, 25)")
          : rt(s.label),
      ms: rt(s.ms),
    })),
  };
});

const shownPrompt = computed(() => scenario.value.prompt.slice(0, typedCount.value));
const isAgentBusy = computed(
  () => runningStep.value >= 0 || typedCount.value < scenario.value.prompt.length,
);
const launchHref = computed(() => `${APP_PATH}?symbol=${encodeURIComponent(activeMarket.value.symbol)}`);

let chart: HeroChart | undefined;
let disposed = false;
let runToken = 0;
const timers = new Set<ReturnType<typeof setTimeout>>();
const cleanups: (() => void)[] = [];

function clearTimers() {
  for (const id of timers) clearTimeout(id);
  timers.clear();
}

function later(ms: number): Promise<boolean> {
  const token = runToken;
  return new Promise((resolve) => {
    const id = setTimeout(() => {
      timers.delete(id);
      resolve(!disposed && token === runToken);
    }, ms);
    timers.add(id);
  });
}

function showCompletedImmediate() {
  clearTimers();
  runToken++;
  typedCount.value = scenario.value.prompt.length;
  runningStep.value = -1;
  completedSteps.value = 3;
  summaryVisible.value = true;
  chart?.applyStageStep(3, mainInd.value);
}

async function playChoreography(autoLoop = true) {
  if (reducedMotion.value) {
    showCompletedImmediate();
    return;
  }
  clearTimers();
  const token = ++runToken;
  const fullText = scenario.value.prompt;

  // Reset chart to crisp raw candles so visitor watches AI build it layer by layer
  typedCount.value = 0;
  completedSteps.value = 0;
  runningStep.value = -1;
  summaryVisible.value = false;
  chart?.applyStageStep(0, mainInd.value);

  // Beat 0: Smooth natural typewriter reveal of user command
  const stride = Math.max(2, Math.ceil(fullText.length / 18));
  while (typedCount.value < fullText.length) {
    if (!(await later(36)) || token !== runToken) return;
    typedCount.value = Math.min(fullText.length, typedCount.value + stride);
  }
  if (!(await later(220)) || token !== runToken) return;

  // Beat 1: Add BOLL(20, 2) / MA(7, 25) on main pane
  runningStep.value = 0;
  if (!(await later(680)) || token !== runToken) return;
  runningStep.value = -1;
  completedSteps.value = 1;
  chart?.applyStageStep(1, mainInd.value);

  // Beat 2: Open MACD(12, 26, 9) sub-pane
  if (!(await later(200)) || token !== runToken) return;
  runningStep.value = 1;
  if (!(await later(720)) || token !== runToken) return;
  runningStep.value = -1;
  completedSteps.value = 2;
  chart?.applyStageStep(2, mainInd.value);

  // Beat 3: Draw swing trendline & horizontal resistance on main pane
  if (!(await later(200)) || token !== runToken) return;
  runningStep.value = 2;
  if (!(await later(680)) || token !== runToken) return;
  runningStep.value = -1;
  completedSteps.value = 3;
  chart?.applyStageStep(3, mainInd.value);

  // Beat 4: Reveal assistant conclusion
  if (!(await later(180)) || token !== runToken) return;
  summaryVisible.value = true;

  // Gentle ambient loop only when visitor is not actively hovering/drawing on the stage
  if (autoLoop) {
    if (!(await later(6800)) || token !== runToken) return;
    if (!userInteracting.value && activeTool.value === "cursor") {
      void playChoreography(true);
    }
  }
}

async function selectTab(id: HeroMarketId) {
  if (id === activeId.value) return;
  activeId.value = id;
  hoverBar.value = null;
  activeTool.value = "cursor";
  chart?.setDrawingTool("cursor");
  if (chart) {
    await chart.setMarket(id, activeBars.value);
    chart.fitVisibleBars(RANGE_BARS[activeRange.value]);
  }
  void playChoreography(false);
}

function selectRange(preset: RangePresetKey) {
  activeRange.value = preset;
  chart?.fitVisibleBars(RANGE_BARS[preset]);
}

function selectTool(tool: DrawingToolId) {
  userInteracting.value = true;
  if (isAgentBusy.value) showCompletedImmediate();
  activeTool.value = tool;
  chart?.setDrawingTool(tool);
}

function toggleMainIndicator() {
  mainInd.value = mainInd.value === "BOLL" ? "MA" : "BOLL";
  const stepToSync = Math.max(1, completedSteps.value);
  completedSteps.value = stepToSync;
  chart?.applyStageStep(stepToSync, mainInd.value);
}

function onClearDrawings() {
  chart?.clearDrawings();
  activeTool.value = "cursor";
  chart?.setDrawingTool("cursor");
}

function onUndo() {
  chart?.undoDrawing();
}

function onRedo() {
  chart?.redoDrawing();
}

function onPointer(event: PointerEvent) {
  if (!chartHost.value) return;
  const rect = chartHost.value.getBoundingClientRect();
  const x = event.clientX - rect.left;
  hoverBar.value = chart && x < (geometry.value?.width ?? 0) ? chart.barAt(x) : null;
}

function onPointerLeave() {
  hoverBar.value = null;
}

async function mountEngine() {
  const liveChart = await import("./hero/live-chart");
  if (disposed || !chartMount.value) return;
  chart = await liveChart.mountHeroChart(chartMount.value, {
    marketId: activeId.value,
    bars: activeBars.value,
    mode: mode.value,
    preset: "workstation",
  });
  if (disposed) {
    await chart.dispose();
    chart = undefined;
    return;
  }
  chart.fitVisibleBars(RANGE_BARS[activeRange.value]);
  cleanups.push(chart.onGeometry((next) => (geometry.value = next)));
  geometry.value = chart.geometry();
  chartShown.value = true;
  void playChoreography(true);
}

watch(
  mode,
  (next) => {
    chart?.setMode(next);
  },
  { flush: "post" },
);

watch(reducedMotion, (isReduced) => {
  if (isReduced) showCompletedImmediate();
});

onMounted(() => {
  if (reducedMotion.value) {
    typedCount.value = scenario.value.prompt.length;
    completedSteps.value = 3;
    summaryVisible.value = true;
  }
  requestAnimationFrame(() => {
    void mountEngine().catch(() => undefined);
  });
});

onBeforeUnmount(() => {
  disposed = true;
  clearTimers();
  for (const fn of cleanups) fn();
  void chart?.dispose();
});
</script>
<template>
  <div
    class="wb-stage-outer"
    role="region"
    :aria-label="t('home.hero.stage.regionLabel')"
    @pointerenter="userInteracting = true"
    @pointerleave="userInteracting = false"
  >
    <div class="wb-stage-corona" aria-hidden="true" />
    <div class="wb-stage-rim" aria-hidden="true" />

    <div class="wb-stage-bezel">
      <div class="wb-shell" :data-chart="chartShown ? 'shown' : 'ssr'">
        <!-- Row 1: Authentic KCQ WorkspaceTabBar with Official Circular Blue Emblem -->
        <div class="wb-tab-bar">
          <a
            class="wb-app-btn"
            :href="launchHref"
            :aria-label="t('home.hero.stage.newTab')"
          >
            <img :src="kcqMarkBlue" alt="" width="26" height="26" decoding="sync" />
          </a>

          <div class="wb-tab-list" role="tablist" :aria-label="t('home.hero.stage.tabsLabel')">
            <button
              v-for="item in HERO_MARKETS"
              :key="item.id"
              type="button"
              role="tab"
              class="wb-tab"
              :class="{ 'is-active': activeId === item.id }"
              :aria-selected="activeId === item.id"
              @click="selectTab(item.id)"
            >
              <img :src="item.logo" alt="" width="15" height="15" class="wb-tab-logo" />
              <span class="wb-tab-sym t-num">{{ item.symbol }}</span>
              <span class="wb-tab-sep" aria-hidden="true">·</span>
              <span class="wb-tab-name">{{ t(`home.chart.markets.${item.id}`) }}</span>
              <KcqIcon v-if="activeId === item.id" name="close" :size="11" class="wb-tab-close" />
            </button>

            <a class="wb-tab-add" :href="launchHref" :aria-label="t('home.hero.stage.newTab')">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                <path d="M8 3.2v9.6M3.2 8h9.6" />
              </svg>
            </a>
          </div>
        </div>

        <!-- Row 2: Authentic KCQ TopToolbar -->
        <div class="wb-top-toolbar">
          <div class="wb-toolbar-left">
            <button type="button" class="wb-tb-btn wb-tb-symbol" @click="playChoreography(false)">
              <img :src="activeMarket.logo" alt="" width="16" height="16" class="wb-tab-logo" />
              <span class="t-num wb-tb-sym-code">{{ activeMarket.symbol }}</span>
              <span class="wb-tb-dash">-</span>
              <span class="wb-tb-sym-name">{{ t(`home.chart.markets.${activeMarket.id}`) }}</span>
            </button>

            <a class="wb-tb-btn wb-hide-sm" :href="launchHref">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                <circle cx="8" cy="8" r="5.8" />
                <path d="M8 5.4v5.2M5.4 8h5.2" />
              </svg>
              <span>{{ t("home.hero.stage.compare") }}</span>
            </a>

            <span class="wb-tb-sep wb-hide-sm" aria-hidden="true" />

            <span class="wb-tb-static">{{ t("home.hero.stage.period") }} <i aria-hidden="true">▾</i></span>
            <span class="wb-tb-static wb-hide-md">
              {{ activeMarket.adjustment === "qfq" ? t("home.hero.stage.adjQfq") : t("home.hero.stage.adjNone") }}
              <i aria-hidden="true">▾</i>
            </span>
            <span class="wb-tb-static wb-hide-md">{{ t("home.hero.stage.candleSolid") }} <i aria-hidden="true">▾</i></span>

            <button
              type="button"
              class="wb-tb-btn wb-tb-ind"
              :data-on="completedSteps >= 1 || undefined"
              @click="toggleMainIndicator"
            >
              <span class="wb-fx" aria-hidden="true">fx</span>
              <span>{{ t("home.hero.stage.indicators") }}</span>
            </button>
          </div>

          <div class="wb-toolbar-right">
            <span class="wb-tb-static wb-hide-md">{{ t("home.hero.stage.layout") }}</span>
            <button
              type="button"
              class="wb-icon-btn wb-hide-sm"
              :aria-label="t('home.hero.stage.undo')"
              @click="onUndo"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 14 4 9l5-5" />
                <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
              </svg>
            </button>
            <button
              type="button"
              class="wb-icon-btn wb-hide-sm"
              :aria-label="t('home.hero.stage.redo')"
              @click="onRedo"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m15 14 5-5-5-5" />
                <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
              </svg>
            </button>
            <a
              class="wb-icon-btn"
              :href="launchHref"
              :aria-label="t('home.hero.stage.fullscreen')"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" />
              </svg>
            </a>
          </div>
        </div>

        <!-- Row 3: Authentic 4-Column KCQ Workbench Body -->
        <div class="wb-body">
          <!-- Column 1: Authentic Left Drawing Toolbar -->
          <div class="wb-left-rail" role="toolbar" aria-orientation="vertical" :aria-label="t('home.hero.stage.tools.cursor')">
            <div class="wb-left-top">
              <a class="wb-left-btn" :href="launchHref" :aria-label="t('home.hero.stage.newTab')">
                <KcqIcon name="code" :size="15" />
              </a>
              <button
                type="button"
                class="wb-left-btn"
                :class="{ 'is-selected': activeTool === 'cursor' }"
                :aria-label="t('home.hero.stage.tools.cursor')"
                :aria-pressed="activeTool === 'cursor'"
                @click="selectTool('cursor')"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M5.5 3.2 19 11.4l-6.1 1.7 3.3 6.2-2.4 1.3-3.3-6.2-5 4.3V3.2Z" />
                </svg>
              </button>
              <button
                type="button"
                class="wb-left-btn"
                :class="{ 'is-selected': activeTool === 'trend-line' }"
                :aria-label="t('home.hero.stage.tools.trend')"
                :aria-pressed="activeTool === 'trend-line'"
                @click="selectTool('trend-line')"
              >
                <KcqIcon name="trendline" :size="15" />
              </button>
              <button
                type="button"
                class="wb-left-btn"
                :class="{ 'is-selected': activeTool === 'horizontal-line' }"
                :aria-label="t('home.hero.stage.tools.hline')"
                :aria-pressed="activeTool === 'horizontal-line'"
                @click="selectTool('horizontal-line')"
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                  <path d="M2 8h12" />
                  <circle cx="8" cy="8" r="1.6" fill="currentColor" />
                </svg>
              </button>
              <button
                type="button"
                class="wb-left-btn"
                :class="{ 'is-selected': activeTool === 'fib-retracement' }"
                :aria-label="t('home.hero.stage.tools.fib')"
                :aria-pressed="activeTool === 'fib-retracement'"
                @click="selectTool('fib-retracement')"
              >
                <KcqIcon name="fib" :size="15" />
              </button>
              <span class="wb-left-divider" aria-hidden="true" />
              <button
                type="button"
                class="wb-left-btn"
                :aria-label="t('home.hero.stage.tools.clear')"
                @click="onClearDrawings"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                </svg>
              </button>
            </div>

            <div class="wb-left-bottom" aria-hidden="true">
              <span class="wb-left-btn is-muted"><KcqIcon name="github" :size="14" /></span>
              <span class="wb-left-btn is-muted wb-kbd-glyph">⌘</span>
            </div>
          </div>

          <!-- Column 2: REAL Interactive klinechart-core Canvas2D Chart + RangePresetBar -->
          <div class="wb-chart-col">
            <div class="wb-canvas-stage">
              <!-- Instant 0ms SSR Candlestick Layer (fades out smoothly once Canvas2D mounts) -->
              <div class="wb-ssr-layer" aria-hidden="true">
                <svg class="wb-ssr-svg" viewBox="0 0 900 320" preserveAspectRatio="none">
                  <g class="wb-ssr-grid">
                    <line x1="0" y1="64" x2="900" y2="64" />
                    <line x1="0" y1="128" x2="900" y2="128" />
                    <line x1="0" y1="192" x2="900" y2="192" />
                    <line x1="0" y1="256" x2="900" y2="256" />
                  </g>
                  <g
                    v-for="(c, idx) in ssrPreview.candles"
                    :key="idx"
                    :class="c.up ? 'wb-ssr-up' : 'wb-ssr-down'"
                  >
                    <line
                      :x1="(c.x + (ssrPreview.bodyW ?? 6) / 2).toFixed(2)"
                      :y1="c.wickY1"
                      :x2="(c.x + (ssrPreview.bodyW ?? 6) / 2).toFixed(2)"
                      :y2="c.wickY2"
                      stroke-width="1.2"
                    />
                    <rect :x="c.x" :y="c.bodyY" :width="ssrPreview.bodyW ?? 6" :height="c.bodyH" rx="0.6" />
                  </g>
                  <path
                    v-if="ssrPreview.maPath"
                    :d="ssrPreview.maPath"
                    fill="none"
                    stroke="#2962ff"
                    stroke-width="1.6"
                  />
                </svg>
              </div>

              <!-- Real KCQ Headless ChartController Mount -->
              <div
                ref="chartHost"
                class="wb-engine-host"
                @pointermove="onPointer"
                @pointerleave="onPointerLeave"
              >
                <div ref="chartMount" class="wb-engine-mount" />

                <!-- SSR-only fallback legend before klinechart-core's native Canvas2D legend mounts -->
                <div v-if="displayBar && !chartShown" class="wb-chart-legend t-num" aria-hidden="true">
                  <div class="wb-legend-ohlc">
                    <span class="wb-leg-date">{{ tradingDate(displayBar.timestamp, activeMarket.timezone) }}</span>
                    <span><i>O</i> <b :data-up="barDelta.up || undefined">{{ fmtPrice(displayBar.open) }}</b></span>
                    <span><i>H</i> <b :data-up="barDelta.up || undefined">{{ fmtPrice(displayBar.high) }}</b></span>
                    <span><i>L</i> <b :data-up="barDelta.up || undefined">{{ fmtPrice(displayBar.low) }}</b></span>
                    <span><i>C</i> <b :data-up="barDelta.up || undefined">{{ fmtPrice(displayBar.close) }}</b></span>
                    <span class="wb-leg-chg" :data-up="barDelta.up || undefined">
                      {{ barDelta.diff >= 0 ? "+" : "" }}{{ fmtPrice(barDelta.diff) }}
                      ({{ barDelta.pct >= 0 ? "+" : "" }}{{ barDelta.pct.toFixed(2) }}%)
                    </span>
                    <span class="wb-hide-sm"><i>Vol</i> {{ fmtCompact(displayBar.volume) }}</span>
                  </div>
                  <div class="wb-legend-ind" :data-visible="completedSteps >= 1 || undefined">
                    <template v-if="mainInd === 'BOLL'">
                      <span class="wb-ind-name">BOLL (20, 2)</span>
                      <span class="wb-boll-up">UP {{ bollReadout.up }}</span>
                      <span class="wb-boll-mid">MID {{ bollReadout.mid }}</span>
                      <span class="wb-boll-dn">DN {{ bollReadout.dn }}</span>
                    </template>
                    <template v-else>
                      <span class="wb-ind-name">MA (7, 25)</span>
                      <span class="wb-boll-mid">MA7</span>
                      <span class="wb-boll-dn">MA25</span>
                    </template>
                    <span v-if="completedSteps >= 2" class="wb-macd-badge">· MACD (12, 26, 9)</span>
                  </div>
                </div>

                <span class="wb-watermark" aria-hidden="true" translate="no">KLineChartQuant</span>
              </div>

              <HeroTimeAxis
                class="wb-time-axis"
                :geometry="geometry"
                :locale="intl"
                :time-zone="activeMarket.timezone"
              />
            </div>

            <!-- Authentic KCQ Bottom RangePresetBar -->
            <div class="wb-range-bar">
              <div class="wb-range-presets" role="group" :aria-label="t('home.summary.rangeLabel')">
                <button
                  v-for="r in (['1M', '3M', '6M', '1Y', 'ALL'] as const)"
                  :key="r"
                  type="button"
                  class="wb-range-btn t-num"
                  :class="{ 'is-active': activeRange === r }"
                  :aria-pressed="activeRange === r"
                  @click="selectRange(r)"
                >
                  {{ r }}
                </button>
              </div>
              <span class="wb-range-tz t-num wb-hide-sm" translate="no">{{ activeMarket.timezone }}</span>
            </div>
          </div>

          <!-- Column 3: Authentic KCQ AgentWorkspace with Choreographed Live Motion -->
          <aside class="wb-agent-panel">
            <div class="wb-agent-header">
              <span class="wb-agent-menu-ico" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                  <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
                </svg>
              </span>
              <div class="wb-agent-header-actions">
                <button
                  type="button"
                  class="wb-agent-replay-pill"
                  @click="playChoreography(false)"
                >
                  <KcqIcon name="replay" :size="12" />
                  <span>{{ t("home.hero.stage.replayAction") }}</span>
                </button>
                <a class="wb-icon-btn" :href="launchHref" :aria-label="t('home.hero.stage.newTab')">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                    <path d="M8 3.2v9.6M3.2 8h9.6" />
                  </svg>
                </a>
              </div>
            </div>

            <!-- Choreographed Agent Timeline -->
            <div class="wb-agent-timeline" aria-live="polite">
              <!-- User Prompt Bubble with Live Typewriter Motion -->
              <div class="wb-user-bubble">
                <span>{{ shownPrompt }}</span>
                <span v-if="typedCount < scenario.prompt.length" class="wb-caret" aria-hidden="true" />
              </div>

              <!-- Authentic KCQ Disclosure Tool Call Rows -->
              <div class="wb-tool-rows">
                <div
                  v-for="(step, idx) in scenario.steps"
                  :key="idx"
                  class="wb-tool-row"
                  :data-state="
                    idx < completedSteps ? 'done' : idx === runningStep ? 'running' : 'queued'
                  "
                >
                  <span class="wb-tool-icon" aria-hidden="true">
                    <span v-if="idx === runningStep" class="wb-spinner" />
                    <KcqIcon v-else-if="idx < completedSteps" name="check" :size="12" />
                    <span v-else class="wb-queued-dot" />
                  </span>
                  <span class="wb-tool-label" :class="{ 'is-shimmer': idx === runningStep }">
                    {{ step.label }}
                  </span>
                  <span v-if="idx < completedSteps" class="wb-tool-ms t-num">{{ step.ms }}</span>
                  <svg class="wb-tool-chevron" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m6 4 4 4-4 4" />
                  </svg>
                </div>
              </div>

              <!-- Assistant Streaming Conclusion -->
              <p class="wb-assistant-reply" :data-shown="summaryVisible || undefined">
                {{ scenario.summary }}
              </p>
            </div>

            <!-- Authentic KCQ AgentContextBar + AgentComposer -->
            <div class="wb-agent-bottom">
              <div class="wb-context-bar">
                <span class="wb-context-chip">
                  <span class="t-num">{{ activeMarket.symbol }}</span>
                  <span>-</span>
                  <span>{{ t(`home.chart.markets.${activeMarket.id}`) }}</span>
                </span>
                <button
                  type="button"
                  class="wb-context-action"
                  @click="toggleMainIndicator"
                >
                  {{ t("home.hero.stage.toggleMaAction") }}
                </button>
              </div>

              <a class="wb-composer" :href="launchHref">
                <span class="wb-composer-placeholder">
                  {{ isAgentBusy ? t("home.hero.stage.agentRunning") : t("home.hero.stage.composerPlaceholder") }}
                </span>
                <div class="wb-composer-footer">
                  <span class="wb-composer-select" translate="no">
                    Nebutra <i aria-hidden="true">▾</i>
                  </span>
                  <div class="wb-composer-right">
                    <span class="wb-composer-select" translate="no">
                      <span class="wb-mode-dot" aria-hidden="true" />
                      Build <i aria-hidden="true">▾</i>
                    </span>
                    <span class="wb-composer-send" :data-busy="isAgentBusy || undefined" aria-hidden="true">
                      <span v-if="isAgentBusy" class="wb-stop-sq" />
                      <svg v-else width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
                      </svg>
                    </span>
                  </div>
                </div>
              </a>
            </div>
          </aside>

          <!-- Column 4: Authentic Outermost Right Sidebar Icon Rail -->
          <div class="wb-right-rail" aria-hidden="true">
            <span class="wb-right-ico is-active"><KcqIcon name="spark" :size="15" /></span>
            <span class="wb-right-ico"><KcqIcon name="bell" :size="15" /></span>
            <span class="wb-right-ico">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
                <path d="M4 2.5h8v11L8 10.7 4 13.5v-11Z" />
              </svg>
            </span>
            <span class="wb-right-ico"><KcqIcon name="grid" :size="14" /></span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.wb-stage-outer {
  --wb-tabbar-bg: #111216;
  --wb-surface: #18191e;
  --wb-chart-bg: #13151a;
  --wb-agent-bg: #16171c;
  --wb-raised: #202229;
  --wb-border: rgba(255, 255, 255, 0.085);
  --wb-text: #eef0f6;
  --wb-muted: #8b90a0;
  --wb-inverse-bg: #f3f4f8;
  --wb-inverse-fg: #111318;
  position: relative;
  min-width: 0;
}

:root[data-theme="light"] .wb-stage-outer {
  --wb-tabbar-bg: #eceff4;
  --wb-surface: #ffffff;
  --wb-chart-bg: #ffffff;
  --wb-agent-bg: #f8f9fc;
  --wb-raised: #f1f4f9;
  --wb-border: rgba(15, 23, 42, 0.09);
  --wb-text: #0f172a;
  --wb-muted: #64748b;
  --wb-inverse-bg: #0f172a;
  --wb-inverse-fg: #ffffff;
}

/* Cosmic horizon corona & 1px specular rim catchlight */
.wb-stage-corona {
  position: absolute;
  inset: -48px 4% auto;
  height: 210px;
  pointer-events: none;
  background: radial-gradient(
    58% 136px at 50% 28%,
    rgba(41, 98, 255, 0.5) 0%,
    rgba(124, 77, 255, 0.32) 46%,
    rgba(213, 0, 249, 0.14) 74%,
    transparent 100%
  );
  filter: blur(26px);
}
:root[data-theme="light"] .wb-stage-corona {
  opacity: 0.28;
}
.wb-stage-rim {
  position: absolute;
  top: -1px;
  left: 8%;
  right: 8%;
  height: 2px;
  z-index: 2;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(66, 133, 255, 0.72) 26%,
    rgba(255, 255, 255, 0.94) 50%,
    rgba(196, 92, 255, 0.76) 74%,
    transparent 100%
  );
}
:root[data-theme="light"] .wb-stage-rim {
  opacity: 0.42;
}

/* Concentric Titanium Hardware Bezel: R_outer = 22px, Padding = 8px -> R_inner = 14px */
.wb-stage-bezel {
  position: relative;
  z-index: 1;
  padding: 8px;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(17, 18, 22, 0.9) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 -8px 64px rgba(41, 98, 255, 0.18),
    0 36px 108px rgba(0, 0, 0, 0.8);
}
:root[data-theme="light"] .wb-stage-bezel {
  border-color: rgba(15, 23, 42, 0.12);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(226, 232, 240, 0.8) 100%);
  box-shadow:
    inset 0 1px 0 #ffffff,
    0 28px 80px rgba(15, 23, 42, 0.12);
}

.wb-shell {
  border-radius: 14px;
  border: 1px solid var(--wb-border);
  background: var(--wb-surface);
  color: var(--wb-text);
  overflow: hidden;
  min-width: 0;
}

/* Row 1: Authentic WorkspaceTabBar */
.wb-tab-bar {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  min-height: 38px;
  padding: 5px 10px 0;
  background: var(--wb-tabbar-bg);
  border-bottom: 1px solid var(--wb-border);
  min-width: 0;
}
.wb-app-btn {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  margin-bottom: 4px;
  border-radius: 999px;
  text-decoration: none;
  transition: transform var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.wb-app-btn img {
  display: block;
  width: 26px;
  height: 26px;
  border-radius: 999px;
}
@media (hover: hover) and (pointer: fine) {
  .wb-app-btn:hover {
    transform: scale(1.05);
  }
}

.wb-tab-list {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}
.wb-tab-list::-webkit-scrollbar {
  display: none;
}
.wb-tab {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-bottom: 0;
  border-radius: 8px 8px 0 0;
  background: transparent;
  color: var(--wb-muted);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.wb-tab.is-active {
  position: relative;
  margin-bottom: -1px;
  padding-bottom: 1px;
  background: var(--wb-surface);
  border-color: var(--wb-border);
  color: var(--wb-text);
  font-weight: 500;
}
@media (hover: hover) and (pointer: fine) {
  .wb-tab:not(.is-active):hover {
    background: var(--wb-raised);
    color: var(--wb-text);
  }
}
.wb-tab-logo {
  flex: none;
  border-radius: 999px;
}
.wb-tab-sym {
  font-weight: 600;
}
.wb-tab-sep,
.wb-tab-close {
  opacity: 0.65;
}
.wb-tab-add {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin: 0 0 3px 2px;
  border-radius: 6px;
  color: var(--wb-muted);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .wb-tab-add:hover {
    background: var(--wb-raised);
    color: var(--wb-text);
  }
}

/* Row 2: Authentic TopToolbar */
.wb-top-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 38px;
  padding: 0 10px;
  background: var(--wb-surface);
  border-bottom: 1px solid var(--wb-border);
  font-size: 12.5px;
  min-width: 0;
}
.wb-toolbar-left,
.wb-toolbar-right {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.wb-toolbar-left {
  overflow-x: auto;
  scrollbar-width: none;
}
.wb-toolbar-left::-webkit-scrollbar {
  display: none;
}
.wb-tb-btn,
.wb-tb-static {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--wb-text);
  font-size: 12.5px;
  text-decoration: none;
  white-space: nowrap;
}
.wb-tb-btn {
  cursor: pointer;
  transition: background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.wb-tb-static {
  color: var(--wb-muted);
}
.wb-tb-static i {
  font-style: normal;
  font-size: 10px;
  opacity: 0.7;
}
.wb-tb-sym-code {
  font-weight: 600;
}
.wb-tb-dash {
  color: var(--wb-muted);
}
.wb-tb-ind[data-on] {
  background: rgba(41, 98, 255, 0.14);
  color: #5b8cff;
}
:root[data-theme="light"] .wb-tb-ind[data-on] {
  color: #2962ff;
}
.wb-fx {
  font-family: Georgia, serif;
  font-style: italic;
  font-weight: 700;
}
.wb-tb-sep {
  width: 1px;
  height: 16px;
  margin-inline: 2px;
  background: var(--wb-border);
  flex: none;
}
.wb-icon-btn {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--wb-muted);
  cursor: pointer;
  text-decoration: none;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .wb-tb-btn:hover,
  .wb-icon-btn:hover {
    background: var(--wb-raised);
    color: var(--wb-text);
    text-decoration: none;
  }
}

/* Row 3: 4-Column KCQ Workbench Body — full 16:10 desktop terminal proportion (~760px total frame)
   so candlesticks stay tall & athletic and the lower half naturally crosses the 900px viewport fold. */
.wb-body {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) 328px 36px;
  height: clamp(620px, 52vw, 684px);
  min-height: 620px;
  min-width: 0;
}

/* Column 1: LeftToolbar */
.wb-left-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  background: var(--wb-surface);
  border-right: 1px solid var(--wb-border);
}
.wb-left-top,
.wb-left-bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.wb-left-btn {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--wb-muted);
  cursor: pointer;
  text-decoration: none;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
/* Canonical KCQ inverse-filled active tool button */
.wb-left-btn.is-selected {
  background: var(--wb-inverse-bg);
  color: var(--wb-inverse-fg);
}
.wb-left-btn.is-muted {
  cursor: default;
  opacity: 0.72;
}
.wb-kbd-glyph {
  font-family: var(--kcq-font-mono);
  font-size: 13px;
}
.wb-left-divider {
  width: 18px;
  height: 1px;
  margin-block: 3px;
  background: var(--wb-border);
}
@media (hover: hover) and (pointer: fine) {
  .wb-left-btn:not(.is-selected):not(.is-muted):hover {
    background: var(--wb-raised);
    color: var(--wb-text);
  }
}

/* Column 2: Real Interactive Chart Column */
.wb-chart-col {
  display: grid;
  grid-template-rows: minmax(0, 1fr) 30px;
  min-width: 0;
  background: var(--wb-chart-bg);
  border-right: 1px solid var(--wb-border);
}
.wb-canvas-stage {
  position: relative;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  min-height: 560px;
  min-width: 0;
}
.wb-ssr-layer {
  grid-row: 1;
  grid-column: 1;
  position: relative;
  z-index: 1;
  pointer-events: none;
  transition: opacity 200ms ease-out;
}
.wb-shell[data-chart="shown"] .wb-ssr-layer {
  opacity: 0;
}
.wb-ssr-svg {
  width: 100%;
  height: 100%;
  min-height: 540px;
  display: block;
}
.wb-ssr-grid line {
  stroke: var(--wb-border);
  stroke-width: 1;
}
.wb-ssr-up line,
.wb-ssr-up rect {
  stroke: #089981;
  fill: #089981;
}
.wb-ssr-down line,
.wb-ssr-down rect {
  stroke: #f23645;
  fill: #f23645;
}

.wb-engine-host {
  grid-row: 1;
  grid-column: 1;
  position: relative;
  z-index: 2;
  min-height: 540px;
  min-width: 0;
}
.wb-engine-mount {
  position: absolute;
  inset: 0;
}
.wb-engine-mount :deep(.hero-engine-scroller) {
  position: absolute;
  inset: 0 72px 0 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}
.wb-engine-mount :deep(.hero-engine-scroller::-webkit-scrollbar) {
  display: none;
}
.wb-engine-mount :deep(.scroll-content) {
  position: relative;
  height: 100%;
}
.wb-engine-mount :deep(.hero-engine-canvas) {
  position: sticky;
  left: 0;
  width: 100%;
  height: 100%;
}
.wb-engine-mount :deep(.hero-engine-price-axis) {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 72px;
  border-left: 1px solid var(--wb-border);
}

/* Authentic KCQ Top-Left Legend */
.wb-chart-legend {
  position: absolute;
  top: 8px;
  left: 10px;
  right: 80px;
  z-index: 4;
  display: grid;
  gap: 3px;
  width: fit-content;
  max-width: calc(100% - 88px);
  pointer-events: none;
  font-size: 11.5px;
}
.wb-legend-ohlc,
.wb-legend-ind {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 2px 6px;
  border-radius: 5px;
  background: color-mix(in oklab, var(--wb-chart-bg) 82%, transparent);
}
.wb-legend-ohlc i {
  font-style: normal;
  color: var(--wb-muted);
}
.wb-legend-ohlc b {
  font-weight: 500;
  color: #f23645;
}
.wb-legend-ohlc b[data-up],
.wb-leg-chg[data-up] {
  color: #089981;
}
.wb-leg-chg {
  font-weight: 500;
  color: #f23645;
}
.wb-leg-date {
  color: var(--wb-muted);
}
.wb-legend-ind {
  opacity: 0;
  transform: translateY(-3px);
  transition:
    opacity var(--klc-motion-dur-base) var(--klc-motion-ease-out),
    transform var(--klc-motion-dur-base) var(--klc-motion-ease-out);
}
.wb-legend-ind[data-visible] {
  opacity: 1;
  transform: translateY(0);
}
.wb-ind-name {
  color: var(--wb-muted);
}
.wb-boll-up {
  color: #e57373;
}
.wb-boll-mid {
  color: #ffb74d;
}
.wb-boll-dn {
  color: #64b5f6;
}
.wb-macd-badge {
  color: #9575cd;
}

.wb-watermark {
  position: absolute;
  right: 84px;
  bottom: 10px;
  z-index: 3;
  pointer-events: none;
  font-family: var(--kcq-font-display);
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--wb-muted);
  opacity: 0.28;
}

.wb-time-axis {
  border-top: 1px solid var(--wb-border);
}

/* Bottom RangePresetBar */
.wb-range-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  background: var(--wb-surface);
  border-top: 1px solid var(--wb-border);
  font-size: 11.5px;
}
.wb-range-presets {
  display: flex;
  align-items: center;
  gap: 2px;
}
.wb-range-btn {
  height: 22px;
  padding: 0 7px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--wb-muted);
  font-size: 11.5px;
  cursor: pointer;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.wb-range-btn.is-active {
  background: rgba(41, 98, 255, 0.15);
  color: #5b8cff;
  font-weight: 600;
}
:root[data-theme="light"] .wb-range-btn.is-active {
  color: #2962ff;
}
@media (hover: hover) and (pointer: fine) {
  .wb-range-btn:not(.is-active):hover {
    background: var(--wb-raised);
    color: var(--wb-text);
  }
}
.wb-range-tz {
  color: var(--wb-muted);
  font-size: 11px;
}

/* Column 3: Authentic KCQ AgentWorkspace */
.wb-agent-panel {
  display: grid;
  grid-template-rows: 36px minmax(0, 1fr) auto;
  background: var(--wb-agent-bg);
  border-right: 1px solid var(--wb-border);
  min-width: 0;
}
.wb-agent-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  border-bottom: 1px solid var(--wb-border);
  color: var(--wb-muted);
}
.wb-agent-header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.wb-agent-replay-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--wb-border);
  border-radius: 6px;
  background: var(--wb-raised);
  color: var(--wb-text);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .wb-agent-replay-pill:hover {
    border-color: #3b82f6;
  }
}

.wb-agent-timeline {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  min-width: 0;
  overflow-y: auto;
}
.wb-user-bubble {
  align-self: flex-end;
  max-width: 94%;
  min-height: 40px;
  padding: 8px 11px;
  border-radius: 12px 12px 4px 12px;
  background: var(--wb-raised);
  border: 1px solid var(--wb-border);
  color: var(--wb-text);
  font-size: 12.5px;
  line-height: 1.48;
}
.wb-caret {
  display: inline-block;
  width: 1.5px;
  height: 1em;
  margin-left: 2px;
  vertical-align: text-bottom;
  background: #3b82f6;
  animation: wb-blink 850ms steps(2) infinite;
}
@keyframes wb-blink {
  50% {
    opacity: 0;
  }
}

/* Authentic KCQ Disclosure Tool Call Rows */
.wb-tool-rows {
  display: grid;
  gap: 5px;
  padding-left: 2px;
}
.wb-tool-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 26px;
  padding: 3px 6px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--wb-muted);
  opacity: 0.45;
  transform: translateY(2px);
  transition:
    opacity var(--klc-motion-dur-base) var(--klc-motion-ease-out),
    transform var(--klc-motion-dur-base) var(--klc-motion-ease-out),
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.wb-tool-row[data-state="running"],
.wb-tool-row[data-state="done"] {
  opacity: 1;
  transform: translateY(0);
}
.wb-tool-row[data-state="running"] {
  background: rgba(41, 98, 255, 0.09);
  color: var(--wb-text);
}
.wb-tool-row[data-state="done"] {
  color: var(--wb-text);
}
.wb-tool-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
}
.wb-tool-row[data-state="done"] .wb-tool-icon {
  color: #089981;
}
.wb-queued-dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--wb-muted);
  opacity: 0.5;
}
.wb-spinner {
  width: 12px;
  height: 12px;
  border: 1.6px solid #3b82f6;
  border-top-color: transparent;
  border-radius: 999px;
  animation: wb-spin 760ms linear infinite;
}
@keyframes wb-spin {
  to {
    transform: rotate(360deg);
  }
}
.wb-tool-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wb-tool-label.is-shimmer {
  color: #60a5fa;
}
.wb-tool-ms {
  flex: none;
  font-size: 11px;
  color: var(--wb-muted);
}
.wb-tool-chevron {
  flex: none;
  opacity: 0.55;
}

.wb-assistant-reply {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.56;
  color: var(--wb-muted);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity var(--klc-motion-dur-base) var(--klc-motion-ease-out),
    transform var(--klc-motion-dur-base) var(--klc-motion-ease-out);
}
.wb-assistant-reply[data-shown] {
  opacity: 1;
  transform: translateY(0);
}

/* Authentic KCQ AgentContextBar + AgentComposer */
.wb-agent-bottom {
  display: grid;
  gap: 6px;
  padding: 8px 10px 10px;
  border-top: 1px solid var(--wb-border);
}
.wb-context-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.wb-context-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--wb-border);
  background: var(--wb-raised);
  color: var(--wb-text);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wb-context-action {
  flex: none;
  height: 22px;
  padding: 0 7px;
  border: 1px solid var(--wb-border);
  border-radius: 6px;
  background: transparent;
  color: var(--wb-muted);
  font-size: 11px;
  cursor: pointer;
  transition:
    border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .wb-context-action:hover {
    border-color: #3b82f6;
    color: var(--wb-text);
  }
}

.wb-composer {
  display: grid;
  gap: 14px;
  padding: 9px 10px 8px;
  border-radius: 10px;
  border: 1px solid var(--wb-border);
  background: var(--wb-raised);
  color: var(--wb-text);
  text-decoration: none;
  transition: border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .wb-composer:hover {
    border-color: rgba(91, 140, 255, 0.55);
    text-decoration: none;
  }
}
.wb-composer-placeholder {
  font-size: 12px;
  color: var(--wb-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wb-composer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--wb-muted);
}
.wb-composer-select {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.wb-composer-select i {
  font-style: normal;
  font-size: 10px;
}
.wb-composer-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.wb-mode-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #089981;
}
.wb-composer-send {
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: var(--wb-surface);
  border: 1px solid var(--wb-border);
  color: var(--wb-muted);
}
.wb-composer-send[data-busy] {
  background: rgba(41, 98, 255, 0.18);
  border-color: rgba(59, 130, 246, 0.5);
  color: #60a5fa;
}
.wb-stop-sq {
  width: 7px;
  height: 7px;
  border-radius: 1.5px;
  background: currentColor;
}

/* Column 4: Outermost Right Sidebar Rail */
.wb-right-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 0;
  background: var(--wb-surface);
}
.wb-right-ico {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  color: var(--wb-muted);
}
.wb-right-ico.is-active {
  background: var(--wb-raised);
  color: var(--wb-text);
}

/* Responsive Breakpoints down to 320px */
@media (max-width: 1079px) {
  .wb-body {
    grid-template-columns: 38px minmax(0, 1fr) 290px;
  }
  .wb-right-rail,
  .wb-hide-md {
    display: none;
  }
  .wb-agent-panel {
    border-right: 0;
  }
}
@media (max-width: 819px) {
  .wb-body {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
    min-height: 0;
  }
  .wb-left-rail,
  .wb-tab-name,
  .wb-tab-sep {
    display: none;
  }
  .wb-chart-col {
    border-right: 0;
    border-bottom: 1px solid var(--wb-border);
  }
  .wb-canvas-stage,
  .wb-engine-host,
  .wb-ssr-svg {
    min-height: 340px;
  }
}
@media (max-width: 639px) {
  .wb-stage-bezel {
    padding: 4px;
    border-radius: 16px;
  }
  .wb-shell {
    border-radius: 12px;
  }
  .wb-hide-sm {
    display: none;
  }
  .wb-canvas-stage,
  .wb-engine-host,
  .wb-ssr-svg {
    min-height: 290px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wb-caret,
  .wb-spinner {
    animation: none;
  }
  .wb-ssr-layer,
  .wb-legend-ind,
  .wb-tool-row,
  .wb-assistant-reply {
    transition: none;
  }
}
</style>
