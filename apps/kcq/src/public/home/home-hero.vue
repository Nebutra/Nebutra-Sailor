<!--
  TradingView-style Supercharts Hero:
  - Centered high-impact display header with Electric Blue release badge and dual pill CTAs.
  - Full-width multi-market capsule strip + 0ms instant Superchart (`HeroChart`).
  - Telemetry proof strip anchored to real build-time counts from the pinned chart commit.
-->
<script setup lang="ts">
import facts from "virtual:kcq-facts";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import { APP_PATH } from "../routes";
import HeroChart from "./hero/hero-chart.vue";

const { t } = useI18n();

const stats = computed(() => [
  {
    value: String(facts.tools.count),
    label: t("home.hero.stats.tools"),
    href: facts.tools.href,
  },
  {
    value: String(facts.drawingKinds.count),
    label: t("home.hero.stats.drawings"),
    href: facts.drawingKinds.href,
  },
  {
    value: String(facts.backends.names.length),
    label: t("home.hero.stats.backends"),
    href: facts.backends.href,
  },
  {
    value: String(facts.presets.count),
    label: t("home.hero.stats.presets"),
    href: facts.presets.href,
  },
]);
</script>
<template>
  <section class="band home-hero">
    <div class="hero-backdrop" aria-hidden="true" />
    <div class="container hero-stack">
      <div class="hero-header">
        <a class="hero-badge enter-rise" :href="facts.upstream" rel="noopener">
          <span class="badge-dot" aria-hidden="true" />
          <span class="badge-text t-num">{{ t("home.hero.badge", { version: facts.version }) }}</span>
          <KcqIcon class="badge-ext" name="external" :size="12" />
        </a>
        <h1 class="t-display hero-heading enter-mask">{{ t("home.heading") }}</h1>
        <p class="t-lede hero-lede enter-rise" style="--enter-delay: 80ms">{{ t("home.hero.lede") }}</p>
        <div class="hero-actions enter-rise" style="--enter-delay: 140ms">
          <a class="button button-primary hero-cta" :href="APP_PATH">
            {{ t("home.hero.primary") }}
            <KcqIcon class="button-arrow" name="arrow" />
          </a>
          <a class="button button-quiet hero-secondary" href="#agent">
            {{ t("home.hero.demo") }}
          </a>
        </div>
        <p class="t-meta hero-micro enter-rise" style="--enter-delay: 180ms">{{ t("home.hero.micro") }}</p>
      </div>

      <div class="hero-stage enter-settle" style="--enter-delay: 160ms">
        <HeroChart />
      </div>

      <dl class="hero-proof">
        <div v-for="stat in stats" :key="stat.label" class="proof-cell">
          <dt class="proof-label">{{ stat.label }}</dt>
          <dd class="proof-value t-num">
            <a :href="stat.href" rel="noopener">{{ stat.value }}</a>
          </dd>
        </div>
      </dl>
    </div>
  </section>
</template>
<style scoped>
.home-hero {
  position: relative;
  overflow: clip;
  padding-top: var(--klc-space-32);
  padding-bottom: var(--klc-space-48);
  border-bottom: 1px solid var(--kcq-rule);
}
/* Restraint-checked Electric Blue architectural aura behind the Superchart frame */
.hero-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(64rem 28rem at 50% 0%, color-mix(in oklab, var(--kcq-accent) 13%, transparent), transparent 72%),
    radial-gradient(48rem 24rem at 50% 56%, color-mix(in oklab, var(--kcq-accent) 8%, transparent), transparent 75%);
}
.hero-stack {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--klc-space-32);
  min-width: 0;
}
.hero-header {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: var(--klc-space-16);
  width: 100%;
  min-width: 0;
  max-width: 52rem;
  margin-inline: auto;
}
.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--klc-space-8);
  max-width: 100%;
  min-width: 0;
  min-height: 30px;
  padding: 4px 12px;
  border-radius: var(--klc-radius-full);
  border: 1px solid color-mix(in oklab, var(--kcq-accent) 36%, var(--kcq-rule));
  background: color-mix(in oklab, var(--kcq-accent) 10%, var(--kcq-surface));
  color: var(--kcq-ink);
  font-size: var(--klc-text-12-font-size);
  line-height: 1.3;
  font-weight: 500;
  text-decoration: none;
}
.badge-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.badge-ext {
  flex: none;
}
@media (hover: hover) and (pointer: fine) {
  .hero-badge:hover {
    border-color: var(--kcq-accent);
    background: color-mix(in oklab, var(--kcq-accent) 16%, var(--kcq-surface));
    text-decoration: none;
  }
}
.badge-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: var(--klc-radius-full);
  background: var(--kcq-accent);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--kcq-accent) 24%, transparent);
}
.hero-heading {
  white-space: pre-line;
  font-weight: 600;
  letter-spacing: -0.03em;
}
.hero-lede {
  max-width: 42rem;
}
.hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--klc-space-12);
  margin-top: var(--klc-space-4);
}
.hero-cta,
.hero-secondary {
  border-radius: var(--klc-radius-full);
  padding-inline: var(--klc-space-24);
  min-height: 44px;
}
.hero-micro {
  font-size: var(--klc-text-12-font-size);
}
.hero-stage {
  min-width: 0;
}

/* 4-cell telemetry proof strip */
.hero-proof {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--kcq-rule);
  border-radius: var(--klc-radius-lg);
  background: var(--kcq-rule);
  overflow: hidden;
}
.proof-cell {
  display: flex;
  flex-direction: column-reverse;
  gap: 4px;
  min-width: 0;
  padding: var(--klc-space-16) var(--klc-space-20, 20px);
  background: var(--kcq-surface);
}
.proof-label {
  font-size: var(--klc-text-12-font-size);
  line-height: 1.4;
  color: var(--kcq-ink-2);
}
.proof-value {
  font-family: var(--kcq-font-heading);
  font-size: 26px;
  line-height: 1.15;
  font-weight: 600;
}
.proof-value a {
  color: var(--kcq-ink);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .proof-value a:hover {
    color: var(--kcq-accent-text);
  }
}

@media (min-width: 768px) {
  .home-hero {
    padding-top: var(--klc-space-48);
    padding-bottom: var(--klc-space-64);
  }
  .hero-proof {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .proof-value {
    font-size: 30px;
  }
}
</style>
