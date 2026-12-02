<!--
  Architectural Closing CTA:
  - Electric Blue Candle-Chevron K emblem framed in concentric hairlines over a restrained radial
    blue atmosphere (replacing the legacy WebGPU poster).
  - Pill primary CTA to `/app` and secondary link to GitHub.
-->
<script setup lang="ts">
import { useId } from "vue";
import { useI18n } from "vue-i18n";
import { glyphPath256 } from "../brand/glyph";
import KcqIcon from "../components/kcq-icon.vue";
import PageSection from "../components/page-section.vue";
import { LINKS } from "../links";
import { APP_PATH } from "../routes";

const { t } = useI18n();
const frostId = `kcq-cta-frost-${useId()}`;
const path256 = glyphPath256();
</script>
<template>
  <PageSection id="start" :heading="t('home.cta.heading')" :lede="t('home.cta.body')" layout="center" closing>
    <template #kicker>
      <div class="cta-emblem" aria-hidden="true">
        <svg viewBox="0 0 256 256" width="64" height="64">
          <defs>
            <linearGradient :id="frostId" x1="0" y1="0" x2="0" y2="1">
              <stop stop-color="#FFFFFF" stop-opacity="0.98" />
              <stop offset="0.65" stop-color="#F7F9FB" stop-opacity="0.93" />
              <stop offset="1" stop-color="#EDF1F5" stop-opacity="0.88" />
            </linearGradient>
          </defs>
          <circle cx="128" cy="128" r="124" fill="#2962FF" />
          <g transform="translate(54 54) scale(0.58)">
            <path :fill="`url(#${frostId})`" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="0.9" :d="path256" />
          </g>
        </svg>
      </div>
    </template>
    <template #head>
      <div class="cta-actions">
        <a class="button button-primary cta-pill" :href="APP_PATH">
          {{ t("home.cta.primary") }}
          <KcqIcon class="button-arrow" name="arrow" />
        </a>
        <a class="button button-quiet cta-pill" :href="LINKS.github" rel="noopener">
          {{ t("home.cta.github") }}
          <KcqIcon name="external" :size="14" />
        </a>
      </div>
    </template>
  </PageSection>
</template>
<style scoped>
.cta-emblem {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 88px;
  height: 88px;
  margin-bottom: var(--klc-space-12);
  border-radius: var(--klc-radius-full);
  border: 1px solid color-mix(in oklab, var(--kcq-accent) 32%, var(--kcq-rule));
  background: radial-gradient(
    circle,
    color-mix(in oklab, var(--kcq-accent) 22%, transparent) 0%,
    transparent 72%
  );
  box-shadow: 0 0 48px color-mix(in oklab, var(--kcq-accent) 24%, transparent);
}
.cta-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--klc-space-12);
  margin-top: var(--klc-space-16);
}
.cta-pill {
  border-radius: var(--klc-radius-full);
  padding-inline: var(--klc-space-24);
  min-height: 44px;
}
</style>
