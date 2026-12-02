<!--
  The lockup: canonical Electric Blue (`#2962FF`) solid disc with frosted-glass Candle-Chevron K
  + the `KLineChartQuant` wordmark in Outfit 600. The name is never translated. `endorsed` adds
  "Powered by" + the Nebutra wordmark (the official mark, never typed text), which appears only
  outside workspace chrome (Sailor ADR kcq-brand-architecture).
-->
<script setup lang="ts">
import { brand } from "@nebutra/brand/metadata";
import { useId } from "vue";
import { glyphPath256 } from "../brand/glyph";
import NebutraWordmark from "./nebutra-wordmark.vue";

/** `endorsed` is the localized lead-in ("Powered by"); the endorser is always the Nebutra wordmark. */
defineProps<{ endorsed?: string }>();
const path256 = glyphPath256();
const frostId = `kcq-mark-frost-${useId()}`;
</script>
<template>
  <span class="brand-mark">
    <svg class="brand-glyph" viewBox="0 0 256 256" width="20" height="20" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient :id="frostId" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#FFFFFF" stop-opacity="0.97" />
          <stop offset="0.65" stop-color="#F7F9FB" stop-opacity="0.92" />
          <stop offset="1" stop-color="#EDF1F5" stop-opacity="0.86" />
        </linearGradient>
      </defs>
      <circle cx="128" cy="128" r="124" fill="#2962FF" />
      <g transform="translate(54 54) scale(0.58)">
        <path :fill="`url(#${frostId})`" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="0.9" :d="path256" />
      </g>
    </svg>
    <span class="brand-word" translate="no">KLineChartQuant</span>
    <a
      v-if="endorsed"
      class="brand-endorse"
      :href="`https://${brand.domains.landing}`"
      rel="noopener"
      translate="no"
    >
      <span>{{ endorsed }}</span>
      <NebutraWordmark :label="brand.name" />
    </a>
  </span>
</template>
<style scoped>
.brand-mark {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px var(--klc-space-8);
  min-width: 0;
  color: var(--kcq-ink);
}
.brand-glyph {
  display: block;
  flex: none;
}
.brand-word {
  font-family: var(--kcq-font-display);
  font-weight: 600;
  font-size: var(--klc-text-label-16-font-size);
  line-height: var(--klc-text-label-16-line-height);
  letter-spacing: -0.02em;
}
.brand-endorse {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  font-size: var(--klc-text-label-13-font-size);
  line-height: var(--klc-text-label-13-line-height);
  color: var(--kcq-ink-2);
  text-decoration: none;
  transition: color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.brand-endorse:focus-visible {
  color: var(--kcq-ink);
}
@media (hover: hover) and (pointer: fine) {
  .brand-endorse:hover {
    color: var(--kcq-ink);
  }
}
@media (pointer: coarse) {
  .brand-endorse {
    min-height: var(--klc-density-comfortable);
  }
}
.brand-endorse :deep(.nebutra-wordmark) {
  /* Optical match to the 13px label: the wordmark's cap height sits on the text's x-height band. */
  height: 0.8em;
  transform: translateY(0.04em);
}
</style>
