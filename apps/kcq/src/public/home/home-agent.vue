<!-- 对比图随自然滚动展开，工具调用明细与可复制示例按需查看。 -->
<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import facts from "virtual:kcq-facts";
import { computed, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import KcqIcon, { type IconName } from "../components/kcq-icon.vue";
import AgentChart from "./agent/agent-chart.vue";
import { series } from "./agent/series";
import { tradingDate } from "./hero/bars";

const { t } = useI18n();

const DOCK_ITEMS = [
  { key: "agent", href: "#agent", active: true },
  { key: "summary", href: "#summary", active: false },
  { key: "ideas", href: "#ideas", active: false },
  { key: "performance", href: "#performance", active: false },
  { key: "scripts", href: "#developers", active: false },
] as const;

const METRIC_ICONS: readonly IconName[] = ["grid", "search", "spark", "bell"];
/** 图表工具注册表测试会校验这组调用及其顺序。 */
const calls = [
  { tool: "drawings_list" },
  { tool: "drawings_write" },
  { tool: "instruments_query" },
  { tool: "comparisons_write" },
] as const;

const chips = computed(() => calls.map((_, index) => t(`home.agent.chips.${index}`)));
const { copy, copied, text: copiedText } = useClipboard({ copiedDuring: 1600, legacy: true });
const expanded = shallowRef(false);
</script>
<template>
  <section id="agent" class="band tv-features-band" aria-labelledby="agent-heading">
    <div class="container tv-features-stack">
      <nav class="tv-pill-dock-wrap" :aria-label="t('home.agent.dockLabel')">
        <div class="tv-pill-dock">
          <a
            v-for="item in DOCK_ITEMS"
            :key="item.key"
            :href="item.href"
            class="tv-dock-item"
            :data-active="item.active || undefined"
          >
            {{ t(`home.agent.dock.${item.key}`) }}
          </a>
        </div>
      </nav>

      <header class="tv-section-header">
        <h2 id="agent-heading" class="t-tv-section">
          <span>{{ t("home.agent.line1") }}</span>
          <span class="t-tv-gradient">{{ t("home.agent.line2") }}</span>
        </h2>
        <p class="t-lede tv-section-lede">{{ t("home.agent.prompt") }}</p>
      </header>

      <AgentChart />
      <div class="trace">
        <div class="trace-line">
          <span>{{ t("home.agent.note", { date: tradingDate(series.bars.at(-1)!.timestamp) }) }}</span>
          <button type="button" :aria-expanded="expanded" aria-controls="tool-trace" @click="expanded = !expanded">
            {{ t("home.agent.trace") }} <KcqIcon name="arrow" :size="14" />
          </button>
        </div>
        <div v-show="expanded" id="tool-trace" class="trace-body">
          <div>
            <h3>{{ t("home.agent.tools") }}</h3>
            <ol>
              <li v-for="(call, index) in calls" :key="call.tool">
                <code>{{ call.tool }}</code>
                <span>{{ t(`home.agent.safety.${facts.tools.safety[call.tool]}`) }} · {{ t(`home.agent.results.${index}`) }}</span>
              </li>
            </ol>
          </div>
          <div>
            <h3>{{ t("home.agent.chipsLabel") }}</h3>
            <button v-for="chip in chips" :key="chip" type="button" @click="copy(chip)">
              {{ chip }} <KcqIcon :name="copied && copiedText === chip ? 'check' : 'copy'" :size="16" />
            </button>
            <span class="visually-hidden" aria-live="polite">{{ copied ? t("home.agent.chipCopied") : "" }}</span>
          </div>
        </div>
      </div>
      <div class="tv-minimal-cols">
        <div v-for="(icon, index) in METRIC_ICONS" :key="icon" class="tv-minimal-col">
          <span class="tv-minimal-icon" aria-hidden="true"><KcqIcon :name="icon" :size="22" /></span>
          <h3 class="tv-minimal-title">{{ t(`home.agent.metrics.${index}.title`) }}</h3>
          <p class="tv-minimal-body">{{ t(`home.agent.metrics.${index}.body`) }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.tv-features-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  --section-gap: clamp(36px, 5vw, 64px);
  gap: var(--section-gap);
  min-width: 0;
}

/* TradingView Floating Glass Pill Dock */
.tv-pill-dock-wrap {
  display: flex;
  justify-content: center;
  min-width: 0;
}
.tv-pill-dock {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 5px;
  border: 1px solid var(--kcq-rule);
  border-radius: 36px;
  background: var(--kcq-dock-bg);
  backdrop-filter: blur(8px);
}
.tv-pill-dock::-webkit-scrollbar {
  display: none;
}
.tv-dock-item {
  flex: none;
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 16px;
  border-radius: 30px;
  color: var(--kcq-ink-soft);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}
.tv-dock-item[data-active] {
  background: var(--kcq-ink);
  color: var(--kcq-page);
  font-weight: 600;
}
@media (hover: hover) and (pointer: fine) {
  .tv-dock-item:not([data-active]):hover {
    color: var(--kcq-ink);
    background: var(--kcq-hover);
    text-decoration: none;
  }
}

.tv-section-header {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 18px;
  max-width: 54rem;
  margin-inline: auto;
}
.tv-section-header h2 {
  display: grid;
  justify-items: center;
  gap: 4px;
}
.tv-section-header h2 span {
  display: block;
  padding-bottom: 0.05em;
}
.tv-section-lede {
  max-width: 40rem;
  text-wrap: balance;
}

/* 4 Borderless Minimal Columns (exact match to TradingView /features/ fold 4) */
.tv-minimal-cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px 24px;
}
@media (min-width: 640px) {
  .tv-minimal-cols {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 1024px) {
  .tv-minimal-cols {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.tv-minimal-col {
  display: grid;
  align-content: start;
  gap: 10px;
}
.tv-minimal-icon {
  display: inline-flex;
  color: var(--kcq-ink);
  margin-bottom: 4px;
}
.tv-minimal-title {
  font-size: 18px;
  line-height: 1.3;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-minimal-body {
  font-size: 14px;
  line-height: 1.55;
  color: var(--kcq-ink-soft);
}

.trace button, .trace-line, .trace h3 {
  display: flex;
  align-items: center;
  gap: 10px;
}
.trace button {
  min-height: 44px;
  background: transparent;
  border: 0;
  padding: 0;
  text-align: start;
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.trace { margin-top: calc(8px - var(--section-gap)); font-size: 13px; color: var(--kcq-ink-soft); }
.trace-line, .trace h3 { flex-wrap: wrap; justify-content: space-between; }
.trace-line button { color: var(--kcq-ink); gap: 6px; font-weight: 500; }
.trace-line [aria-expanded="true"] svg { transform: rotate(90deg); }
.trace-body { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding-top: 20px; }
.trace h3 { color: var(--kcq-ink); font-size: 16px; min-height: 44px; margin-bottom: 8px; }
.trace-body li, .trace-body > div > button {
  display: flex;
  align-items: center;
  min-height: 44px;
  width: 100%;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px;
  padding: 8px 0;
  border-bottom: 1px solid var(--kcq-rule);
}
.trace code { color: var(--kcq-ink); font-family: var(--kcq-font-mono); }
@media (hover: hover) {
  .trace button:hover { color: var(--kcq-accent-ink); }
}
@media (max-width: 720px) {
  .trace-body { grid-template-columns: minmax(0, 1fr); }
  .trace-line { gap: 0; }
  .tv-dock-item { min-height: 40px; padding: 0 12px; }
}
</style>
