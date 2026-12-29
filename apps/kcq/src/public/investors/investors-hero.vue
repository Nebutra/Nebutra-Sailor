<!-- 投资人页首屏承载真实的工作台页面，避免将工作台依赖打入公共入口。 -->
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import PageHero from "../components/page-hero.vue";
import { APP_PATH } from "../routes";
import { mailtoHref } from "./contact";

const previewLink = `${APP_PATH}?symbol=601360`;
const { t } = useI18n();
</script>
<template>
  <PageHero :heading="t('investors.heading')" :lede="t('investors.hero.lede')">
    <template #details>
      <p class="hero-stage">{{ t("investors.hero.stage") }}</p>
    </template>
    <template #actions>
      <a class="button button-primary" :href="mailtoHref(t('investors.ask.investors.subject'), t('investors.ask.mailBody'))">
        {{ t("investors.hero.primary") }}
        <KcqIcon class="button-arrow" name="arrow" />
      </a>
      <a class="button button-quiet" :href="previewLink">{{ t("investors.hero.secondary") }}</a>
    </template>
    <template #artifact>
      <figure class="session">
        <div class="session-frame product-frame">
          <iframe
            src="/investor-preview.html"
            :title="t('investors.session.alt')"
            loading="lazy"
            referrerpolicy="no-referrer"
          />
        </div>
        <figcaption class="session-caption">
          <div>
            <span class="t-label">{{ t("investors.session.label") }}</span>
            <p class="t-copy">{{ t("investors.session.caption") }}</p>
          </div>
          <a class="section-link" :href="previewLink" target="_blank" rel="noopener">
            {{ t("investors.session.open") }} <KcqIcon name="external" :size="16" />
          </a>
        </figcaption>
      </figure>
    </template>
  </PageHero>
</template>
<style scoped>
.hero-stage { color: var(--kcq-ink); }
.session { margin: 0; }
.session-frame {
  height: clamp(420px, 56vw, min(760px, 77svh));
  border-radius: var(--klc-radius-lg);
}
.session-frame iframe {
  display: block;
  border: 0;
  width: 100%;
  height: 100%;
}
.session-caption {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--klc-space-8) var(--klc-space-24);
  margin-top: var(--klc-space-16);
}
.session-caption .t-copy { margin-top: var(--klc-space-4); color: var(--kcq-ink-soft); }
.session-caption a { flex: none; }
@media (max-width: 639px) {
  .session-frame { height: clamp(360px, 64svh, 540px); }
}
</style>
