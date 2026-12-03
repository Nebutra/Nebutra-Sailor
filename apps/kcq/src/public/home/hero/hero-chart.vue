<!--
  TradingView-style Market Summary (`市场摘要`):
  - Asymmetric 68% : 32% split (`tv-card` 24px radius, `#303030` / `#ebebeb` hairline).
  - Left 68% stage: 44px circular vector brand logo, monospace symbol badge, giant 32px tabular
    price + currency unit + % delta, 0ms SSR candlestick preview upgraded on mount to the real
    interactive KCQ headless chart engine (`live-chart.ts` with isolated `setPrimaryMarket`), and
    interactive `1M / 3M / 6M` range window pills.
  - Right 32% watchlist rail: category filter pills (`All / A-Shares / Crypto / US`), 36px circular
    brand logos, 24-bar sparklines, and right-aligned tabular quotes with instant click-to-switch.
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
  miniAreaChart,
  sparklinePoints,
  tradingDate,
} from "./bars";
import HeroTimeAxis from "./hero-time-axis.vue";
import type { ChartGeometry, HeroChart } from "./live-chart";

const { t } = useI18n();
const { intl } = usePublicLocale();
const { mode } = useTheme();
const feed = useMarketFeed();
const summaryId = useId();

type CategoryKey = "all" | "cn" | "crypto" | "us";
type RangeKey = "1M" | "3M" | "6M";
const RANGE_COUNTS: Record<RangeKey, number> = { "1M": 24, "3M": 64, "6M": 120 };
const CURRENCY_BY_MARKET: Record<HeroMarketId, string> = {
  "600519": "CNY",
  BTCUSDT: "USDT",
  AAPL: "USD",
  NVDA: "USD",
};

const category = ref<CategoryKey>("all");
const range = ref<RangeKey>("6M");
const chartShown = ref(false);
const geometry = shallowRef<ChartGeometry | null>(null);
const hover = shallowRef<Bar | null>(null);

const chartHost = ref<HTMLDivElement>();
const chartMount = ref<HTMLDivElement>();
const rowRefs = ref<HTMLButtonElement[]>([]);

const visibleMarkets = computed(() =>
  HERO_MARKETS.filter((item) => {
    if (category.value === "cn") return item.id === "600519";
    if (category.value === "crypto") return item.id === "BTCUSDT";
    if (category.value === "us") return item.id === "AAPL" || item.id === "NVDA";
    return true;
  }),
);

watch(category, () => {
  const first = visibleMarkets.value[0];
  if (first && !visibleMarkets.value.some((m) => m.id === feed.activeId.value)) {
    feed.selectMarket(first.id);
  }
});

const activeMarket = feed.activeMarket;
const activeCurrency = computed(() => CURRENCY_BY_MARKET[activeMarket.value.id]);
const windowedBars = computed(() => feed.bars.value.slice(-RANGE_COUNTS[range.value]));
const ssrPreview = computed(() => buildSsrPreview(windowedBars.value));
const activeBar = computed(() => hover.value ?? windowedBars.value.at(-1) ?? null);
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

function currencyOf(id: HeroMarketId): string {
  return CURRENCY_BY_MARKET[id];
}

const marketById = (id: HeroMarketId) => HERO_MARKETS.find((item) => item.id === id)!;

const cnPulse = computed(() => miniAreaChart(feed.seriesBySymbol["600519"]));
const cryptoPulse = computed(() => miniAreaChart(feed.seriesBySymbol.BTCUSDT));
const usTechPulse = computed(() => {
  const nvda = miniAreaChart(feed.seriesBySymbol.NVDA);
  const aapl = miniAreaChart(feed.seriesBySymbol.AAPL);
  const nvdaMag = Math.max(4, Math.abs(nvda.returnPct) + 10);
  const aaplMag = Math.max(4, Math.abs(aapl.returnPct) + 10);
  const nvdaShare = Math.round((nvdaMag / (nvdaMag + aaplMag)) * 100);
  return {
    nvda,
    aapl,
    nvdaShare,
    aaplShare: 100 - nvdaShare,
  };
});
const cnAreaGradId = `kcq-cn-pulse-${useId()}`;
const cryptoAreaGradId = `kcq-crypto-pulse-${useId()}`;

