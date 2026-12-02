<!--
  TradingView-style Market Summary + Instant Superchart:
  - Four flagship multi-market capsules (`600519`, `BTCUSDT`, `AAPL`, `NVDA`) with bundled vector
    brand logos, tabular-nums quotes, percent-change pills, and 24-bar sparklines.
  - Zero-wait first paint: prerendered HTML ships a deterministic 76-bar candlestick + MA20 SVG
    (`buildSsrPreview`), upgraded immediately on mount (`requestAnimationFrame`) to the real
    interactive KCQ headless chart engine (`live-chart.ts`) with live background refresh.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import { useI18n } from "vue-i18n";
import KcqIcon from "../../components/kcq-icon.vue";
import { APP_PATH } from "../../routes";
import { useMarketFeed } from "../../state/use-market-feed";
import { usePublicLocale } from "../../state/use-public-locale";
import { useTheme } from "../../state/use-theme";
import {
  type Bar,
  buildSsrPreview,
  HERO_MARKETS,
  type HeroMarketId,
  sparklinePoints,
  tradingDate,
} from "./bars";
import HeroTimeAxis from "./hero-time-axis.vue";
import type { ChartGeometry, HeroChart } from "./live-chart";

const { t } = useI18n();
const { locale, intl } = usePublicLocale();
const { mode } = useTheme();
const feed = useMarketFeed();
const summaryId = useId();

const chartShown = ref(false);
const geometry = shallowRef<ChartGeometry | null>(null);
const hover = shallowRef<Bar | null>(null);

const chartHost = ref<HTMLDivElement>();
const chartMount = ref<HTMLDivElement>();
const capsuleRefs = ref<HTMLButtonElement[]>([]);

const activeMarket = feed.activeMarket;
const ssrPreview = computed(() => buildSsrPreview(feed.bars.value));
const activeBar = computed(() => hover.value ?? feed.bars.value.at(-1) ?? null);
const activeChangePct = computed(() => {
  const bar = activeBar.value;
  if (!bar || !bar.open) return 0;
  if (!hover.value && feed.quote.value) return feed.quote.value.changePercent;
  return ((bar.close - bar.open) / bar.open) * 100;
});

const price = (value: number) =>
  new Intl.NumberFormat(intl.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    value,
  );
const signedPct = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
const compact = (value: number) =>
  new Intl.NumberFormat(intl.value, { notation: "compact", maximumFractionDigits: 2 }).format(
    value,
  );

const statusKey = computed(() =>
  feed.status.value === "idle" ? "connecting" : feed.status.value,
);
const statusNote = computed(() =>
  feed.status.value === "live"
    ? t("home.chart.liveNote")
    : t(
        feed.status.value === "delayed" ? "home.chart.delayedNote" : "home.chart.connectingNote",
        { date: feed.quote.value?.date ?? "" },
      ),
);

function marketName(id: HeroMarketId): string {
  return t(`home.chart.markets.${id}`);
}

let chart: HeroChart | undefined;
let disposed = false;
const cleanups: (() => void)[] = [];

async function mountEngine() {
  const liveChart = await import("./live-chart");
  if (disposed || !chartMount.value) return;
  chart = await liveChart.mountHeroChart(chartMount.value, {
    bars: feed.bars.value,
    mode: mode.value,
  });
  if (disposed) {
    await chart.dispose();
    chart = undefined;
    return;
  }
  cleanups.push(chart.onGeometry((next) => (geometry.value = next)));
  geometry.value = chart.geometry();
  chartShown.value = true;
}

watch(feed.bars, (bars) => {
  hover.value = null;
  chart?.setBars(bars);
});

watch(
  mode,
  (next) => {
    chart?.setMode(next);
  },
  { flush: "post" },
);

function onCapsuleSelect(id: HeroMarketId) {
  feed.selectMarket(id);
}

function onCapsuleKey(event: KeyboardEvent) {
  const idx = HERO_MARKETS.findIndex((item) => item.id === feed.activeId.value);
  const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? HERO_MARKETS.length - 1
        : delta
          ? (idx + delta + HERO_MARKETS.length) % HERO_MARKETS.length
          : -1;
  if (next < 0) return;
  event.preventDefault();
  const target = HERO_MARKETS[next];
  if (!target) return;
  feed.selectMarket(target.id);
  capsuleRefs.value[next]?.focus();
}

