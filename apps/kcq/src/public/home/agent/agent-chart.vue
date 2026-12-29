<!-- 同一滚动进度驱动标价、折线及两端收益。预渲染输出完整行情图。 -->
<script setup lang="ts">
import { computed, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import { usePublicLocale } from "../../state/use-public-locale";
import { HERO_MARKETS, tradingDate } from "../hero/bars";
import { lineTip, useAgentStory } from "../motion/agent-story";
import { series } from "./series";

const { t } = useI18n();
const { intl } = usePublicLocale();
const { stage, frame } = useAgentStory();
const { bars, reference, dates } = series;
const width = 720;
const height = 300;
const stride = width / bars.length;
const values = [...bars.flatMap(bar => [bar.low, bar.high]), ...reference.filter(v => v !== null)];
const max = Math.max(...values);
const min = Math.min(...values);
const padding = (max - min) * 0.14;
const span = max - min + padding * 2;
const x = (index: number) => (index + 0.5) * stride;
const y = (value: number) => (max + padding - value) / span * height;
const percent = (value: number) => `${value / height * 100}%`;
const ticks = [0.1, 0.3, 0.5, 0.7, 0.9].map(ratio => ({
  top: percent(ratio * height),
  price: max + padding - ratio * span,
}));
const path = reference.map((value, i) =>
  value === null ? "" : `${i && reference[i - 1] !== null ? "L" : "M"}${x(i)} ${y(value)}`,
).join(" ");
const last = bars.at(-1)!;
const price = computed(() => new Intl.NumberFormat(intl.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const selected = shallowRef<number>();
const current = computed(() => selected.value === undefined ? last : bars[selected.value]!);
const benchmark = reference.at(-1);
const tip = computed(() => lineTip(reference, frame.value.comparison));
const area = reference.includes(null) ? "" : `${path} L${x(bars.length - 1)} ${height} L${x(0)} ${height} Z`;

// 两个端点都用首个交易日计算区间涨跌幅，悬停时保持端点不动。
function change(close: number) {
  const ratio = (close / bars[0]!.close - 1) * 100;
  return `${ratio > 0 ? "+" : ""}${ratio.toFixed(2)}%`;
}
const plot = shallowRef<HTMLElement>();

// 光标按可见图宽吸附到最近的交易日，手指纵向滚动仍由浏览器处理。
function inspect(event: PointerEvent) {
  if (!plot.value || event.pointerType === "touch") return;
  const bounds = plot.value.getBoundingClientRect();
  const index = Math.floor((event.clientX - bounds.left) / bounds.width * bars.length);
  selected.value = Math.min(bars.length - 1, Math.max(0, index));
}
</script>
<template>
  <figure ref="stage" class="agent-chart" :aria-label="t('home.agent.chart.label')">
    <figcaption>
      <div class="symbol">
        <img :src="HERO_MARKETS[0]!.logo" alt="" width="32" height="32" loading="lazy" />
        <strong>{{ t("home.chart.name") }}</strong>
        <span>{{ HERO_MARKETS[0]!.symbol }} · {{ t("home.chart.period") }}</span>
      </div>
      <div class="quote">
        <span>{{ tradingDate(current.timestamp) }}</span>
        <strong>{{ price.format(current.close) }}</strong>
      </div>
    </figcaption>
    <div class="depth" :style="{ transform: `translateY(${frame.lift * 14}px)` }">
      <div id="agent-plot" ref="plot" class="plot" @pointermove="inspect" @pointerleave="selected = undefined" @pointercancel="selected = undefined">
        <div v-for="tick in ticks" :key="tick.top" class="tick" :style="{ top: tick.top }"></div>
        <svg :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <clipPath id="comparison-window">
              <rect :width="frame.comparison === 1 ? width : x((bars.length - 1) * frame.comparison)" :height="height" />
            </clipPath>
            <linearGradient id="index-haze" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="var(--kcq-accent)" stop-opacity=".24" />
              <stop offset="1" stop-color="var(--kcq-accent)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <g class="comparison" clip-path="url(#comparison-window)">
            <path v-if="area" :d="area" fill="url(#index-haze)" />
            <path :d="path" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
          </g>
          <g v-once v-for="(bar, i) in bars" :key="bar.timestamp" :class="bar.close >= bar.open ? 'rise' : 'fall'">
            <line :x1="x(i)" :x2="x(i)" :y1="y(bar.high)" :y2="y(bar.low)" stroke="currentColor" />
            <rect :x="x(i) - stride * 0.27" :y="y(Math.max(bar.open, bar.close))" :width="stride * 0.54"
              :height="Math.max(1.5, Math.abs(y(bar.close) - y(bar.open)))" rx="0.7" fill="currentColor" />
          </g>
          <g v-if="selected !== undefined" class="cursor">
            <line :x1="x(selected)" :x2="x(selected)" y1="0" :y2="height" stroke-dasharray="4 4" />
            <circle :cx="x(selected)" :cy="y(current.close)" r="4" />
          </g>
        </svg>
        <span
          v-if="tip"
          aria-hidden="true"
          class="tip"
          :style="{ left: `${x(tip.index) / width * 100}%`, top: percent(y(tip.value)), opacity: Math.min(1, frame.comparison * 8) }"
        />
        <div class="guide" :style="{ top: percent(y(last.close)), transform: `scaleX(${frame.guide})` }"></div>
        <div class="endpoint stock" :style="{ top: percent(y(last.close)), opacity: frame.stock }">
          <span>{{ t("home.chart.name") }}</span>
          <strong :class="last.close >= bars[0]!.close ? 'rise' : 'fall'">{{ change(last.close) }}</strong>
        </div>
        <div v-if="benchmark != null" class="endpoint benchmark" :style="{ top: percent(y(benchmark)), opacity: frame.label }">
          <span>{{ t("home.agent.chart.comparison") }}</span>
          <strong>{{ change(benchmark) }}</strong>
        </div>
      </div>
      <div class="dates"><span v-for="date in dates" :key="date">{{ date }}</span></div>
    </div>
  </figure>
</template>
<style scoped>
.agent-chart {
  --label-space: clamp(120px, 12vw, 174px);
  min-width: 0;
  margin: 0;
  border-radius: 24px;
  background: var(--kcq-surface);
  border: 1px solid var(--kcq-rule);
  overflow: clip;
  padding: clamp(20px, 2.3vw, 32px) clamp(22px, 3vw, 44px);
  font-variant-numeric: tabular-nums;
  color: var(--kcq-ink-soft);
  font-size: 14px;
}
figcaption {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: clamp(16px, 1.8vw, 28px);
}
.symbol, .quote, .dates {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
}
.dates { justify-content: space-between; }
.symbol img { border-radius: 50%; }
.symbol strong { font-size: 20px; color: var(--kcq-ink); }
.quote { align-items: baseline; }
.quote strong { font: 600 24px/1.15 var(--kcq-font-display); color: var(--kcq-ink); }
.plot, .dates { margin-right: var(--label-space); }
.plot { position: relative; height: clamp(236px, 23vw, 350px); margin-top: 20px; cursor: crosshair; touch-action: pan-y; }
.plot svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.plot svg * { vector-effect: non-scaling-stroke; }
.tick, .guide { position: absolute; width: 100%; border-top: 1px solid var(--kcq-grid); }
.dates { margin-top: 20px; font-size: 13px; }
.rise { color: var(--kcq-up); }
.fall { color: var(--kcq-down); }
.cursor { stroke: var(--kcq-ink-soft); fill: var(--kcq-ink); }
.guide { transform-origin: right center; border-top: 1px dashed color-mix(in oklab, var(--kcq-ink) 32%, transparent); }
.endpoint {
  position: absolute;
  left: 100%;
  padding-left: clamp(12px, 2vw, 32px);
  width: var(--label-space);
  transform: translateY(-50%);
  display: grid;
  gap: 4px;
  font-weight: 500;
}
.endpoint strong { font: 600 clamp(24px, 2.35vw, 36px)/1.06 var(--kcq-font-display); letter-spacing: -0.03em; }
.benchmark strong, .comparison { color: var(--kcq-accent-ink); }
.tip {
  position: absolute;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--kcq-accent-ink);
  box-shadow: 0 0 0 5px var(--kcq-accent-wash);
  pointer-events: none;
}
@media (max-width: 720px) {
  .agent-chart { border-radius: 18px; font-size: 12px; --label-space: 80px; padding: 20px 14px; }
  figcaption { gap: 10px; }
  .symbol strong { font-size: 16px; }
  .symbol img { width: 24px; height: 24px; }
  .symbol { gap: 8px; }
  .quote { flex-direction: column-reverse; align-items: flex-end; gap: 4px; }
  .quote strong { font-size: 20px; }
  .plot { height: 196px; margin-top: 16px; }
  .dates span:nth-child(even) { display: none; }
  .dates { font-size: 11px; gap: 0; margin-top: 16px; }
  .endpoint { padding-left: 8px; font-size: 11px; }
  .endpoint strong { font-size: 17px; }
  .tip { width: 5px; height: 5px; }
}
</style>
