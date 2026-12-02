<!--
  Supercharts Multi-Tab Workstation Showcase:
  - Authentic dark/light multi-tab workstation still (`600519`, `BTCUSDT`, `AAPL`).
  - 4-card TradingView capability Bento grid (Multi-Tab, Scripts & TA, Parameterized Alerts, BYOK).
  - Transparent market-data routing footer.
-->
<script setup lang="ts">
import facts from "virtual:kcq-facts";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import PageSection from "../components/page-section.vue";
import WorkstationShot from "../components/workstation-shot.vue";
import { APP_PATH } from "../routes";

interface PillarMessage {
  tag: string;
  title: string;
  body: string;
}

const { t, tm, rt } = useI18n();
const sourceKeys = ["aShares", "global", "crypto"] as const;
const pillars = computed(() =>
  (tm("home.workstation.pillars") as unknown as PillarMessage[]).map((item) => ({
    tag: rt(item.tag),
    title: rt(item.title),
    body: rt(item.body),
  })),
);
</script>
<template>
  <PageSection id="markets" :heading="t('home.workstation.heading')" :lede="t('home.workstation.body')">
    <template #head>
      <a class="section-link" :href="APP_PATH">
        {{ t("home.workstation.open") }}
        <KcqIcon class="button-arrow" name="arrow" />
      </a>
    </template>

    <div class="workstation-layout">
      <WorkstationShot :alt="t('home.workstation.alt')">
        {{ t("home.workstation.alt") }} {{ facts.version }}
      </WorkstationShot>

      <div class="pillar-grid">
        <article v-for="pillar in pillars" :key="pillar.tag" class="pillar-card">
          <span class="pillar-tag" translate="no">{{ pillar.tag }}</span>
          <h3 class="t-title pillar-title">{{ pillar.title }}</h3>
          <p class="t-copy pillar-body">{{ pillar.body }}</p>
        </article>
      </div>

      <dl class="workstation-sources" :aria-label="t('home.workstation.sourcesLabel')">
        <div v-for="key in sourceKeys" :key="key" class="workstation-source">
          <dt class="t-label source-market">{{ t(`home.workstation.sources.${key}.market`) }}</dt>
          <dd class="t-copy">{{ t(`home.workstation.sources.${key}.detail`) }}</dd>
        </div>
      </dl>
      <p class="source-note t-meta">{{ t("home.workstation.availability") }}</p>
    </div>
  </PageSection>
</template>
<style scoped>
.workstation-layout {
  display: grid;
  gap: var(--klc-space-24);
  min-width: 0;
}
.pillar-grid {
  display: grid;
  gap: var(--klc-space-12);
}
.pillar-card {
  display: grid;
  align-content: start;
  gap: var(--klc-space-8);
  min-width: 0;
  padding: var(--klc-space-24);
  border: 1px solid var(--kcq-rule);
  border-radius: var(--klc-radius-lg);
  background: var(--kcq-surface);
  background-clip: padding-box;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}
.pillar-tag {
  justify-self: start;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--kcq-accent-wash);
  color: var(--kcq-accent-text);
  font-family: var(--kcq-font-mono);
  font-size: 11px;
  line-height: 1.4;
  font-weight: 500;
  letter-spacing: 0.04em;
}
.pillar-title {
  color: var(--kcq-ink);
}
.pillar-body {
  max-width: 38rem;
}

.workstation-sources {
  display: grid;
  gap: var(--klc-space-12);
  padding-top: var(--klc-space-8);
}
.workstation-source {
  display: grid;
  align-content: start;
  gap: 6px;
  padding: var(--klc-space-16);
  border: 1px solid var(--kcq-rule);
  border-radius: var(--klc-radius-md);
  background: color-mix(in oklab, var(--kcq-surface) 60%, var(--kcq-page));
}
.source-market {
  color: var(--kcq-ink);
}
.source-note {
  margin-top: calc(-1 * var(--klc-space-8));
}

@media (min-width: 768px) {
  .pillar-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--klc-space-16);
  }
  .workstation-sources {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--klc-space-16);
  }
}
</style>