function onPointer(event: PointerEvent) {
  if (!chartHost.value) return;
  const rect = chartHost.value.getBoundingClientRect();
  const x = event.clientX - rect.left;
  hover.value = chart && x < (geometry.value?.width ?? 0) ? chart.barAt(x) : null;
}

function onPointerLeave() {
  hover.value = null;
}

onMounted(() => {
  void feed.start();
  requestAnimationFrame(() => {
    void mountEngine().catch(() => undefined);
  });
});

onBeforeUnmount(() => {
  disposed = true;
  for (const cleanup of cleanups) cleanup();
  void chart?.dispose();
});
</script>
<template>
  <div class="hero-showcase">
    <div
      class="market-strip"
      role="tablist"
      :aria-label="t('home.chart.switcherLabel')"
      @keydown="onCapsuleKey"
    >
      <button
        v-for="item in HERO_MARKETS"
        :key="item.id"
        ref="capsuleRefs"
        type="button"
        role="tab"
        class="market-capsule"
        :aria-selected="feed.activeId.value === item.id"
        :tabindex="feed.activeId.value === item.id ? 0 : -1"
        @click="onCapsuleSelect(item.id)"
      >
        <span class="capsule-head">
          <span class="capsule-logo" aria-hidden="true">
            <img :src="item.logo" alt="" width="24" height="24" decoding="sync" />
          </span>
          <span class="capsule-meta">
            <span class="capsule-symbol-row">
              <span class="capsule-symbol t-num" translate="no">{{ item.symbol }}</span>
              <span class="capsule-exchange" translate="no">{{ item.exchange }}</span>
            </span>
            <span class="capsule-name">{{ marketName(item.id) }}</span>
          </span>
          <svg
            class="capsule-spark"
            viewBox="0 0 56 20"
            width="56"
            height="20"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
              :class="(feed.quotes.value[item.id]?.changePercent ?? 0) >= 0 ? 'is-up' : 'is-down'"
              :points="sparklinePoints(feed.seriesBySymbol[item.id])"
            />
          </svg>
        </span>
        <span class="capsule-quote t-num">
          <span class="capsule-price">{{ price(feed.quotes.value[item.id]?.last ?? 0) }}</span>
          <span
            class="capsule-delta"
            :data-trend="(feed.quotes.value[item.id]?.changePercent ?? 0) >= 0 ? 'up' : 'down'"
          >
            {{ signedPct(feed.quotes.value[item.id]?.changePercent ?? 0) }}
          </span>
        </span>
      </button>
    </div>

    <figure
      class="hero-chart product-frame"
      :data-status="feed.status.value"
      :data-chart="chartShown ? 'shown' : 'ssr'"
      :aria-label="t('home.chart.region', { name: marketName(activeMarket.id) })"
      :aria-describedby="summaryId"
    >
      <p :id="summaryId" class="visually-hidden">{{ t("home.chart.summary") }}</p>
      <header class="hero-chart-bar">
        <div class="hero-chart-instrument">
          <span class="toolbar-logo" aria-hidden="true">
            <img :src="activeMarket.logo" alt="" width="20" height="20" decoding="sync" />
          </span>
          <span class="toolbar-symbol t-num" translate="no">{{ activeMarket.symbol }}</span>
          <span class="toolbar-name">{{ marketName(activeMarket.id) }}</span>
          <span class="toolbar-pill t-num" translate="no">1D</span>
          <span class="toolbar-source" translate="no">{{ activeMarket.exchange }}</span>
          <span class="toolbar-indicator" translate="no">MA 7 · 25</span>
        </div>
        <div class="hero-chart-actions">
          <p class="hero-status" :data-status="statusKey" aria-live="polite">
            <span class="status-dot" aria-hidden="true" />
            <span>{{ t(`home.chart.${statusKey}`) }}</span>
            <span class="visually-hidden">{{ statusNote }}</span>
          </p>
          <a class="toolbar-launch" :href="APP_PATH">
            <span>{{ t("home.chart.openFull") }}</span>
            <KcqIcon class="button-arrow" name="arrow" :size="12" />
          </a>
        </div>
      </header>

      <div class="hero-chart-body">
        <!-- 0ms SSR candlestick + MA20 preview so first paint is immediately a crisp Superchart. -->
        <div class="hero-ssr-layer" aria-hidden="true">
          <svg
            class="hero-ssr-svg"
            viewBox="0 0 900 320"
            preserveAspectRatio="none"
          >
            <g class="ssr-grid">
              <line x1="0" y1="64" x2="900" y2="64" />
              <line x1="0" y1="128" x2="900" y2="128" />
              <line x1="0" y1="192" x2="900" y2="192" />
              <line x1="0" y1="256" x2="900" y2="256" />
              <line x1="180" y1="0" x2="180" y2="320" />
              <line x1="360" y1="0" x2="360" y2="320" />
              <line x1="540" y1="0" x2="540" y2="320" />
              <line x1="720" y1="0" x2="720" y2="320" />
            </g>
            <line
              class="ssr-last-line"
              x1="0"
              :y1="ssrPreview.lastY"
              x2="900"
              :y2="ssrPreview.lastY"
              stroke-dasharray="3 3"
            />
            <g
              v-for="(c, idx) in ssrPreview.candles"
              :key="idx"
              :class="c.up ? 'ssr-candle-up' : 'ssr-candle-down'"
            >
              <line
                :x1="(c.x + (ssrPreview.bodyW ?? 6) / 2).toFixed(2)"
                :y1="c.wickY1"
                :x2="(c.x + (ssrPreview.bodyW ?? 6) / 2).toFixed(2)"
                :y2="c.wickY2"
                stroke-width="1.2"
              />
              <rect
                :x="c.x"
                :y="c.bodyY"
                :width="ssrPreview.bodyW ?? 6"
                :height="c.bodyH"
                rx="0.6"
              />
            </g>
            <path
              v-if="ssrPreview.maPath"
              class="ssr-ma"
              :d="ssrPreview.maPath"
              fill="none"
              stroke-width="1.8"
            />
          </svg>
        </div>

        <div
          ref="chartHost"
          class="hero-chart-host"
          aria-hidden="true"
          @pointermove="onPointer"
          @pointerleave="onPointerLeave"
        >
          <div ref="chartMount" class="hero-chart-mount" />
          <HeroTimeAxis :geometry="geometry" :locale="locale" :time-zone="activeMarket.timezone" />
        </div>

        <p v-if="activeBar" class="hero-legend t-num" aria-hidden="true">
          <span class="legend-date">{{ tradingDate(activeBar.timestamp, activeMarket.timezone) }}</span>
          <span><abbr :title="t('home.chart.legend.open')">{{ t("home.chart.legend.o") }}</abbr> {{ price(activeBar.open) }}</span>
          <span><abbr :title="t('home.chart.legend.high')">{{ t("home.chart.legend.h") }}</abbr> {{ price(activeBar.high) }}</span>
          <span><abbr :title="t('home.chart.legend.low')">{{ t("home.chart.legend.l") }}</abbr> {{ price(activeBar.low) }}</span>
          <span><abbr :title="t('home.chart.legend.close')">{{ t("home.chart.legend.c") }}</abbr> {{ price(activeBar.close) }}</span>
          <span
            class="legend-change"
            :data-trend="activeChangePct >= 0 ? 'up' : 'down'"
          >{{ signedPct(activeChangePct) }}</span>
          <span class="legend-vol"><abbr :title="t('home.chart.legend.volume')">{{ t("home.chart.legend.v") }}</abbr> {{ compact(activeBar.volume) }}</span>
        </p>
        <p v-if="chartShown && !hover" class="hero-hint" aria-hidden="true">{{ t("home.chart.hint") }}</p>
      </div>

      <figcaption class="hero-chart-caption t-meta">
        <span>{{ t("home.chart.caption") }}</span>
        <span>{{ statusNote }}</span>
      </figcaption>
    </figure>
  </div>
