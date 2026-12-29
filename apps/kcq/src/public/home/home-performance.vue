<!-- 首页只展示当前测试场景，完整实验环境和原始数据在基准报告中。 -->
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";
import CompareFigure from "../benchmark/compare-figure.vue";
import KcqIcon from "../components/kcq-icon.vue";
import { publicPath } from "../routes";
import { usePublicLocale } from "../state/use-public-locale";

const { t } = useI18n();
const { locale } = usePublicLocale();
</script>

<template>
  <section id="performance" class="band" aria-labelledby="performance-heading">
    <div class="container">
      <header class="performance-head">
        <h2 id="performance-heading">{{ t("home.performance.heading") }}</h2>
        <RouterLink class="report" :to="publicPath('benchmark', locale)">
          {{ t("home.performance.cta") }} <KcqIcon name="arrow" />
        </RouterLink>
      </header>
      <CompareFigure overview />
    </div>
  </section>
</template>

<style scoped>
.performance-head, .report {
  display: flex;
  align-items: center;
}
.performance-head {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 20px;
  padding-bottom: clamp(20px, 3vw, 40px);
  border-bottom: 1px solid var(--kcq-rule);
}
h2 {
  font: 600 clamp(32px, 4.2vw, 60px) / 1.14 var(--kcq-font-display);
  letter-spacing: -0.035em;
  text-wrap: balance;
}
.report {
  gap: 6px;
  min-height: 44px;
  color: var(--kcq-ink-soft);
  font-size: 15px;
  font-weight: 500;
  white-space: nowrap;
}
.report:hover, .report:focus-visible { color: var(--kcq-accent-ink); }
@media (max-width: 540px) {
  h2 { font-size: 26px; }
  .report { font-size: 13px; gap: 3px; }
  .performance-head { padding-bottom: 12px; }
}
</style>