let chart: HeroChart | undefined;
let disposed = false;
const cleanups: (() => void)[] = [];

async function mountEngine() {
  const liveChart = await import("./live-chart");
  if (disposed || !chartMount.value) return;
  chart = await liveChart.mountHeroChart(chartMount.value, {
    marketId: feed.activeId.value,
    bars: windowedBars.value,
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

watch([feed.activeId, windowedBars], ([id, bars]) => {
  hover.value = null;
  void chart?.setMarket(id, bars);
});

watch(
  mode,
  (next) => {
    chart?.setMode(next);
  },
  { flush: "post" },
);

function onRowSelect(id: HeroMarketId) {
  feed.selectMarket(id);
}

function onRowKey(event: KeyboardEvent) {
  const list = visibleMarkets.value;
  const idx = list.findIndex((item) => item.id === feed.activeId.value);
  const delta = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? list.length - 1
        : delta
          ? (idx + delta + list.length) % list.length
          : -1;
  if (next < 0) return;
  event.preventDefault();
  const target = list[next];
  if (!target) return;
  feed.selectMarket(target.id);
  rowRefs.value[next]?.focus();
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
  <div class="tv-market-summary">
    <!-- Top Bar: Section Title + Category Filter Pills -->
    <div class="tv-summary-top">
      <a class="tv-summary-heading-link" :href="`${APP_PATH}?symbol=${activeMarket.symbol}`">
        <h2 id="summary-heading" class="tv-summary-h2">{{ t("home.summary.heading") }}</h2>
        <KcqIcon name="arrow" :size="18" class="tv-summary-chevron" />
      </a>

      <div class="tv-category-pills" role="tablist" :aria-label="t('home.summary.categoriesLabel')">
        <button
          v-for="cat in (['all', 'cn', 'crypto', 'us'] as const)"
          :key="cat"
          type="button"
          role="tab"
          class="tv-cat-pill"
          :aria-selected="category === cat"
          @click="category = cat"
        >
          {{ t(`home.summary.categories.${cat}`) }}
        </button>
      </div>
    </div>

    <!-- TradingView 68% : 32% Split Grid -->
    <div class="tv-summary-grid">
      <!-- Left 68% Main Interactive Superchart Card -->
      <figure
        class="tv-chart-card tv-card"
        :data-status="feed.status.value"
        :data-chart="chartShown ? 'shown' : 'ssr'"
        :aria-label="t('home.chart.region', { name: marketName(activeMarket.id) })"
        :aria-describedby="summaryId"
      >
        <p :id="summaryId" class="visually-hidden">{{ t("home.chart.summary") }}</p>

        <!-- TradingView Instrument Quote Header -->
        <header class="tv-quote-head">
          <div class="tv-quote-left">
            <span class="tv-quote-logo" aria-hidden="true">
              <img :src="activeMarket.logo" alt="" width="44" height="44" decoding="sync" />
            </span>
            <div class="tv-quote-meta">
              <div class="tv-quote-title-row">
                <span class="tv-quote-name">{{ marketName(activeMarket.id) }}</span>
                <span class="tv-code-badge t-num" translate="no">{{ activeMarket.symbol }}</span>
                <span class="tv-exchange-badge" translate="no">{{ activeMarket.exchange }}</span>
              </div>
              <div class="tv-quote-price-row t-num">
                <strong class="tv-quote-price">
                  {{ price(activeBar?.close ?? feed.quote.value?.last ?? 0) }}
                </strong>
                <span class="tv-quote-unit" translate="no">{{ activeCurrency }}</span>
                <span
                  class="tv-quote-delta"
                  :data-trend="activeChangePct >= 0 ? 'up' : 'down'"
                >
                  {{ signedPct(activeChangePct) }}
                </span>
              </div>
            </div>
          </div>

          <div class="tv-quote-right">
            <p class="tv-live-pill" :data-status="statusKey" aria-live="polite">
              <span class="status-dot" aria-hidden="true" />
              <span>{{ t(`home.chart.${statusKey}`) }}</span>
              <span class="visually-hidden">{{ statusNote }}</span>
            </p>
            <a
              class="tv-open-chart-btn"
              :href="`${APP_PATH}?symbol=${encodeURIComponent(activeMarket.symbol)}`"
            >
              <span>{{ t("home.chart.openFull") }}</span>
              <KcqIcon class="button-arrow" name="arrow" :size="12" />
            </a>
          </div>
        </header>

        <!-- Real Interactive KCQ Superchart Stage -->
        <div class="tv-chart-stage product-frame">
          <div class="hero-ssr-layer" aria-hidden="true">
            <svg class="hero-ssr-svg" viewBox="0 0 900 340" preserveAspectRatio="none">
              <g class="ssr-grid">
                <line x1="0" y1="68" x2="900" y2="68" />
                <line x1="0" y1="136" x2="900" y2="136" />
                <line x1="0" y1="204" x2="900" y2="204" />
                <line x1="0" y1="272" x2="900" y2="272" />
                <line x1="180" y1="0" x2="180" y2="340" />
                <line x1="360" y1="0" x2="360" y2="340" />
                <line x1="540" y1="0" x2="540" y2="340" />
                <line x1="720" y1="0" x2="720" y2="340" />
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
                class="ssr-ma-line"
                fill="none"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                :d="ssrPreview.maPath"
              />
            </svg>
          </div>

          <div
            ref="chartHost"
            class="hero-engine-host"
            @pointermove="onPointer"
            @pointerleave="onPointerLeave"
          >
            <div ref="chartMount" class="hero-engine-mount" />
            <div v-if="activeBar" class="hero-ohlc t-num" aria-hidden="true">
              <span class="ohlc-date">{{ tradingDate(activeBar.timestamp, activeMarket.timezone) }}</span>
              <span><em>{{ t("home.chart.legend.o") }}</em> {{ price(activeBar.open) }}</span>
              <span><em>{{ t("home.chart.legend.h") }}</em> {{ price(activeBar.high) }}</span>
              <span><em>{{ t("home.chart.legend.l") }}</em> {{ price(activeBar.low) }}</span>
              <span><em>{{ t("home.chart.legend.c") }}</em> {{ price(activeBar.close) }}</span>
              <span><em>{{ t("home.chart.legend.v") }}</em> {{ compact(activeBar.volume) }}</span>
              <span class="ohlc-ma" translate="no">MA(7, 25)</span>
            </div>
          </div>

          <HeroTimeAxis
            class="hero-axis"
            :geometry="geometry"
            :locale="intl"
            :time-zone="activeMarket.timezone"
          />
        </div>

        <!-- Bottom Range Switcher + Hint -->
        <footer class="tv-chart-foot">
          <div class="tv-range-bar" role="group" :aria-label="t('home.summary.rangeLabel')">
            <button
              v-for="r in (['1M', '3M', '6M'] as const)"
              :key="r"
              type="button"
              class="tv-range-btn t-num"
              :aria-pressed="range === r"
              @click="range = r"
            >
              {{ r }}
            </button>
          </div>
          <span class="tv-chart-hint">{{ t("home.chart.hint") }}</span>
        </footer>
      </figure>

      <!-- Right 32% Watchlist Rail -->
      <aside class="tv-watchlist-card tv-card" :aria-label="t('home.chart.switcherLabel')">
        <div class="tv-watchlist-head">
          <h3 class="tv-watchlist-title">{{ t("home.summary.watchlistTitle") }}</h3>
          <span class="tv-watchlist-sub">{{ t("home.summary.watchlistSub") }}</span>
        </div>

        <div
          class="tv-watchlist-rows"
          role="tablist"
          :aria-label="t('home.chart.switcherLabel')"
          @keydown="onRowKey"
        >
          <button
            v-for="item in visibleMarkets"
            :key="item.id"
            ref="rowRefs"
            type="button"
            role="tab"
            class="tv-watch-row"
            :aria-selected="feed.activeId.value === item.id"
            :tabindex="feed.activeId.value === item.id ? 0 : -1"
            @click="onRowSelect(item.id)"
          >
            <span class="tv-watch-logo" aria-hidden="true">
              <img :src="item.logo" alt="" width="36" height="36" decoding="sync" />
            </span>

            <span class="tv-watch-info">
              <span class="tv-watch-name">{{ marketName(item.id) }}</span>
              <span class="tv-watch-badges">
                <span class="tv-code-badge t-num" translate="no">{{ item.symbol }}</span>
                <span class="tv-watch-ex" translate="no">{{ item.exchange }}</span>
              </span>
            </span>

            <svg
              class="tv-watch-spark"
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

            <span class="tv-watch-quote t-num">
              <span class="tv-watch-price-line">
                <strong>{{ price(feed.quotes.value[item.id]?.last ?? 0) }}</strong>
                <small translate="no">{{ currencyOf(item.id) }}</small>
              </span>
              <span
                class="tv-watch-delta"
                :data-trend="(feed.quotes.value[item.id]?.changePercent ?? 0) >= 0 ? 'up' : 'down'"
              >
                {{ signedPct(feed.quotes.value[item.id]?.changePercent ?? 0) }}
              </span>
            </span>
          </button>
        </div>

        <a class="tv-watchlist-more" :href="APP_PATH">
          <span>{{ t("home.summary.exploreAll") }}</span>
          <KcqIcon name="arrow" :size="14" class="button-arrow" />
        </a>
      </aside>
    </div>

    <!-- TradingView 3-Up Cross-Asset Market Pulse Row (home-02-y900.png & home-03-y1800.png) -->
    <div class="tv-pulse-grid" :aria-label="t('home.summary.pulse.regionLabel')">
      <!-- Card 1: China Core Equities Mini-Area Card -->
      <button
        type="button"
        class="tv-pulse-card tv-card"
        :data-active="feed.activeId.value === '600519' || undefined"
        @click="onRowSelect('600519')"
      >
        <span class="tv-pulse-head">
          <span class="tv-pulse-title-group">
            <span class="tv-pulse-logo" aria-hidden="true">
              <img :src="marketById('600519').logo" alt="" width="28" height="28" decoding="sync" />
            </span>
            <span class="tv-pulse-title">{{ t("home.summary.pulse.cnTitle") }}</span>
            <span class="tv-code-badge t-num" translate="no">600519</span>
          </span>
          <span
            class="tv-pulse-delta t-num"
            :data-trend="(feed.quotes.value['600519']?.changePercent ?? 0) >= 0 ? 'up' : 'down'"
          >
            {{ signedPct(feed.quotes.value["600519"]?.changePercent ?? 0) }}
          </span>
        </span>

        <span class="tv-pulse-quote t-num">
          <strong>{{ price(feed.quotes.value["600519"]?.last ?? 0) }}</strong>
          <small translate="no">CNY</small>
        </span>

        <svg class="tv-pulse-area" viewBox="0 0 280 68" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient :id="cnAreaGradId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--kcq-accent)" stop-opacity="0.28" />
              <stop offset="100%" stop-color="var(--kcq-accent)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path v-if="cnPulse.areaPath" :d="cnPulse.areaPath" :fill="`url(#${cnAreaGradId})`" />
          <path
            v-if="cnPulse.linePath"
            :d="cnPulse.linePath"
            fill="none"
            stroke="var(--kcq-accent)"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>

        <span class="tv-pulse-range t-num">
          <span>{{ t("home.summary.pulse.range60d") }} {{ price(cnPulse.low) }}</span>
          <span class="tv-range-gauge" aria-hidden="true">
            <span class="tv-range-dot" :style="{ left: `${cnPulse.positionPct}%` }" />
          </span>
          <span>{{ price(cnPulse.high) }}</span>
        </span>
      </button>

      <!-- Card 2: 24/7 Spot Crypto Mini-Area Card -->
      <button
        type="button"
        class="tv-pulse-card tv-card"
        :data-active="feed.activeId.value === 'BTCUSDT' || undefined"
        @click="onRowSelect('BTCUSDT')"
      >
        <span class="tv-pulse-head">
          <span class="tv-pulse-title-group">
            <span class="tv-pulse-logo" aria-hidden="true">
              <img :src="marketById('BTCUSDT').logo" alt="" width="28" height="28" decoding="sync" />
            </span>
            <span class="tv-pulse-title">{{ t("home.summary.pulse.cryptoTitle") }}</span>
            <span class="tv-code-badge t-num" translate="no">BTCUSDT</span>
          </span>
          <span
            class="tv-pulse-delta t-num"
            :data-trend="(feed.quotes.value.BTCUSDT?.changePercent ?? 0) >= 0 ? 'up' : 'down'"
          >
            {{ signedPct(feed.quotes.value.BTCUSDT?.changePercent ?? 0) }}
          </span>
        </span>

        <span class="tv-pulse-quote t-num">
          <strong>{{ price(feed.quotes.value.BTCUSDT?.last ?? 0) }}</strong>
          <small translate="no">USDT</small>
        </span>

        <svg class="tv-pulse-area" viewBox="0 0 280 68" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient :id="cryptoAreaGradId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--kcq-up)" stop-opacity="0.28" />
              <stop offset="100%" stop-color="var(--kcq-up)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path v-if="cryptoPulse.areaPath" :d="cryptoPulse.areaPath" :fill="`url(#${cryptoAreaGradId})`" />
          <path
            v-if="cryptoPulse.linePath"
            :d="cryptoPulse.linePath"
            fill="none"
            stroke="var(--kcq-up)"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>

        <span class="tv-pulse-range t-num">
          <span>{{ t("home.summary.pulse.range60d") }} {{ price(cryptoPulse.low) }}</span>
          <span class="tv-range-gauge" aria-hidden="true">
            <span class="tv-range-dot" :style="{ left: `${cryptoPulse.positionPct}%` }" />
          </span>
          <span>{{ price(cryptoPulse.high) }}</span>
        </span>
      </button>

      <!-- Card 3: US Tech Relative Momentum Card (home-03-y1800.png Dominance Bar Style) -->
      <div class="tv-pulse-card tv-pulse-compare tv-card">
        <div class="tv-pulse-head">
          <span class="tv-pulse-title">{{ t("home.summary.pulse.usTitle") }}</span>
          <span class="tv-pulse-sub">{{ t("home.summary.pulse.usSub") }}</span>
        </div>

        <div class="tv-dominance-stats t-num">
          <div class="tv-dom-stat">
            <span class="tv-dom-label"><i class="is-nvda" aria-hidden="true" />NVDA</span>
            <strong>{{ signedPct(usTechPulse.nvda.returnPct) }}</strong>
          </div>
          <div class="tv-dom-stat">
            <span class="tv-dom-label"><i class="is-aapl" aria-hidden="true" />AAPL</span>
            <strong>{{ signedPct(usTechPulse.aapl.returnPct) }}</strong>
          </div>
        </div>

        <div class="tv-dominance-bar" aria-hidden="true">
          <span class="tv-dom-seg is-nvda" :style="{ width: `${usTechPulse.nvdaShare}%` }" />
          <span class="tv-dom-seg is-aapl" :style="{ width: `${usTechPulse.aaplShare}%` }" />
        </div>

        <div class="tv-dom-rows">
          <button
            v-for="id in (['NVDA', 'AAPL'] as const)"
            :key="id"
            type="button"
            class="tv-dom-row"
            :data-active="feed.activeId.value === id || undefined"
            @click="onRowSelect(id)"
          >
            <span class="tv-pulse-logo" aria-hidden="true">
              <img :src="marketById(id).logo" alt="" width="26" height="26" decoding="sync" />
            </span>
            <span class="tv-dom-sym">
              <strong>{{ marketName(id) }}</strong>
              <span class="tv-code-badge t-num" translate="no">{{ id }}</span>
            </span>
            <span class="tv-dom-quote t-num">
              <strong>{{ price(feed.quotes.value[id]?.last ?? 0) }} <small>USD</small></strong>
              <span
                class="tv-watch-delta"
                :data-trend="(feed.quotes.value[id]?.changePercent ?? 0) >= 0 ? 'up' : 'down'"
              >
                {{ signedPct(feed.quotes.value[id]?.changePercent ?? 0) }}
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.tv-market-summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  min-width: 0;
}
.tv-summary-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-width: 0;
}
.tv-summary-heading-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--kcq-ink);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-summary-heading-link:hover {
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
  .tv-summary-heading-link:hover .tv-summary-chevron {
    transform: translateX(3px);
  }
}
.tv-summary-h2 {
  font-family: var(--kcq-font-display);
  font-size: clamp(26px, 3.2vw, 36px);
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.tv-summary-chevron {
  transition: transform var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}

.tv-category-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--kcq-rule);
  border-radius: 999px;
}
.tv-cat-pill {
  min-height: 30px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--kcq-ink-2);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.tv-cat-pill[aria-selected="true"] {
  background: var(--kcq-ink);
  color: var(--kcq-page);
  font-weight: 600;
}
@media (hover: hover) and (pointer: fine) {
  .tv-cat-pill:not([aria-selected="true"]):hover {
    color: var(--kcq-ink);
    background: var(--kcq-hover);
  }
}