</template>
<style scoped>
.hero-showcase {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--klc-space-12);
  width: 100%;
  min-width: 0;
}

/* TradingView Market Summary capsule strip */
.market-strip {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(13.5rem, 78%);
  gap: var(--klc-space-8);
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  padding-bottom: 2px;
}
.market-strip::-webkit-scrollbar {
  display: none;
}

.market-capsule {
  position: relative;
  display: grid;
  gap: var(--klc-space-8);
  min-width: 0;
  padding: var(--klc-space-12) var(--klc-space-16);
  border: 1px solid var(--kcq-rule);
  border-radius: var(--klc-radius-lg);
  background: var(--kcq-surface);
  background-clip: padding-box;
  color: var(--kcq-ink);
  text-align: left;
  cursor: pointer;
  outline-offset: -2px;
  transition-property: background-color, border-color, box-shadow, transform;
  transition-duration: var(--klc-motion-dur-fast);
  transition-timing-function: var(--klc-motion-ease-out);
}
.market-capsule:active {
  transform: scale(var(--kcq-press));
}
@media (hover: hover) and (pointer: fine) {
  .market-capsule:hover {
    background: var(--kcq-raised);
    border-color: var(--kcq-rule-strong);
  }
}
.market-capsule[aria-selected="true"] {
  background: var(--kcq-raised);
  border-color: var(--kcq-accent);
  box-shadow: inset 0 2px 0 0 var(--kcq-accent);
}

