<!--
  Fold 2 — TradingView `市场摘要` (Market Summary) Section:
  - Hosts the live 68% : 32% interactive Superchart + Watchlist split (`HeroChart`).
-->
<script setup lang="ts">
import HeroChart from "./hero/hero-chart.vue";
</script>
<template>
  <section id="summary" class="band tv-summary-band" aria-labelledby="summary-heading">
    <div class="container">
      <HeroChart />
    </div>
  </section>
</template>
<style scoped>
.tv-summary-band {
  padding-top: clamp(24px, 4vw, 48px);
}
</style>
