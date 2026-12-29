<!-- 首页和报告共用场景、排序与毫秒刻度，概览随当前选择计算。 -->
<script setup lang="ts">
import { computed, type Ref, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import { useReveal } from "../motion/use-reveal";
import { usePublicLocale } from "../state/use-public-locale";
import { axisTicks, COMPARE_RUN, type CompareRow, compareScene, roundRange } from "./compare-run";

defineProps<{ overview?: boolean }>();
const { t } = useI18n();
const { intl } = usePublicLocale();
const { visibleBars, maLines, refreshIntervalMs, sampleFrames, rounds } = COMPARE_RUN.configuration;
// The heaviest scene opens the figure: the most bars and indicators on screen is what a chart engine is for.
const bars = shallowRef(Math.max(...visibleBars));
const lines = shallowRef(Math.max(...maLines));
const scene = computed(() => compareScene(COMPARE_RUN, bars.value, lines.value));
const hz = Math.round(1000 / refreshIntervalMs);
/** The figure's two switches, in reading order: how many bars, then how many indicators over them. */
const switches = [
  { id: "bars", values: visibleBars, model: bars, label: "benchmark.figure.tiers", option: "benchmark.figure.tier" },
  { id: "lines", values: maLines, model: lines, label: "benchmark.figure.lines", option: "benchmark.figure.line" },
];
const ticks = axisTicks(COMPARE_RUN);
const axisMax = ticks[ticks.length - 1];
const figure = shallowRef<HTMLElement>();
const { state } = useReveal(figure);

const count = (value: number) => value.toLocaleString(intl.value);
const ms = (value: number) => value.toFixed(2);
/** A row's bar and round range as fractions of the axis, for the CSS. */
function geometry(row: CompareRow, index: number) {
  const { low, high } = roundRange(row.scenario);
  return {
    "--i": index,
    "--share": row.scenario.mainThreadMsPerFrame / axisMax,
    "--low": low / axisMax,
    "--high": high / axisMax,
  };
}

/** Arrow, Home and End move the selection inside the radiogroup (WAI-ARIA radio pattern). */
function onKey(event: KeyboardEvent, values: number[], model: Ref<number>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step && event.key !== "Home" && event.key !== "End") return;
  event.preventDefault();
  const current = values.indexOf(model.value);
  const index =
    event.key === "Home" ? 0 : event.key === "End" ? values.length - 1 : (current + (step ?? 0) + values.length) % values.length;
  model.value = values[index];
  const group = event.currentTarget;
  if (!(group instanceof HTMLElement)) return;
  group.querySelectorAll<HTMLElement>('[role="radio"]')[index]?.focus();
}
</script>
<template>
  <figure
    ref="figure"
    class="compare benchmark-plot"
    :data-overview="overview || undefined"
    :data-reveal="state"
  >
    <figcaption class="compare-caption">
      <span class="t-label">{{ t("benchmark.figure.caption") }}</span>
      <span class="t-ui compare-hint">{{ t("benchmark.figure.lower") }}</span>
    </figcaption>
    <div class="settings">
      <div v-if="overview" class="summary" aria-live="polite" aria-atomic="true">
        <div class="renderer">
          <img src="/favicon.svg" width="22" height="22" alt="" />
          <span>{{ t("home.performance.best") }}</span>
          <strong>{{ scene.best.subject.renderer }}</strong>
        </div>
        <p class="timing">
          {{ ms(scene.best.scenario.mainThreadMsPerFrame) }}<span>ms</span>
        </p>
        <div class="budget">
          <span>{{ t("home.performance.budget", { hz }) }}</span>
          <strong class="t-num">{{ scene.budgetPercent.toFixed(1) }}%</strong>
        </div>
        <div class="meter" aria-hidden="true">
          <span :style="{ width: scene.budgetPercent + '%' }" />
        </div>
      </div>
      <div class="switches">
        <div
          v-for="control in switches"
          :key="control.id"
          class="tier-switch"
          role="radiogroup"
          :aria-label="t(control.label)"
          @keydown="onKey($event, control.values, control.model)"
        >
          <button
            v-for="value in control.values"
            :key="value"
            type="button"
            role="radio"
            class="tier-option t-ui t-num"
            :aria-checked="control.model.value === value"
            :tabindex="control.model.value === value ? 0 : -1"
            @click="control.model.value = value"
          >
            {{ t(control.option, { count: count(value) }) }}
          </button>
        </div>
      </div>
    </div>
    <TransitionGroup tag="ol" name="compare-row" class="compare-rows">
      <li
        v-for="(row, index) in scene.rows"
        :key="row.subject.id"
        class="compare-row reveal-item"
        :data-kcq="row.kcq || undefined"
        :data-best="row === scene.best || undefined"
        :style="geometry(row, index)"
      >
        <span class="row-name">
          <span class="row-library">{{ row.subject.library }}</span>
          <span class="row-renderer t-ui">{{ row.subject.renderer }}</span>
        </span>
        <span class="row-track" aria-hidden="true"><span class="row-fill" /><span class="row-range" /></span>
        <span class="row-value t-num">{{ ms(row.scenario.mainThreadMsPerFrame) }}<span class="row-unit">ms</span></span>
      </li>
    </TransitionGroup>
    <p class="compare-note t-ui">
      <span>{{ t("benchmark.figure.note", { frames: count(sampleFrames), rounds }) }}</span>
      <span v-if="overview" class="machine">{{ COMPARE_RUN.environment.cpu }} · {{ COMPARE_RUN.environment.browser }}</span>
    </p>
  </figure>