.capsule-head {
  display: flex;
  align-items: center;
  gap: var(--klc-space-8);
  min-width: 0;
}
.capsule-logo,
.toolbar-logo {
  display: inline-grid;
  flex: none;
  place-items: center;
  border-radius: var(--klc-radius-full);
  overflow: hidden;
  background: var(--kcq-control);
}
.capsule-logo {
  width: 28px;
  height: 28px;
}
.capsule-logo img,
.toolbar-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.capsule-meta {
  display: grid;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
.capsule-symbol-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.capsule-symbol {
  font-size: var(--klc-text-label-14-font-size);
  line-height: 1.2;
  font-weight: 600;
  color: var(--kcq-ink);
}
.capsule-exchange {
  flex: none;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--kcq-control);
  color: var(--kcq-ink-2);
  font-family: var(--kcq-font-mono);
  font-size: 10px;
  line-height: 1.4;
}
.capsule-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--klc-text-12-font-size);
  line-height: 1.3;
  color: var(--kcq-ink-2);
}
.capsule-spark {
  flex: none;
  overflow: visible;
}
.capsule-spark .is-up {
  stroke: var(--kcq-up);
}
.capsule-spark .is-down {
  stroke: var(--kcq-down);
}

.capsule-quote {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--klc-space-8);
}
.capsule-price {
  font-size: 16px;
  line-height: 1.25;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.capsule-delta {
  flex: none;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: var(--klc-text-12-font-size);
  line-height: 1.3;
  font-weight: 500;
}
.capsule-delta[data-trend="up"],
.legend-change[data-trend="up"] {
  color: var(--kcq-up);
}
.capsule-delta[data-trend="up"] {
  background: color-mix(in oklab, var(--kcq-up) 14%, transparent);
}
.capsule-delta[data-trend="down"],
.legend-change[data-trend="down"] {
  color: var(--kcq-down);
}
.capsule-delta[data-trend="down"] {
  background: color-mix(in oklab, var(--kcq-down) 14%, transparent);
}

@media (min-width: 640px) {
  .market-strip {
    grid-auto-flow: row;
    grid-auto-columns: unset;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    overflow-x: visible;
  }
}
@media (min-width: 1120px) {
  .market-strip {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

/* Superchart frame */
.hero-chart {
  background: var(--kcq-surface);
}
.hero-chart-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--klc-space-12);
  min-height: var(--klc-space-48);
  padding: var(--klc-space-8) var(--klc-space-12) var(--klc-space-8) var(--klc-space-16);
  border-bottom: 1px solid var(--kcq-rule);
  background: color-mix(in oklab, var(--kcq-surface) 92%, var(--kcq-page));
}
.hero-chart-instrument {
  display: flex;
  align-items: center;
  gap: var(--klc-space-8);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}
.toolbar-logo {
  width: 20px;
  height: 20px;
}
.toolbar-symbol {
  font-size: var(--klc-text-label-14-font-size);
  font-weight: 600;
  color: var(--kcq-ink);
}
.toolbar-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: var(--klc-text-label-14-font-size);
  color: var(--kcq-ink);
}
.toolbar-pill,
.toolbar-source,
.toolbar-indicator {
  flex: none;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 11px;
  line-height: 1.4;
}
.toolbar-pill {
  background: var(--kcq-accent-wash);
  color: var(--kcq-accent-text);
  font-weight: 600;
}
.toolbar-source {
  display: none;
  background: var(--kcq-control);
  color: var(--kcq-ink-2);
  font-family: var(--kcq-font-mono);
}
.toolbar-indicator {
  display: none;
  color: var(--kcq-accent-text);
  border: 1px solid color-mix(in oklab, var(--kcq-accent) 28%, transparent);
  font-family: var(--kcq-font-mono);
}
@media (min-width: 640px) {
  .toolbar-source,
  .toolbar-indicator {
    display: inline-flex;
  }
}

