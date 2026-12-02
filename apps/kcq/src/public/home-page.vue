<!--
  TradingView-Grade 6-Fold Cinema Architecture:
  1. HomeHero: Monumental 108px cosmic hero + rising multi-tab Superchart workstation bezel
  2. HomeMarketSummary: Live 68% : 32% interactive Superchart + Watchlist split
  3. HomeAgent: /features/ floating glass pill dock + 4 minimal icon columns + 32px stacked AI tour
  4. HomeWorkstation: Proactive Supercharts Labs & Roadmap (#428–#431) + data routing strip
  5. HomeRendering: Subpixel DPR rendering precision loupe
  6. HomeDevelopers + HomeCta: /lightweight-charts/ twin portal cards, Shiki code & 3-column accent close
-->
<script setup lang="ts">
import HomeAgent from "./home/home-agent.vue";
import HomeCta from "./home/home-cta.vue";
import HomeDevelopers from "./home/home-developers.vue";
import HomeHero from "./home/home-hero.vue";
import HomeMarketSummary from "./home/home-market-summary.vue";
import HomeRendering from "./home/home-rendering.vue";
import HomeWorkstation from "./home/home-workstation.vue";
</script>
<template>
  <main id="main" class="home-page">
    <HomeHero />
    <HomeMarketSummary />
    <HomeAgent />
    <HomeWorkstation />
    <HomeRendering />
    <HomeDevelopers />
    <HomeCta />
  </main>
</template>
<style scoped>
.home-page {
  --kcq-band-space: clamp(56px, 7vw, 96px);
}
</style>
