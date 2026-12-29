<!-- 投资人页按产品体验、技术原理和合作方式组织。 -->
<script setup lang="ts">
import { useHead } from "@unhead/vue";
// The same file public.css loads for Geist on the public pages: one hashed asset.
import geistFont from "./brand/kcq-geist-latin.woff2?url";
import InvestorsAsk from "./investors/investors-ask.vue";
import InvestorsAudience from "./investors/investors-audience.vue";
import InvestorsCadence from "./investors/investors-cadence.vue";
import InvestorsHero from "./investors/investors-hero.vue";
import InvestorsModel from "./investors/investors-model.vue";
import InvestorsProduct from "./investors/investors-product.vue";
import InvestorsRoadmap from "./investors/investors-roadmap.vue";
import InvestorsShifts from "./investors/investors-shifts.vue";
import InvestorsTeam from "./investors/investors-team.vue";
import InvestorsTools from "./investors/investors-tools.vue";

/**
 * This page's largest paint is the headline, and the first frame waits on the copy face the
 * layout asks for; preloading it starts with the document instead of after style resolution.
 * (No mono in the first view any more, so only the copy face.)
 */
const preload = (href: string) => ({
  rel: "preload" as const,
  href,
  as: "font" as const,
  type: "font/woff2",
  crossorigin: "anonymous" as const,
});
useHead({ link: [preload(geistFont)] });
</script>
<template>
  <main id="main">
    <InvestorsHero />
    <InvestorsShifts />
    <InvestorsTools />
    <InvestorsProduct />
    <InvestorsCadence />
    <InvestorsModel />
    <InvestorsAudience />
    <InvestorsRoadmap />
    <InvestorsTeam />
    <InvestorsAsk />
  </main>
</template>
