<!--
  Proactive Supercharts Labs & Data Architecture (`#labs`):
  - Surfaces the full TradingView Supercharts suite: what is live in `/app` today alongside the 4
    upcoming Core capabilities tracked in upstream `363045841/KLineChartQuant` (#428–#431) and
    pre-wired into Nebutra `/app?section=roadmap`.
-->
<script setup lang="ts">
import facts from "virtual:kcq-facts";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import { APP_PATH } from "../routes";

interface LabsCard {
  issue: number;
  status: string;
  title: string;
  body: string;
}

const { t, tm, rt } = useI18n();
const sourceKeys = ["aShares", "global", "crypto"] as const;

const labsCards = computed(() =>
  (tm("home.workstation.labs") as unknown as LabsCard[]).map((item) => ({
    issue: Number(item.issue),
    status: rt(item.status),
    title: rt(item.title),
    body: rt(item.body),
    href: `${facts.upstream}/issues/${item.issue}`,
  })),
);
</script>
<template>
  <section id="labs" class="band tv-labs-band" aria-labelledby="labs-heading">
    <div class="container tv-labs-stack">
      <header class="tv-labs-head">
        <h2 id="labs-heading" class="t-tv-section">
          <span>{{ t("home.workstation.line1") }}</span>
          <span class="t-tv-gradient">{{ t("home.workstation.line2") }}</span>
        </h2>
        <p class="t-lede tv-labs-lede">{{ t("home.workstation.body") }}</p>
      </header>

      <div class="tv-labs-grid">
        <article v-for="card in labsCards" :key="card.issue" class="tv-labs-card tv-card">
          <div class="tv-labs-top">
            <span class="tv-labs-status">{{ card.status }}</span>
            <a class="tv-labs-issue t-num" :href="card.href" rel="noopener">
              <span>Core #{{ card.issue }}</span>
              <KcqIcon name="external" :size="12" />
            </a>
          </div>
          <h3 class="tv-labs-title">{{ card.title }}</h3>
          <p class="tv-labs-body">{{ card.body }}</p>
          <a class="tv-labs-link" :href="`${APP_PATH}?section=roadmap`">
            <span>{{ t("home.workstation.openLabs") }}</span>
            <KcqIcon name="arrow" :size="13" class="button-arrow" />
          </a>
        </article>
      </div>

      <dl class="tv-sources-strip" :aria-label="t('home.workstation.sourcesLabel')">
        <div v-for="key in sourceKeys" :key="key" class="tv-source-cell tv-card">
          <dt class="tv-source-title">{{ t(`home.workstation.sources.${key}.market`) }}</dt>
          <dd class="tv-source-detail">{{ t(`home.workstation.sources.${key}.detail`) }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
<style scoped>
.tv-labs-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(32px, 5vw, 56px);
  min-width: 0;
}
.tv-labs-head {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 16px;
  max-width: 54rem;
  margin-inline: auto;
}
.tv-labs-head h2 {
  display: grid;
  justify-items: center;
  gap: 4px;
}
.tv-labs-head h2 span {
  display: block;
  padding-bottom: 0.05em;
}
.tv-labs-lede {
  max-width: 42rem;
}

.tv-labs-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
}
@media (min-width: 768px) {
  .tv-labs-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.tv-labs-card {
  display: grid;
  align-content: space-between;
  gap: 16px;
  min-width: 0;
  padding: clamp(24px, 3vw, 36px);
  transition: border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .tv-labs-card:hover {
    border-color: var(--kcq-rule-strong);
  }
}
.tv-labs-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.tv-labs-status {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--kcq-accent-wash);
  color: var(--kcq-accent-text);
  font-size: 12px;
  font-weight: 600;
}
.tv-labs-issue {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--kcq-rule);
  color: var(--kcq-ink-2);
  font-family: var(--kcq-font-mono);
  font-size: 12px;
  text-decoration: none;
}
.tv-labs-issue:hover {
  border-color: var(--kcq-accent);
  color: var(--kcq-ink);
  text-decoration: none;
}
.tv-labs-title {
  font-family: var(--kcq-font-display);
  font-size: clamp(20px, 2.2vw, 26px);
  line-height: 1.25;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-labs-body {
  font-size: 15px;
  line-height: 1.6;
  color: var(--kcq-ink-2);
}
.tv-labs-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--kcq-accent-text);
  text-decoration: none;
}
.tv-labs-link:hover {
  text-decoration: underline;
}

.tv-sources-strip {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}
@media (min-width: 768px) {
  .tv-sources-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.tv-source-cell {
  display: grid;
  gap: 6px;
  padding: 22px 24px;
  border-radius: 18px;
}
.tv-source-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-source-detail {
  font-size: 14px;
  line-height: 1.55;
  color: var(--kcq-ink-2);
}
</style>
