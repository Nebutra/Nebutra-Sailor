<!--
  Section 3 — TradingView Multi-Market Ticker Strip + Chart Ideas & Indicator Scripts (`#ideas`):
  - Modeled directly on `cn.tradingview.com` (`tv-cn-04-china-stocks.png` & `home-04-y3200.png`):
    1. Horizontal multi-market symbol snapshot cards (`600519`, `BTCUSDT`, `NVDA`, `AAPL`) with
       circular brand logos, symbol code badge, daily `D` tag, live tabular quotes, and sparklines.
    2. `看盘观点与指标策略` (`Chart Ideas & Indicator Scripts`) with `AI 看盘观点 | 指标与策略脚本`
       pill tabs (`编辑精选 | 热门` grammar) and a 3-column grid of real dark candlestick + overlay
       chart cards computed deterministically from real `HERO_MARKETS` bars.
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import kcqEmblemUrl from "../brand/kcq-button-mark-blue.svg";
import KcqIcon from "../components/kcq-icon.vue";
import { APP_PATH } from "../routes";
import { useMarketFeed } from "../state/use-market-feed";
import { usePublicLocale } from "../state/use-public-locale";
import { HERO_MARKETS, type HeroMarketId, sparklinePoints } from "./hero/bars";
import { buildIdeaScene, type IdeaPresetId } from "./ideas-scene";

interface IdeaCardMessage {
  id: IdeaPresetId;
  badge: string;
  title: string;
  body: string;
  signature: string;
}

const { t, tm, rt } = useI18n();
const { intl } = usePublicLocale();
const feed = useMarketFeed();

type IdeaTab = "ideas" | "scripts";
const activeTab = ref<IdeaTab>("ideas");

const CURRENCY_BY_MARKET: Record<HeroMarketId, string> = {
  "600519": "CNY",
  BTCUSDT: "USDT",
  AAPL: "USD",
  NVDA: "USD",
};

const TICKER_ORDER: readonly HeroMarketId[] = ["600519", "BTCUSDT", "NVDA", "AAPL"];

const tickerCards = computed(() =>
  TICKER_ORDER.map((id) => {
    const market = HERO_MARKETS.find((item) => item.id === id)!;
    const quote = feed.quotes.value[id];
    const changePct = quote?.changePercent ?? 0;
    return {
      id,
      symbol: market.symbol,
      exchange: market.exchange,
      logo: market.logo,
      name: t(`home.chart.markets.${id}`),
      currency: CURRENCY_BY_MARKET[id],
      last: quote?.last ?? 0,
      changePct,
      up: changePct >= 0,
      spark: sparklinePoints(feed.seriesBySymbol[id], 64, 24),
      href: `${APP_PATH}?symbol=${encodeURIComponent(market.symbol)}`,
    };
  }),
);

const price = (value: number) =>
  new Intl.NumberFormat(intl.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    value,
  );
const signedPct = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;

