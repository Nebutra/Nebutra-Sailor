<!--
  Section 5 — TradingView `/lightweight-charts/` Performance & Multi-Backend Engine (`#performance`):
  - Modeled on `tv-lwc-05-perf.png` ("顶级性能，小巧封装" / "Top-notch performance") paired with
    KCQ's reproducible headless-Chromium benchmark (`CompareFigure` + `highlights(COMPARE_RUN)`).
  - Zero invented claims: every number comes directly from the committed `compare-run.json`.
-->
<script setup lang="ts">
import facts from "virtual:kcq-facts";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";
import CompareFigure from "../benchmark/compare-figure.vue";
import { COMPARE_RUN, highlights } from "../benchmark/compare-run";
import KcqIcon from "../components/kcq-icon.vue";
import { publicPath } from "../routes";
import { usePublicLocale } from "../state/use-public-locale";

const { t } = useI18n();
const { locale, intl } = usePublicLocale();
const stats = highlights(COMPARE_RUN);

const kpis = computed(() => [
  {
    value: `${stats.best.scenario.mainThreadMsPerFrame.toFixed(2)} ms`,
    label: t("home.performance.kpis.frame", {
      bars: stats.bars.toLocaleString(intl.value),
      lines: stats.lines,
    }),
  },
  {
    value: `<${stats.share}%`,
    label: t("home.performance.kpis.budget", {
      budget: COMPARE_RUN.configuration.refreshIntervalMs.toFixed(1),
    }),
  },
  {
    value: `${stats.ratio.toFixed(1)}×`,
    label: t("home.performance.kpis.lighter", {
      library: stats.heaviest.subject.library,
    }),
  },
  {
    value: String(facts.backends.names.length),
    unit: "WebGPU · WebGL · Canvas",
    label: t("home.performance.kpis.backends"),
  },
]);
</script>
<template>
  <section id="performance" class="band tv-perf-band" aria-labelledby="performance-heading">
    <div class="container tv-perf-stack">
      <header class="tv-perf-head">
        <h2 id="performance-heading" class="t-tv-section">
          <span>{{ t("home.performance.line1") }}</span>
          <span class="t-tv-gradient">{{ t("home.performance.line2") }}</span>
        </h2>
        <p class="t-lede tv-perf-lede">
          {{
            t("home.performance.body", {
              bars: stats.bars.toLocaleString(intl),
              lines: stats.lines,
              ms: stats.best.scenario.mainThreadMsPerFrame.toFixed(2),
            })
          }}
        </p>

        <RouterLink class="button button-contrast tv-perf-cta" :to="publicPath('benchmark', locale)">
          <span>{{ t("home.performance.cta") }}</span>
          <KcqIcon class="button-arrow" name="arrow" />
        </RouterLink>
      </header>

      <!-- 4 TradingView-Style Borderless Tabular Proof Columns -->
      <dl class="tv-perf-kpis">
        <div v-for="kpi in kpis" :key="kpi.label" class="tv-perf-kpi tv-card">
          <dd class="tv-perf-val t-num">
            <strong>{{ kpi.value }}</strong>
            <span v-if="kpi.unit" class="tv-perf-unit" translate="no">{{ kpi.unit }}</span>
          </dd>
          <dt class="tv-perf-label">{{ kpi.label }}</dt>
        </div>
      </dl>

      <!-- Live Interactive Benchmark Figure (tier & MA switcher with FLIP re-ranking) -->
      <CompareFigure />
    </div>
  </section>
</template>
<style scoped>
.tv-perf-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(32px, 4.5vw, 52px);
  min-width: 0;
}
.tv-perf-head {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 18px;
  max-width: 54rem;
  margin-inline: auto;
}
.tv-perf-head h2 {
  display: grid;
  justify-items: center;
  gap: 4px;
}
.tv-perf-head h2 span {
  display: block;
  padding-bottom: 0.05em;
}
.tv-perf-lede {
  max-width: 44rem;
}
.tv-perf-cta {
  margin-top: 4px;
  min-height: 46px;
  padding-inline: 26px;
  border-radius: 999px;
  font-size: 15px;
}

.tv-perf-kpis {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  min-width: 0;
}
@media (min-width: 640px) {
  .tv-perf-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 1024px) {
  .tv-perf-kpis {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.tv-perf-kpi {
  display: grid;
  align-content: start;
  gap: 8px;
  min-width: 0;
  padding: 22px 24px;
  border-radius: 20px;
}
.tv-perf-val {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
}
.tv-perf-val strong {
  font-family: var(--kcq-font-display);
  font-size: clamp(28px, 3.2vw, 38px);
  line-height: 1.05;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--kcq-ink);
}
.tv-perf-unit {
  font-family: var(--kcq-font-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--kcq-accent-text);
}
.tv-perf-label {
  font-size: 14px;
  line-height: 1.55;
  color: var(--kcq-ink-2);
}
</style>
