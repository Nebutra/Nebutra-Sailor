<!--
  TradingView-Modeled 7-Section Homepage Architecture:
  1. HomeHero: Monumental display H1 + 16:10 live multi-tab KCQ Superchart workstation cropped across Fold 1
  2. HomeMarketSummary: 68% : 32% interactive Superchart + Watchlist + 3-up cross-asset pulse mini-charts
  3. HomeIdeas: Multi-market quote strip + Editorial Chart Ideas & Pine Indicator Script cards
  4. HomeAgent: /features/ floating glass pill dock + 4 minimal icon columns + 32px stacked AI console tour
  5. HomePerformance: /lightweight-charts/ frame-time KPIs + interactive CompareFigure benchmark
  6. HomeDevelopers: Twin GitHub/Docs portal cards, Shiki SDK tabs, BYOK trust & market-data connectors
  7. HomeCta: Cosmic horizon closing manifesto + 3-column vertical-accent portal links
-->
<script setup lang="ts">
import HomeAgent from "./home/home-agent.vue";
import HomeCta from "./home/home-cta.vue";
import HomeDevelopers from "./home/home-developers.vue";
import HomeHero from "./home/home-hero.vue";
import HomeIdeas from "./home/home-ideas.vue";
import HomeMarketSummary from "./home/home-market-summary.vue";
import HomePerformance from "./home/home-performance.vue";
</script>
<template>
  <main id="main" class="home-page">
    <HomeHero />
    <HomeMarketSummary />
    <HomeIdeas />
    <HomeAgent />
    <HomePerformance />
    <HomeDevelopers />
    <HomeCta />
  </main>
</template>
<style scoped>
.home-page {
  --kcq-band-space: clamp(56px, 7vw, 96px);
}
</style>