const cards = computed(() => {
  const raw = tm(`home.ideas.tabs.${activeTab.value}`) as unknown as IdeaCardMessage[];
  return raw.map((item) => {
    const presetId = rt(item.id) as IdeaPresetId;
    const scene = buildIdeaScene(presetId);
    return {
      id: presetId,
      badge: rt(item.badge),
      title: rt(item.title),
      body: rt(item.body),
      signature: rt(item.signature),
      scene,
      marketName: t(`home.chart.markets.${scene.marketId}`),
      href: `${APP_PATH}?symbol=${encodeURIComponent(scene.symbol)}`,
    };
  });
});
</script>
<template>
  <section id="ideas" class="band tv-ideas-band" aria-labelledby="ideas-heading">
    <div class="container tv-ideas-stack">
      <!-- Part A: TradingView Multi-Market Snapshot Strip (tv-cn-04-china-stocks.png top) -->
      <div class="tv-tickers-block">
        <div class="tv-subhead-row">
          <a class="tv-chevron-heading" :href="APP_PATH">
            <h2 id="ideas-heading" class="tv-subhead-h2">{{ t("home.ideas.tickersHeading") }}</h2>
            <KcqIcon name="arrow" :size="18" class="tv-chevron-icon" />
          </a>
          <span class="tv-subhead-caption">{{ t("home.ideas.tickersSub") }}</span>
        </div>

        <div class="tv-ticker-strip">
          <a
            v-for="item in tickerCards"
            :key="item.id"
            class="tv-ticker-card tv-card"
            :href="item.href"
          >
            <div class="tv-ticker-top">
              <span class="tv-ticker-logo" aria-hidden="true">
                <img :src="item.logo" alt="" width="34" height="34" decoding="sync" />
              </span>
              <span class="tv-ticker-meta">
                <span class="tv-ticker-code-row">
                  <strong class="t-num" translate="no">{{ item.symbol }}</strong>
                  <span class="tv-d-tag" aria-hidden="true">D</span>
                  <span class="tv-ex-tag" translate="no">{{ item.exchange }}</span>
                </span>
                <span class="tv-ticker-name">{{ item.name }}</span>
              </span>
            </div>

            <div class="tv-ticker-bottom">
              <div class="tv-ticker-price-stack t-num">
                <span class="tv-ticker-price">
                  <strong>{{ price(item.last) }}</strong>
                  <small translate="no">{{ item.currency }}</small>
                </span>
                <span class="tv-ticker-delta" :data-trend="item.up ? 'up' : 'down'">
                  {{ signedPct(item.changePct) }}
                </span>
              </div>

              <svg
                class="tv-ticker-spark"
                viewBox="0 0 64 24"
                width="64"
                height="24"
                aria-hidden="true"
              >
                <polyline
                  fill="none"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  :class="item.up ? 'is-up' : 'is-down'"
                  :points="item.spark"
                />
              </svg>
            </div>
          </a>
        </div>
      </div>

      <!-- Part B: TradingView Editorial Chart Ideas & Indicator Scripts (home-04-y3200.png) -->
      <div class="tv-editorial-block">
        <div class="tv-editorial-head">
          <a class="tv-chevron-heading" :href="APP_PATH">
            <h3 class="tv-subhead-h2">{{ t("home.ideas.heading") }}</h3>
            <KcqIcon name="arrow" :size="18" class="tv-chevron-icon" />
          </a>

          <div class="tv-editorial-tabs" role="tablist" :aria-label="t('home.ideas.tabsLabel')">
            <button
              v-for="tabKey in (['ideas', 'scripts'] as const)"
              :key="tabKey"
              type="button"
              role="tab"
              class="tv-ed-tab"
              :aria-selected="activeTab === tabKey"
              @click="activeTab = tabKey"
            >
              {{ t(`home.ideas.tabLabels.${tabKey}`) }}
            </button>
          </div>
        </div>

        <div class="tv-idea-grid">
          <article v-for="card in cards" :key="card.id" class="tv-idea-card">
            <a class="tv-idea-thumb" :href="card.href" :aria-label="`${card.title} — ${t('home.ideas.openChart')}`">
              <!-- Top-left official KCQ blue emblem ribbon & top-right category pill -->
              <span class="tv-thumb-emblem" aria-hidden="true">
                <img :src="kcqEmblemUrl" alt="" width="24" height="24" decoding="sync" />
              </span>
              <span class="tv-thumb-badge">{{ card.badge }}</span>

              <svg
                class="tv-idea-svg"
                viewBox="0 0 380 220"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <!-- Subtle dark terminal gridlines -->
                <g class="idea-grid">
                  <line x1="0" y1="52" x2="328" y2="52" />
                  <line x1="0" y1="104" x2="328" y2="104" />
                  <line x1="0" y1="156" x2="328" y2="156" />
                  <line x1="82" y1="0" x2="82" y2="220" />
                  <line x1="164" y1="0" x2="164" y2="220" />
                  <line x1="246" y1="0" x2="246" y2="220" />
                  <line x1="328" y1="0" x2="328" y2="220" class="idea-axis-sep" />
                </g>

                <!-- Shaded Bollinger / Channel corridor -->
                <polygon
                  v-if="card.scene.bandPolygon"
                  class="idea-band-fill"
                  :points="card.scene.bandPolygon"
                />

                <!-- Shaded consolidation / retest box -->
                <rect
                  v-if="card.scene.highlightBox"
                  class="idea-box"
                  :x="card.scene.highlightBox.x"
                  :y="card.scene.highlightBox.y"
                  :width="card.scene.highlightBox.w"
                  :height="card.scene.highlightBox.h"
                  rx="3"
                />

                <!-- Sub-pane divider & MACD histogram -->
                <line
                  v-if="card.scene.subDividerY"
                  x1="0"
                  :y1="card.scene.subDividerY"
                  x2="328"
                  :y2="card.scene.subDividerY"
                  class="idea-axis-sep"
                />
                <line
                  v-if="card.scene.subZeroY"
                  x1="0"
                  :y1="card.scene.subZeroY"
                  x2="328"
                  :y2="card.scene.subZeroY"
                  class="idea-zero-line"
                />
                <g v-for="(bar, bIdx) in card.scene.histogram" :key="`h-${bIdx}`">
                  <rect
                    :x="bar.x"
                    :y="bar.y"
                    :width="bar.w"
                    :height="bar.h"
                    :class="bar.up ? 'idea-hist-up' : 'idea-hist-down'"
                  />
                </g>

                <!-- Real daily candlesticks -->
                <g
                  v-for="(c, cIdx) in card.scene.candles"
                  :key="`c-${cIdx}`"
                  :class="c.up ? 'idea-candle-up' : 'idea-candle-down'"
                >
                  <line
                    :x1="(c.x + card.scene.candleWidth / 2).toFixed(2)"
                    :y1="c.wickY1"
                    :x2="(c.x + card.scene.candleWidth / 2).toFixed(2)"
                    :y2="c.wickY2"
                    stroke-width="1.1"
                  />
                  <rect
                    :x="c.x"
                    :y="c.bodyY"
                    :width="card.scene.candleWidth"
                    :height="c.bodyH"
                    rx="0.5"
                  />
                </g>

                <!-- Indicator & comparison curves -->
                <path v-if="card.scene.tertiaryCurve" :d="card.scene.tertiaryCurve" class="idea-curve is-tertiary" />
                <path v-if="card.scene.secondaryCurve" :d="card.scene.secondaryCurve" class="idea-curve is-secondary" />
                <path v-if="card.scene.primaryCurve" :d="card.scene.primaryCurve" class="idea-curve is-primary" />
                <path v-if="card.scene.subCurveA" :d="card.scene.subCurveA" class="idea-curve is-primary" />
                <path v-if="card.scene.subCurveB" :d="card.scene.subCurveB" class="idea-curve is-secondary" />

                <!-- Coordinate-anchored trendlines & levels -->
                <line
                  v-for="(ln, lIdx) in card.scene.lines"
                  :key="`l-${lIdx}`"
                  :x1="ln.x1"
                  :y1="ln.y1"
                  :x2="ln.x2"
                  :y2="ln.y2"
                  :class="['idea-line', `is-${ln.tone}`]"
                  :stroke-dasharray="ln.dashed ? '4 3' : undefined"
                />

                <!-- Last price hairline & right-axis price chip -->
                <line
                  x1="0"
                  :y1="card.scene.lastY"
                  x2="328"
                  :y2="card.scene.lastY"
                  class="idea-last-line"
                  stroke-dasharray="2 2"
                />
                <g v-for="(tk, tIdx) in card.scene.ticks" :key="`t-${tIdx}`">
                  <text x="334" :y="tk.y + 3" class="idea-axis-text">{{ tk.label }}</text>
                </g>
                <rect x="330" :y="card.scene.lastY - 8" width="46" height="16" rx="3" class="idea-price-chip" />
                <text x="353" :y="card.scene.lastY + 3.5" text-anchor="middle" class="idea-price-chip-text">
                  {{ card.scene.lastLabel }}
                </text>
              </svg>
            </a>

            <div class="tv-idea-body">
              <a class="tv-idea-title-link" :href="card.href">
                <h4 class="tv-idea-title">{{ card.title }}</h4>
              </a>
              <p class="tv-idea-desc">{{ card.body }}</p>

              <div class="tv-idea-foot">
                <span class="tv-idea-author">
                  <img :src="card.scene.logo" alt="" width="20" height="20" decoding="sync" />
                  <strong translate="no">{{ card.scene.symbol }}</strong>
                  <span class="tv-idea-sig" translate="no">{{ card.signature }}</span>
                </span>
                <a class="tv-idea-open" :href="card.href">
                  <span>{{ t("home.ideas.openChart") }}</span>
                  <KcqIcon name="arrow" :size="12" class="button-arrow" />
                </a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.tv-ideas-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(40px, 5vw, 64px);
  min-width: 0;
}