</template>
<style scoped>
.compare {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas: "caption" "settings" "rows" "note";
  gap: 24px;
  min-width: 0;
  margin: 0;
  text-align: start;
  color: var(--kcq-ink);
  font-variant-numeric: tabular-nums;
}
.compare:not([data-overview]) {
  padding: clamp(16px, 3vw, 40px);
  background: var(--kcq-surface);
  border: 1px solid var(--kcq-rule);
  border-radius: 20px;
}
[data-overview] { padding-top: clamp(24px, 4vw, 52px); }
.compare-caption, .renderer, .budget, .row-name, .compare-note {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
}
.compare-caption { grid-area: caption; justify-content: space-between; }
.compare-caption .t-label { font-size: 17px; font-weight: 600; }
.compare-hint, .compare-note, .row-renderer, .renderer, .budget, .row-unit {
  color: var(--kcq-ink-soft);
  font-size: 13px;
}
.settings {
  grid-area: settings;
  display: grid;
  align-content: start;
  gap: 28px;
  min-width: 0;
}
.renderer { font-size: 14px; gap: 6px 8px; }
.renderer strong { color: var(--kcq-ink); font-weight: 600; }
.timing {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font: 600 clamp(64px, 7.6vw, 104px) / 1 var(--kcq-font-display);
  letter-spacing: -0.055em;
  margin: 16px 0 24px;
}
.timing span {
  color: var(--kcq-ink-soft);
  font-size: 0.36em;
  font-weight: 500;
  letter-spacing: -0.03em;
}
.budget { justify-content: space-between; font-size: 14px; }
.budget strong { color: var(--kcq-accent-ink); font-weight: 600; }
.meter, .row-track {
  position: relative;
  border-radius: var(--klc-radius-full);
  background: var(--kcq-hover);
  height: 6px;
}
.meter { margin-top: 10px; overflow: hidden; }
.meter span {
  display: block;
  height: 100%;
  background: var(--kcq-accent);
  transition: width var(--kcq-motion-medium) ease-out;
}
.switches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  min-width: 0;
}
.tier-switch {
  display: flex;
  flex: 1 0 auto;
  padding: 3px;
  gap: 2px;
  background: var(--kcq-hover);
  border-radius: 12px;
}
.tier-option {
  flex: 1;
  min-height: 38px;
  border: 0;
  padding: 0 10px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: normal;
  white-space: nowrap;
  background: transparent;
  color: var(--kcq-ink-soft);
  cursor: pointer;
  transition: color var(--klc-motion-dur-fast), background-color var(--klc-motion-dur-fast);
}
.tier-option[aria-checked="true"] {
  background: var(--kcq-raised);
  color: var(--kcq-ink);
  box-shadow: inset 0 0 0 1px var(--kcq-rule-strong);
}
@media (hover: hover) {
  .tier-option:hover { color: var(--kcq-ink); }
}
@media (pointer: coarse), (max-width: 600px) {
  .tier-option { min-height: 44px; }
}

