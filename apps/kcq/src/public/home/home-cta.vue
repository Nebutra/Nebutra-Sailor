<!--
  Fold 6 — TradingView Cosmic Horizon Closing CTA + 3-Column Vertical Accent-Bar Portal:
  - Monumental centered `.t-tv-section` H2 (`先看清，再出手` / `Look first. Then leap.`) + high-contrast
    pill CTA over a deep Electric Blue → Ultraviolet horizon glow.
  - Exact `tv-lwc-06-cta.png` 3-column vertical accent-bar links (`border-left: 2px solid #5B8CFF`).
-->
<script setup lang="ts">
import { computed, useId } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";
import { glyphPath256 } from "../brand/glyph";
import KcqIcon from "../components/kcq-icon.vue";
import { docsPath, LINKS } from "../links";
import { APP_PATH, publicPath } from "../routes";
import { usePublicLocale } from "../state/use-public-locale";

const { t } = useI18n();
const { locale } = usePublicLocale();
const frostId = `kcq-cta-frost-${useId()}`;
const path256 = glyphPath256();

const portals = computed(() => [
  {
    title: t("home.cta.portals.benchmark.title"),
    body: t("home.cta.portals.benchmark.body"),
    link: t("home.cta.portals.benchmark.link"),
    to: publicPath("benchmark", locale.value),
    external: false,
  },
  {
    title: t("home.cta.portals.docs.title"),
    body: t("home.cta.portals.docs.body"),
    link: t("home.cta.portals.docs.link"),
    href: docsPath(locale.value),
    external: false,
  },
  {
    title: t("home.cta.portals.investors.title"),
    body: t("home.cta.portals.investors.body"),
    link: t("home.cta.portals.investors.link"),
    to: publicPath("investors", locale.value),
    external: false,
  },
]);
</script>
<template>
  <section id="start" class="band band-closing tv-closing" aria-labelledby="start-heading">
    <div class="tv-closing-horizon" aria-hidden="true" />
    <div class="container tv-closing-stack">
      <div class="tv-closing-hero">
        <div class="cta-emblem" aria-hidden="true">
          <svg viewBox="0 0 256 256" width="60" height="60">
            <defs>
              <linearGradient :id="frostId" x1="0" y1="0" x2="0" y2="1">
                <stop stop-color="#FFFFFF" stop-opacity="0.98" />
                <stop offset="0.65" stop-color="#F7F9FB" stop-opacity="0.93" />
                <stop offset="1" stop-color="#EDF1F5" stop-opacity="0.88" />
              </linearGradient>
            </defs>
            <circle cx="128" cy="128" r="124" fill="#2962FF" />
            <g transform="translate(54 54) scale(0.58)">
              <path
                :fill="`url(#${frostId})`"
                stroke="#FFFFFF"
                stroke-opacity="0.18"
                stroke-width="0.9"
                :d="path256"
              />
            </g>
          </svg>
        </div>

        <h2 id="start-heading" class="t-tv-section tv-closing-h2">
          {{ t("home.cta.heading") }}
        </h2>
        <p class="t-lede tv-closing-lede">{{ t("home.cta.body") }}</p>

        <div class="cta-actions">
          <a class="button button-contrast cta-pill" :href="APP_PATH">
            <span>{{ t("home.cta.primary") }}</span>
            <KcqIcon class="button-arrow" name="arrow" />
          </a>
          <a class="button button-quiet cta-pill" :href="LINKS.github" rel="noopener">
            <span>{{ t("home.cta.github") }}</span>
            <KcqIcon name="external" :size="14" />
          </a>
        </div>
      </div>

      <!-- TradingView 3-Column Vertical Accent-Bar Portal (tv-lwc-06-cta.png) -->
      <div class="tv-accent-cols">
        <div v-for="item in portals" :key="item.title" class="tv-accent-col">
          <h3 class="tv-accent-title">{{ item.title }}</h3>
          <p class="tv-accent-body">{{ item.body }}</p>
          <RouterLink v-if="item.to" :to="item.to" class="tv-accent-link">
            <span>{{ item.link }}</span>
            <KcqIcon name="arrow" :size="13" class="button-arrow" />
          </RouterLink>
          <a v-else :href="item.href" class="tv-accent-link">
            <span>{{ item.link }}</span>
            <KcqIcon name="arrow" :size="13" class="button-arrow" />
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.tv-closing {
  position: relative;
  overflow: clip;
}
.tv-closing-horizon {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    52rem 22rem at 50% 34%,
    rgba(41, 98, 255, 0.28),
    rgba(124, 77, 255, 0.18) 46%,
    transparent 82%
  );
}
:root[data-theme="light"] .tv-closing-horizon {
  background: radial-gradient(
    52rem 22rem at 50% 34%,
    rgba(41, 98, 255, 0.1),
    rgba(101, 31, 255, 0.06) 46%,
    transparent 82%
  );
}
.tv-closing-stack {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(48px, 7vw, 88px);
}
.tv-closing-hero {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 18px;
  max-width: 52rem;
  margin-inline: auto;
}
.cta-emblem {
  display: inline-grid;
  place-items: center;
  width: 84px;
  height: 84px;
  margin-bottom: 6px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklab, var(--kcq-accent) 42%, var(--kcq-rule));
  background: radial-gradient(circle, rgba(41, 98, 255, 0.25), transparent 72%);
}
.tv-closing-lede {
  max-width: 36rem;
}
.cta-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
}
.cta-pill {
  border-radius: 999px;
  padding-inline: 28px;
  min-height: 48px;
  font-size: 15px;
}

/* 3-Column Vertical Accent-Bar Links (exact match to TradingView /lightweight-charts/ bottom) */
.tv-accent-cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px;
}
@media (min-width: 768px) {
  .tv-accent-cols {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 32px;
  }
}
.tv-accent-col {
  display: grid;
  align-content: space-between;
  gap: 12px;
  padding-left: 20px;
  border-left: 2px solid #7c4dff;
}
.tv-accent-title {
  font-family: var(--kcq-font-display);
  font-size: clamp(20px, 2.2vw, 26px);
  line-height: 1.25;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-accent-body {
  font-size: 15px;
  line-height: 1.55;
  color: var(--kcq-ink-2);
}
.tv-accent-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  font-size: 15px;
  font-weight: 600;
  color: var(--kcq-accent-text);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-accent-link:hover {
    text-decoration: underline;
  }
}
</style>