.hero-chart-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--klc-space-12);
}
.hero-status,
.hero-hint {
  font-size: var(--klc-text-12-font-size);
  line-height: var(--klc-text-12-line-height);
  color: var(--kcq-ink-2);
}
.hero-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.toolbar-launch {
  display: none;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border-radius: var(--klc-radius-sm);
  border: 1px solid color-mix(in oklab, var(--kcq-accent) 42%, var(--kcq-rule));
  background: var(--kcq-accent-wash);
  color: var(--kcq-accent-text);
  font-size: var(--klc-text-12-font-size);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}
@media (hover: hover) and (pointer: fine) {
  .toolbar-launch:hover {
    background: var(--kcq-accent);
    border-color: var(--kcq-accent);
    color: #ffffff;
    text-decoration: none;
  }
}
@media (min-width: 768px) {
  .toolbar-launch {
    display: inline-flex;
  }
}

.hero-chart-body {
  position: relative;
  height: clamp(21rem, 40vw, 33rem);
  overflow: hidden;
  background: var(--kcq-chart-ground);
}

.hero-ssr-layer,
.hero-chart-host {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.hero-ssr-layer {
  padding: 36px 68px 28px 12px;
  transition: opacity var(--klc-motion-dur-base) var(--klc-motion-ease-out);
}
.hero-ssr-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}
.ssr-grid line {
  stroke: var(--kcq-rule);
  stroke-width: 1;
}
.ssr-last-line {
  stroke: var(--kcq-accent);
  stroke-opacity: 0.45;
  stroke-width: 1;
}
.ssr-candle-up line,
.ssr-candle-up rect {
  stroke: var(--kcq-up);
  fill: var(--kcq-up);
}
.ssr-candle-down line,
.ssr-candle-down rect {
  stroke: var(--kcq-down);
  fill: var(--kcq-down);
}
.ssr-ma {
  stroke: var(--kcq-accent);
  stroke-opacity: 0.9;
}

.hero-chart-host {
  opacity: 0;
  touch-action: pan-y;
  transition: opacity var(--klc-motion-dur-base) var(--klc-motion-ease-out);
}
.hero-chart[data-chart="shown"] .hero-chart-host {
  opacity: 1;
}
.hero-chart[data-chart="shown"] .hero-ssr-layer {
  opacity: 0;
  pointer-events: none;
}

.hero-chart-mount {
  position: relative;
  width: 100%;
  height: 100%;
}
.hero-chart-mount :deep(.hero-engine-scroller) {
  position: absolute;
  inset: 0 0 var(--klc-space-24);
  overflow: hidden;
  scrollbar-width: none;
}
.hero-chart-mount :deep(.hero-engine-canvas) {
  position: sticky;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}
.hero-chart-mount :deep(.hero-engine-price-axis) {
  position: absolute;
  top: 0;
  right: 0;
  bottom: var(--klc-space-24);
  width: 72px;
  z-index: 2;
}
.hero-chart-mount :deep(.klc-legend-root) {
  display: none;
}

.hero-legend {
  position: absolute;
  top: var(--klc-space-8);
  left: var(--klc-space-12);
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  max-width: calc(100% - 88px);
  margin: 0;
  padding: 4px 10px;
  border-radius: var(--klc-radius-sm);
  border: 1px solid var(--kcq-rule);
  background: color-mix(in oklab, var(--kcq-surface) 88%, transparent);
  font-size: var(--klc-text-12-font-size);
  line-height: 1.4;
  color: var(--kcq-ink);
  pointer-events: none;
}
.hero-legend abbr {
  color: var(--kcq-ink-2);
  text-decoration: none;
  margin-right: 2px;
}
.legend-date {
  color: var(--kcq-ink-2);
}
.legend-vol {
  display: none;
}
@media (min-width: 640px) {
  .legend-vol {
    display: inline;
  }
}

.hero-hint {
  position: absolute;
  bottom: calc(var(--klc-space-24) + var(--klc-space-8));
  left: var(--klc-space-12);
  z-index: 2;
  margin: 0;
  pointer-events: none;
}
@media (hover: none) {
  .hero-hint {
    display: none;
  }
}

.hero-chart-caption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--klc-space-4) var(--klc-space-16);
  padding: var(--klc-space-12) var(--klc-space-16);
  border-top: 1px solid var(--kcq-rule);
  background: color-mix(in oklab, var(--kcq-surface) 92%, var(--kcq-page));
}
</style>
