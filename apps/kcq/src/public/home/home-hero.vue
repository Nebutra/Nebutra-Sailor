<!--
  Fold 1 — TradingView `/features/` + Linear Minimalist Monumental Hardware Stage:
  - Upper 45% of viewport: ONLY the crisp announcement capsule + monumental two-line display H1
    (pure `#ffffff` Line 1 + `#2962FF → #7C4DFF → #D500F9` electric gradient Line 2). Zero SaaS
    subtitle paragraphs, button stacks, or disclaimer clutter.
  - Lower 55% of viewport: Immediate rising Titanium Dual-Pane Superchart + Active AI Agent Stage.
-->
<script setup lang="ts">
import facts from "virtual:kcq-facts";
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import HeroStage from "./hero-stage.vue";

const { t } = useI18n();
</script>
<template>
  <section class="band tv-hero">
    <div class="tv-hero-void" aria-hidden="true" />
    <div class="container tv-hero-stack">
      <div class="tv-hero-poster">
        <a class="tv-release-pill enter-rise" :href="facts.upstream" rel="noopener">
          <span class="tv-release-chip">{{ t("home.hero.chip") }}</span>
          <span class="tv-release-text t-num">{{ t("home.hero.badge", { version: facts.version }) }}</span>
          <KcqIcon class="tv-release-arrow" name="arrow" :size="12" />
        </a>

        <h1 class="t-tv-hero tv-hero-h1 enter-mask">
          <span class="tv-hero-line1">{{ t("home.hero.line1") }}</span>
          <span class="tv-hero-line2 t-tv-gradient">
            <i class="tv-hero-latin">{{ t("home.hero.line2Prefix") }}</i> {{ t("home.hero.line2Core") }}
          </span>
        </h1>
      </div>

      <HeroStage class="enter-settle" style="--enter-delay: 110ms" />
    </div>
  </section>
</template>
<style scoped>
.tv-hero {
  position: relative;
  overflow: clip;
  padding-top: clamp(32px, 4.8vw, 64px);
  padding-bottom: clamp(48px, 6.5vw, 96px);
}
.tv-hero-void {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    72% 48% at 50% 52%,
    rgba(41, 98, 255, 0.15) 0%,
    rgba(124, 77, 255, 0.1) 46%,
    transparent 82%
  );
}
.tv-hero-stack {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(32px, 4.4vw, 54px);
  min-width: 0;
}
.tv-hero-poster {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: clamp(14px, 2vw, 20px);
  max-width: 64rem;
  min-width: 0;
  margin-inline: auto;
}

/* TradingView `/features/` crisp announcement capsule */
.tv-release-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  min-width: 0;
  min-height: 34px;
  padding: 4px 14px 4px 6px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.03);
  color: var(--kcq-ink);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
:root[data-theme="light"] .tv-release-pill {
  border-color: var(--kcq-rule-strong);
  background: rgba(15, 23, 42, 0.03);
}
@media (hover: hover) and (pointer: fine) {
  .tv-release-pill:hover {
    border-color: var(--kcq-ink-2);
    text-decoration: none;
  }
}
.tv-release-chip {
  flex: none;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--kcq-ink);
  color: var(--kcq-page);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.tv-release-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tv-release-arrow {
  flex: none;
  color: var(--kcq-ink-2);
}

.tv-hero-h1 {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-width: 0;
  margin: 0;
}
.tv-hero-line1,
.tv-hero-line2 {
  display: block;
  padding-inline: 0.04em;
  padding-bottom: 0.06em;
  word-spacing: -0.06em;
}
.tv-hero-latin {
  font-style: normal;
  font-family: var(--kcq-font-display);
  letter-spacing: -0.03em;
}
</style>
