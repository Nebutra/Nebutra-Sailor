<!--
  Fold 1 — TradingView `/features/` Monumental Cosmic Hero:
  - Pure `#000000` OLED canvas + cosmic Electric Blue → Ultraviolet horizon aura (`--kcq-tv-aura`).
  - News/release capsule with solid high-contrast chip (`NEW` / `最新动态`).
  - Monumental `clamp(40px, 8vw, 108px)` two-line display H1: Line 1 pure white, Line 2 clipped with
    TradingView's signature Electric Blue → Ultraviolet gradient (`--kcq-tv-gradient`).
  - Full-width rising Multi-Tab Superchart Workstation bezel (`WorkstationShot`).
-->
<script setup lang="ts">
import facts from "virtual:kcq-facts";
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import WorkstationShot from "../components/workstation-shot.vue";
import { APP_PATH } from "../routes";

const { t } = useI18n();
</script>
<template>
  <section class="band tv-hero">
    <div class="tv-hero-cosmic" aria-hidden="true" />
    <div class="container tv-hero-stack">
      <div class="tv-hero-copy">
        <a class="tv-release-pill enter-rise" :href="facts.upstream" rel="noopener">
          <span class="tv-release-chip">{{ t("home.hero.chip") }}</span>
          <span class="tv-release-text t-num">{{ t("home.hero.badge", { version: facts.version }) }}</span>
          <KcqIcon class="tv-release-arrow" name="arrow" :size="12" />
        </a>

        <h1 class="t-tv-hero tv-hero-h1 enter-mask">
          <span class="tv-hero-line1">{{ t("home.hero.line1") }}</span>
          <span class="tv-hero-line2 t-tv-gradient">{{ t("home.hero.line2") }}</span>
        </h1>

        <p class="t-lede tv-hero-lede enter-rise" style="--enter-delay: 80ms">
          {{ t("home.hero.lede") }}
        </p>

        <div class="tv-hero-actions enter-rise" style="--enter-delay: 140ms">
          <a class="button button-contrast tv-hero-primary" :href="APP_PATH">
            <span>{{ t("home.hero.primary") }}</span>
            <KcqIcon class="button-arrow" name="arrow" />
          </a>
          <a class="button button-quiet tv-hero-secondary" href="#summary">
            <span>{{ t("home.hero.demo") }}</span>
          </a>
        </div>

        <p class="tv-hero-micro enter-rise" style="--enter-delay: 180ms">
          {{ t("home.hero.micro") }}
        </p>
      </div>

      <div class="tv-hero-stage enter-settle" style="--enter-delay: 170ms">
        <div class="tv-stage-halo" aria-hidden="true" />
        <div class="tv-stage-bezel">
          <WorkstationShot :alt="t('home.workstation.alt')" eager>
            {{ t("home.workstation.alt") }} {{ facts.version }}
          </WorkstationShot>
          <a class="tv-stage-launch" :href="APP_PATH">
            <span class="status-dot" aria-hidden="true" />
            <span>{{ t("home.hero.openLive") }}</span>
            <KcqIcon class="button-arrow" name="arrow" :size="13" />
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.tv-hero {
  position: relative;
  overflow: clip;
  padding-top: clamp(32px, 5vw, 72px);
  padding-bottom: clamp(48px, 7vw, 96px);
}
.tv-hero-cosmic {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--kcq-tv-aura);
}
.tv-hero-stack {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(32px, 5vw, 56px);
  min-width: 0;
}
.tv-hero-copy {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 20px;
  max-width: 58rem;
  min-width: 0;
  margin-inline: auto;
}

/* Exact TradingView /features/ top news pill: solid white chip + crisp text + chevron */
.tv-release-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  min-width: 0;
  min-height: 34px;
  padding: 4px 14px 4px 6px;
  border: 1px solid var(--kcq-rule);
  border-radius: 999px;
  background: color-mix(in oklab, var(--kcq-page) 70%, transparent);
  color: var(--kcq-ink);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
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
  margin-block: 4px 2px;
}
.tv-hero-line1,
.tv-hero-line2 {
  display: block;
  padding-inline: 0.04em;
  padding-bottom: 0.06em;
}
.tv-hero-lede {
  max-width: 42rem;
}
.tv-hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 6px;
}
.tv-hero-primary,
.tv-hero-secondary {
  min-height: 48px;
  padding-inline: 28px;
  border-radius: 999px;
  font-size: 15px;
}
.tv-hero-micro {
  font-size: 13px;
  color: var(--kcq-ink-2);
}

/* Rising Superchart Workstation Bezel with cosmic horizon rim light */
.tv-hero-stage {
  position: relative;
  min-width: 0;
}
.tv-stage-halo {
  position: absolute;
  inset: -28px 6% auto;
  height: 180px;
  pointer-events: none;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(41, 98, 255, 0.48), rgba(124, 77, 255, 0.42), rgba(213, 0, 249, 0.34));
  filter: blur(54px);
  opacity: 0.72;
}
:root[data-theme="light"] .tv-stage-halo {
  opacity: 0.28;
}
.tv-stage-bezel {
  position: relative;
  padding: 8px;
  border-radius: 24px;
  border: 1px solid var(--kcq-rule-strong);
  background: color-mix(in oklab, var(--kcq-raised) 82%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 32px 96px rgba(0, 0, 0, 0.65);
}
:root[data-theme="light"] .tv-stage-bezel {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 24px 64px rgba(15, 23, 42, 0.1);
}
.tv-stage-bezel :deep(.product-frame) {
  border-radius: 16px;
}
.tv-stage-launch {
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 16px;
  border: 1px solid var(--kcq-rule-strong);
  border-radius: 999px;
  background: var(--kcq-dock-bg);
  backdrop-filter: blur(10px);
  color: var(--kcq-ink);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}
.tv-stage-launch .status-dot {
  background: var(--kcq-up);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--kcq-up) 25%, transparent);
}
@media (hover: hover) and (pointer: fine) {
  .tv-stage-launch:hover {
    border-color: var(--kcq-accent);
    text-decoration: none;
  }
}
@media (max-width: 639px) {
  .tv-stage-bezel {
    padding: 4px;
    border-radius: 18px;
  }
  .tv-stage-bezel :deep(.product-frame) {
    border-radius: 14px;
  }
  .tv-stage-launch {
    right: 12px;
    bottom: 12px;
    font-size: 12px;
    padding: 0 12px;
  }
}
</style>