.tv-tickers-block,
.tv-editorial-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  min-width: 0;
}

.tv-subhead-row,
.tv-editorial-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  min-width: 0;
}
.tv-chevron-heading {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--kcq-ink);
  text-decoration: none;
}
.tv-subhead-h2 {
  font-family: var(--kcq-font-display);
  font-size: clamp(24px, 3vw, 34px);
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.tv-chevron-icon {
  transition: transform var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .tv-chevron-heading:hover {
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
  .tv-chevron-heading:hover .tv-chevron-icon {
    transform: translateX(3px);
  }
}
.tv-subhead-caption {
  font-size: 14px;
  color: var(--kcq-ink-2);
}

/* Horizontal Multi-Market Quote Cards (tv-cn-04-china-stocks.png) */
.tv-ticker-strip {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  min-width: 0;
}
@media (min-width: 560px) {
  .tv-ticker-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 1024px) {
  .tv-ticker-strip {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.tv-ticker-card {
  display: grid;
  align-content: space-between;
  gap: 18px;
  min-width: 0;
  padding: 18px 20px;
  border-radius: 18px;
  color: var(--kcq-ink);
  text-decoration: none;
  transition:
    border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    transform var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .tv-ticker-card:hover {
    border-color: var(--kcq-rule-strong);
    background: var(--kcq-hover);
    transform: translateY(-1px);
    text-decoration: none;
  }
}
.tv-ticker-top {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.tv-ticker-logo {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px var(--kcq-rule);
}
.tv-ticker-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tv-ticker-meta {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.tv-ticker-code-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.tv-ticker-code-row strong {
  font-family: var(--kcq-font-mono);
  font-size: 14px;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-d-tag {
  font-size: 10px;
  font-weight: 700;
  color: var(--kcq-warning);
}
.tv-ex-tag {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: var(--kcq-ink-2);
}
.tv-ticker-name {
  font-size: 13px;
  color: var(--kcq-ink-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tv-ticker-bottom {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}
.tv-ticker-price-stack {
  display: grid;
  gap: 3px;
}
.tv-ticker-price {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
}
.tv-ticker-price strong {
  font-size: 17px;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-ticker-price small {
  font-size: 10px;
  font-weight: 600;
  color: var(--kcq-ink-2);
}
.tv-ticker-delta {
  font-size: 13px;
  font-weight: 600;
}
.tv-ticker-delta[data-trend="up"] {
  color: var(--kcq-up);
}
.tv-ticker-delta[data-trend="down"] {
  color: var(--kcq-down);
}
.tv-ticker-spark .is-up {
  stroke: var(--kcq-up);
}
.tv-ticker-spark .is-down {
  stroke: var(--kcq-down);
}

/* Editorial Tabs (home-04-y3200.png `[编辑精选] [热门]`) */
.tv-editorial-tabs {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--kcq-rule);
  border-radius: 999px;
}
.tv-ed-tab {
  min-height: 32px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--kcq-ink-2);
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.tv-ed-tab[aria-selected="true"] {
  background: var(--kcq-ink);
  color: var(--kcq-page);
}
@media (hover: hover) and (pointer: fine) {
  .tv-ed-tab:not([aria-selected="true"]):hover {
    color: var(--kcq-ink);
    background: var(--kcq-hover);
  }
}

/* 3-Column TradingView Chart Idea & Script Cards */
.tv-idea-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  min-width: 0;
}
@media (min-width: 960px) {
  .tv-idea-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.tv-idea-card {
  display: grid;
  align-content: start;
  gap: 14px;
  min-width: 0;
}
.tv-idea-thumb {
  position: relative;
  display: block;
  aspect-ratio: 16 / 9.4;
  border-radius: 16px;
  overflow: hidden;
  background: #0d1017;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
  text-decoration: none;
  transition:
    transform var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    box-shadow var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
:root[data-theme="light"] .tv-idea-thumb {
  box-shadow:
    inset 0 0 0 1px rgba(15, 15, 15, 0.12),
    0 6px 20px rgba(15, 23, 42, 0.08);
}
@media (hover: hover) and (pointer: fine) {
  .tv-idea-thumb:hover {
    transform: translateY(-2px);
    box-shadow: inset 0 0 0 1px var(--kcq-accent);
  }
}
.tv-thumb-emblem {
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 2;
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  overflow: hidden;
}
.tv-thumb-badge {
  position: absolute;
  top: 10px;
  right: 12px;
  z-index: 2;
  padding: 3px 9px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.92);
  color: #0d1017;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
}
.tv-idea-svg {
  width: 100%;
  height: 100%;
}
.idea-grid line {
  stroke: rgba(255, 255, 255, 0.06);
  stroke-width: 1;
}
.idea-grid .idea-axis-sep {
  stroke: rgba(255, 255, 255, 0.12);
}
.idea-zero-line {
  stroke: rgba(255, 255, 255, 0.16);
  stroke-dasharray: 2 2;
}
.idea-band-fill {
  fill: rgba(41, 98, 255, 0.13);
}
.idea-box {
  fill: rgba(41, 98, 255, 0.16);
  stroke: rgba(91, 140, 255, 0.65);
  stroke-width: 1;
}
.idea-candle-up line,
.idea-candle-up rect {
  stroke: var(--kcq-up);
  fill: var(--kcq-up);
}
.idea-candle-down line,
.idea-candle-down rect {
  stroke: var(--kcq-down);
  fill: var(--kcq-down);
}
.idea-hist-up {
  fill: rgba(38, 166, 154, 0.72);
}
.idea-hist-down {
  fill: rgba(239, 83, 80, 0.72);
}
.idea-curve {
  fill: none;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.idea-curve.is-primary {
  stroke: #5b8cff;
}
.idea-curve.is-secondary {
  stroke: #f59e0b;
}
.idea-curve.is-tertiary {
  stroke: #a855f7;
}
.idea-line {
  stroke-width: 1.5;
}
.idea-line.is-accent {
  stroke: #5b8cff;
}
.idea-line.is-up {
  stroke: var(--kcq-up);
}
.idea-line.is-amber {
  stroke: #f59e0b;
}
.idea-last-line {
  stroke: rgba(91, 140, 255, 0.55);
  stroke-width: 1;
}
.idea-axis-text {
  fill: rgba(255, 255, 255, 0.48);
  font-family: var(--kcq-font-mono);
  font-size: 9px;
}
.idea-price-chip {
  fill: #2962ff;
}
.idea-price-chip-text {
  fill: #ffffff;
  font-family: var(--kcq-font-mono);
  font-size: 9px;
  font-weight: 600;
}

.tv-idea-body {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.tv-idea-title-link {
  color: var(--kcq-ink);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-idea-title-link:hover {
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
}
.tv-idea-title {
  margin: 0;
  font-size: 18px;
  line-height: 1.35;
  font-weight: 700;
  color: inherit;
}
.tv-idea-desc {
  font-size: 14px;
  line-height: 1.58;
  color: var(--kcq-ink-2);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tv-idea-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 4px;
  padding-top: 10px;
  border-top: 1px solid var(--kcq-rule);
}
.tv-idea-author {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: 12px;
  color: var(--kcq-ink-2);
}
.tv-idea-author img {
  flex: none;
  width: 20px;
  height: 20px;
  border-radius: 999px;
}
.tv-idea-author strong {
  font-family: var(--kcq-font-mono);
  color: var(--kcq-ink);
}
.tv-idea-sig {
  font-family: var(--kcq-font-mono);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tv-idea-open {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border: 1px solid var(--kcq-rule);
  border-radius: 999px;
  color: var(--kcq-ink);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-idea-open:hover {
    border-color: var(--kcq-accent);
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
}
</style>
