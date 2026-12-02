<!--
  Subpixel Rendering Precision & Benchmark Showcase (`#rendering`):
  - Monumental centered `.t-tv-section` H2 + interactive real-pixel `PixelLoupe`.
-->
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";
import KcqIcon from "../components/kcq-icon.vue";
import { publicPath } from "../routes";
import { usePublicLocale } from "../state/use-public-locale";
import PixelLoupe from "./rendering/pixel-loupe.vue";

const { t } = useI18n();
const { locale } = usePublicLocale();
</script>
<template>
  <section id="rendering" class="band tv-rendering-band" aria-labelledby="rendering-heading">
    <div class="container tv-rendering-stack">
      <header class="tv-rendering-head">
        <h2 id="rendering-heading" class="t-tv-section">{{ t("home.rendering.heading") }}</h2>
        <p class="t-lede tv-rendering-lede">{{ t("home.rendering.body") }}</p>
        <RouterLink class="tv-bench-pill" :to="publicPath('benchmark', locale)">
          <span>{{ t("home.rendering.benchmark") }}</span>
          <KcqIcon class="button-arrow" name="arrow" />
        </RouterLink>
      </header>
      <PixelLoupe />
    </div>
  </section>
</template>
<style scoped>
.tv-rendering-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(32px, 4.5vw, 52px);
  min-width: 0;
}
.tv-rendering-head {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 18px;
  max-width: 54rem;
  margin-inline: auto;
}
.tv-rendering-lede {
  max-width: 42rem;
}
.tv-bench-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 20px;
  border: 1px solid var(--kcq-rule-strong);
  border-radius: 999px;
  color: var(--kcq-ink);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}
.tv-bench-pill:hover {
  border-color: var(--kcq-accent);
  color: var(--kcq-accent-text);
  text-decoration: none;
}
</style>
