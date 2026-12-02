<!--
  Open-source governance & BYOK trust boundary:
  - Split layout with pill channel buttons on the left and a recessed terminal security card on the
    right stating exact browser-direct model key and server-encrypted market key boundaries.
-->
<script setup lang="ts">
import { brand } from "@nebutra/brand/metadata";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import PageSection from "../components/page-section.vue";
import { LINKS } from "../links";
import { usePublicLocale } from "../state/use-public-locale";

const { t, tm, rt } = useI18n();
const { locale } = usePublicLocale();
const channels = computed(() => {
  const github = { key: "github", href: LINKS.github };
  const telegram = { key: "telegram", href: LINKS.telegram };
  const qq = { key: "qq", href: LINKS.qq };
  return locale.value === "zh" ? [github, qq, telegram] : [github, telegram, qq];
});
const facts = computed(() =>
  (tm("home.trust.facts") as unknown as string[]).map((fact) => rt(fact)),
);
</script>
<template>
  <PageSection id="community" :heading="t('home.community.heading')" :lede="t('home.community.body')" layout="split">
    <template #head>
      <div class="channels">
        <a
          v-for="channel in channels"
          :key="channel.key"
          class="channel-pill"
          :href="channel.href"
          rel="noopener"
        >
          <span>{{ t(`home.community.${channel.key}`) }}</span>
          <KcqIcon name="external" :size="12" />
        </a>
      </div>
    </template>
    <div id="trust" class="trust-card">
      <h3 class="t-title trust-title">{{ t("home.trust.heading") }}</h3>
      <p class="t-lede trust-lede">{{ t("home.trust.body") }}</p>
      <p class="t-copy">{{ t("home.trust.detail", { brand: brand.name }) }}</p>
      <ul class="fact-pills">
        <li v-for="fact in facts" :key="fact" class="fact-pill">{{ fact }}</li>
      </ul>
    </div>
  </PageSection>
</template>
<style scoped>
.channels {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--klc-space-8);
}
.channel-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: var(--klc-density-default);
  padding: 0 12px;
  border-radius: var(--klc-radius-full);
  border: 1px solid var(--kcq-rule-strong);
  background: var(--kcq-surface);
  color: var(--kcq-ink);
  font-size: var(--klc-text-label-14-font-size);
  font-weight: 500;
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .channel-pill:hover {
    border-color: var(--kcq-accent);
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
}
@media (pointer: coarse) {
  .channel-pill {
    min-height: var(--klc-density-comfortable);
  }
}

.trust-card {
  display: grid;
  align-content: start;
  gap: var(--klc-space-16);
  max-width: 42rem;
  padding: var(--klc-space-24);
  border: 1px solid var(--kcq-rule);
  border-radius: var(--klc-radius-lg);
  background: var(--kcq-surface);
}
.trust-title {
  color: var(--kcq-ink);
}
.trust-lede {
  font-size: var(--klc-text-copy-16-font-size);
  line-height: var(--klc-text-copy-16-line-height);
}
.fact-pills {
  display: flex;
  flex-wrap: wrap;
  gap: var(--klc-space-8);
  margin-top: var(--klc-space-4);
}
.fact-pill {
  padding: 3px 10px;
  border-radius: var(--klc-radius-full);
  border: 1px solid color-mix(in oklab, var(--kcq-accent) 30%, var(--kcq-rule));
  background: var(--kcq-accent-wash);
  color: var(--kcq-accent-text);
  font-size: var(--klc-text-12-font-size);
  line-height: 1.4;
  font-weight: 500;
}
</style>