/* 每行的均值和库名共用基线，所有条形从相同的零点开始。 */
.compare-rows {
  grid-area: rows;
  position: relative;
  display: grid;
  gap: 22px;
  align-content: start;
  list-style: none;
  padding: 0;
  margin: 0;
}
.compare-row {
  --reveal-y: 6px;
  --reveal-stagger: 45ms;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 10px;
}
.row-name { align-items: baseline; gap: 0 10px; }
.row-library, .row-value { font-size: 16px; line-height: 1.35; font-weight: 500; }
.row-value { white-space: nowrap; font-weight: 600; }
.row-unit { margin-inline-start: 4px; font-weight: 400; }
.row-track {
  grid-column: 1 / -1;
  grid-row: 2;
  display: block;
  height: 8px;
}
.row-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: calc(var(--share) * 100%);
  border-radius: inherit;
  background: var(--kcq-ink-2);
  transition: width var(--kcq-motion-medium) ease-out;
}
[data-kcq] .row-fill { background: color-mix(in oklab, var(--kcq-accent) 72%, var(--kcq-accent-ink)); }
[data-best] .row-renderer, [data-best] .row-value { color: var(--kcq-accent-ink); }
[data-best] .row-fill { background: var(--kcq-accent); }
.row-range {
  position: absolute;
  top: 50%;
  left: calc(var(--low) * 100%);
  width: calc((var(--high) - var(--low)) * 100%);
  height: 10px;
  translate: 0 -50%;
  border-inline: 1px solid currentColor;
  background: linear-gradient(currentColor, currentColor) center / 100% 1px no-repeat;
  opacity: 0.8;
  transition: left var(--kcq-motion-medium) ease-out, width var(--kcq-motion-medium) ease-out;
}
.compare-row-move { transition: transform var(--kcq-motion-medium) var(--klc-motion-ease-out); }
.compare-note {
  grid-area: note;
  justify-content: space-between;
  padding-top: 18px;
  border-top: 1px solid var(--kcq-rule);
  line-height: 1.6;
}
@media (min-width: 960px) {
  [data-overview] {
    grid-template-areas: "settings caption" "settings rows" "note note";
    grid-template-columns: minmax(320px, 30%) minmax(0, 1fr);
    column-gap: clamp(64px, 9vw, 144px);
    row-gap: 28px;
  }
  [data-overview] .settings { align-content: space-between; }
  [data-overview] .switches { flex-direction: column; align-items: stretch; }
  [data-overview] .compare-note { margin-top: 16px; }
}
@media (max-width: 959px) {
  [data-overview] { grid-template-areas: "settings" "caption" "rows" "note"; }
  .summary {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    column-gap: 32px;
  }
  .renderer { grid-column: 1 / -1; }
  .timing { grid-row: 2 / 4; margin: 12px 0 0; }
  .budget { align-self: end; }
  .meter { align-self: start; }
}
@media (max-width: 600px) {
  .summary { display: block; }
  .timing { margin: 10px 0 16px; }
  .compare, .settings { gap: 20px; }
  .switches { flex-direction: column; align-items: stretch; gap: 6px; }
  .tier-option { padding: 0 4px; font-size: 12px; }
  .row-library, .row-value { font-size: 14px; }
  .row-renderer, .compare-note, .row-unit { font-size: 12px; }
  .row-name { gap: 0 6px; }
  .compare-rows { gap: 18px; }
  .row-track { height: 6px; }
  .compare-caption .t-label { font-size: 15px; }
}
</style>