/* Asymmetric 68% : 32% TradingView Market Summary Grid */
.tv-summary-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  min-width: 0;
}
@media (min-width: 1024px) {
  .tv-summary-grid {
    grid-template-columns: minmax(0, 2.15fr) minmax(300px, 1fr);
    align-items: stretch;
  }
}

.tv-chart-card {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 16px;
  min-width: 0;
  padding: clamp(16px, 2.5vw, 28px);
}

/* TradingView Instrument Quote Header */
.tv-quote-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  min-width: 0;
}
.tv-quote-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.tv-quote-logo {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 999px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px var(--kcq-rule);
}
.tv-quote-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tv-quote-meta {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.tv-quote-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.tv-quote-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--kcq-ink);
}
.tv-code-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--kcq-control);
  color: var(--kcq-ink);
  font-family: var(--kcq-font-mono);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
}
.tv-exchange-badge {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--kcq-ink-2);
}
.tv-quote-price-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
}
.tv-quote-price {
  font-family: var(--kcq-font-display);
  font-size: clamp(24px, 3vw, 32px);
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--kcq-ink);
}
.tv-quote-unit {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--kcq-ink-2);
}
.tv-quote-delta {
  font-size: 15px;
  font-weight: 600;
}
.tv-quote-delta[data-trend="up"] {
  color: var(--kcq-up);
}
.tv-quote-delta[data-trend="down"] {
  color: var(--kcq-down);
}

.tv-quote-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tv-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--kcq-control);
  color: var(--kcq-ink-soft);
  font-size: 12px;
  font-weight: 500;
}
.tv-open-chart-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 14px;
  border: 1px solid var(--kcq-rule-strong);
  border-radius: 999px;
  background: transparent;
  color: var(--kcq-ink);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-open-chart-btn:hover {
    border-color: var(--kcq-accent);
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
}

/* Interactive Chart Stage */
.tv-chart-stage {
  position: relative;
  display: grid;
  grid-template-rows: 1fr auto;
  min-height: 350px;
  border-radius: 16px;
  background: var(--kcq-chart-ground);
}
.hero-ssr-layer {
  grid-row: 1;
  grid-column: 1;
  position: relative;
  z-index: 1;
  pointer-events: none;
  transition: opacity 220ms ease-out;
}
.tv-chart-card[data-chart="shown"] .hero-ssr-layer {
  opacity: 0;
}
.hero-ssr-svg {
  width: 100%;
  height: 100%;
  min-height: 330px;
}
.ssr-grid line {
  stroke: var(--kcq-grid);
  stroke-width: 1;
}
.ssr-last-line {
  stroke: var(--kcq-accent);
  stroke-opacity: 0.55;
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
.ssr-ma-line {
  stroke: var(--kcq-accent);
}

.hero-engine-host {
  grid-row: 1;
  grid-column: 1;
  position: relative;
  z-index: 2;
  min-width: 0;
  min-height: 330px;
}
.hero-engine-mount {
  position: absolute;
  inset: 0;
}
.hero-engine-mount :deep(.hero-engine-scroller) {
  position: absolute;
  inset: 0 72px 0 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}
.hero-engine-mount :deep(.hero-engine-scroller::-webkit-scrollbar) {
  display: none;
}
.hero-engine-mount :deep(.scroll-content) {
  position: relative;
  height: 100%;
}
.hero-engine-mount :deep(.hero-engine-canvas) {
  position: sticky;
  left: 0;
  width: 100%;
  height: 100%;
}
.hero-engine-mount :deep(.hero-engine-price-axis) {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 72px;
  border-left: 1px solid var(--kcq-grid);
}

.hero-ohlc {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 80px;
  z-index: 4;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  padding: 4px 10px;
  width: fit-content;
  max-width: calc(100% - 88px);
  border-radius: 8px;
  background: color-mix(in oklab, var(--kcq-chart-ground) 86%, transparent);
  backdrop-filter: blur(6px);
  font-size: 11px;
  color: var(--kcq-ink-soft);
  pointer-events: none;
}
.hero-ohlc em {
  font-style: normal;
  color: var(--kcq-ink-2);
}
.ohlc-date {
  font-weight: 600;
  color: var(--kcq-ink);
}
.ohlc-ma {
  color: var(--kcq-accent-text);
  font-weight: 600;
}
.hero-axis {
  grid-row: 2;
  grid-column: 1;
  border-top: 1px solid var(--kcq-grid);
}

/* Bottom Range Bar */
.tv-chart-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tv-range-bar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.tv-range-btn {
  min-width: 40px;
  height: 30px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--kcq-ink-2);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.tv-range-btn[aria-pressed="true"] {
  background: var(--kcq-control);
  color: var(--kcq-ink);
}
@media (hover: hover) and (pointer: fine) {
  .tv-range-btn:not([aria-pressed="true"]):hover {
    background: var(--kcq-hover);
    color: var(--kcq-ink);
  }
}
.tv-chart-hint {
  font-size: 12px;
  color: var(--kcq-ink-2);
}

/* Right 32% Watchlist Card */
.tv-watchlist-card {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 12px;
  min-width: 0;
  padding: 22px 18px;
}
.tv-watchlist-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding-inline: 6px;
}
.tv-watchlist-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-watchlist-sub {
  font-size: 12px;
  color: var(--kcq-ink-2);
}
.tv-watchlist-rows {
  display: grid;
  align-content: start;
  gap: 4px;
}
.tv-watch-row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  padding: 12px 10px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.tv-watch-row[aria-selected="true"] {
  background: var(--kcq-control);
  border-color: color-mix(in oklab, var(--kcq-accent) 55%, var(--kcq-rule));
}
@media (hover: hover) and (pointer: fine) {
  .tv-watch-row:not([aria-selected="true"]):hover {
    background: var(--kcq-hover);
  }
}
.tv-watch-logo {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px var(--kcq-rule);
}
.tv-watch-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tv-watch-info {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.tv-watch-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--kcq-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tv-watch-badges {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tv-watch-ex {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: var(--kcq-ink-2);
}
.tv-watch-spark {
  flex: none;
}
.tv-watch-spark .is-up {
  stroke: var(--kcq-up);
}
.tv-watch-spark .is-down {
  stroke: var(--kcq-down);
}
.tv-watch-quote {
  display: grid;
  justify-items: end;
  gap: 3px;
}
.tv-watch-price-line {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  font-size: 14px;
  color: var(--kcq-ink);
}
.tv-watch-price-line small {
  font-size: 10px;
  font-weight: 600;
  color: var(--kcq-ink-2);
}
.tv-watch-delta {
  font-size: 12px;
  font-weight: 600;
}
.tv-watch-delta[data-trend="up"] {
  color: var(--kcq-up);
}
.tv-watch-delta[data-trend="down"] {
  color: var(--kcq-down);
}
.tv-watchlist-more {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--kcq-accent-text);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-watchlist-more:hover {
    text-decoration: underline;
  }
}

/* TradingView 3-Up Cross-Asset Pulse Row */
.tv-pulse-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  min-width: 0;
}
@media (min-width: 960px) {
  .tv-pulse-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.tv-pulse-card {
  display: grid;
  align-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 20px;
  border-radius: 20px;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.tv-pulse-compare {
  cursor: default;
}
.tv-pulse-card[data-active] {
  border-color: color-mix(in oklab, var(--kcq-accent) 60%, var(--kcq-rule));
}
@media (hover: hover) and (pointer: fine) {
  button.tv-pulse-card:hover {
    border-color: var(--kcq-rule-strong);
    background: var(--kcq-hover);
  }
}
.tv-pulse-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.tv-pulse-title-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.tv-pulse-logo {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px var(--kcq-rule);
}
.tv-pulse-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tv-pulse-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--kcq-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tv-pulse-sub {
  font-size: 12px;
  color: var(--kcq-ink-2);
  white-space: nowrap;
}
.tv-pulse-delta {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.tv-pulse-delta[data-trend="up"] {
  color: var(--kcq-up);
}
.tv-pulse-delta[data-trend="down"] {
  color: var(--kcq-down);
}
.tv-pulse-quote {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.tv-pulse-quote strong {
  font-family: var(--kcq-font-display);
  font-size: 24px;
  line-height: 1.1;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-pulse-quote small {
  font-size: 11px;
  font-weight: 600;
  color: var(--kcq-ink-2);
}
.tv-pulse-area {
  width: 100%;
  height: 68px;
}
.tv-pulse-range {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: var(--kcq-ink-2);
}
.tv-range-gauge {
  position: relative;
  height: 4px;
  border-radius: 999px;
  background: var(--kcq-control);
}
.tv-range-dot {
  position: absolute;
  top: 50%;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--kcq-accent);
  transform: translate(-50%, -50%);
}

/* Dominance / Comparison Pulse Card (home-03-y1800.png) */
.tv-dominance-stats {
  display: flex;
  align-items: center;
  gap: 20px;
}
.tv-dom-stat {
  display: grid;
  gap: 2px;
}
.tv-dom-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--kcq-ink-2);
}
.tv-dom-label i {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 999px;
}
.tv-dom-label i.is-nvda,
.tv-dom-seg.is-nvda {
  background: var(--kcq-accent);
}
.tv-dom-label i.is-aapl,
.tv-dom-seg.is-aapl {
  background: var(--kcq-up);
}
.tv-dom-stat strong {
  font-size: 16px;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-dominance-bar {
  display: flex;
  gap: 3px;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
}
.tv-dom-seg {
  height: 100%;
  border-radius: 999px;
}
.tv-dom-rows {
  display: grid;
  gap: 4px;
}
.tv-dom-row {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.tv-dom-row[data-active] {
  background: var(--kcq-control);
  border-color: var(--kcq-rule);
}
@media (hover: hover) and (pointer: fine) {
  .tv-dom-row:not([data-active]):hover {
    background: var(--kcq-hover);
  }
}
.tv-dom-sym {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.tv-dom-sym strong {
  font-size: 13px;
  font-weight: 600;
  color: var(--kcq-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tv-dom-quote {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12px;
}
.tv-dom-quote strong {
  color: var(--kcq-ink);
}
.tv-dom-quote small {
  font-size: 10px;
  color: var(--kcq-ink-2);
}

@media (max-width: 479px) {
  .tv-watch-spark,
  .hero-ohlc {
    display: none;
  }
  .tv-watch-row {
    grid-template-columns: 34px minmax(0, 1fr) auto;
  }
  .tv-open-chart-btn span {
    display: none;
  }
}
</style>
