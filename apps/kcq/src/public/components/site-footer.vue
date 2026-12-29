<!-- 页脚按使用目的归组，行情状态只跟随首页选中的标的。 -->
<script setup lang="ts">
import facts from "virtual:kcq-facts";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";
import { docsPath, LINKS } from "../links";
import { APP_PATH, publicPath, type PublicLocale } from "../routes";
import { useMarketFeed } from "../state/use-market-feed";
import BrandMark from "./brand-mark.vue";
import KcqIcon from "./kcq-icon.vue";
import LocaleSwitch from "./locale-switch.vue";
import ThemeControl from "./theme-control.vue";

const props = defineProps<{ locale: PublicLocale; onHome: boolean }>();
const { t } = useI18n();
const feed = useMarketFeed();

type Link = { label: string; href: string; route?: boolean; external?: boolean };
const columns = computed<{ heading: string; links: Link[] }[]>(() => [
  {
    heading: t("footer.product"),
    links: [
      { label: t("footer.workstation"), href: APP_PATH },
      { label: t("footer.benchmark"), href: publicPath("benchmark", props.locale), route: true },
      { label: t("footer.changelog"), href: docsPath(props.locale, "changelog") },
      { label: t("footer.investors"), href: publicPath("investors", props.locale), route: true },
    ],
  },
  {
    heading: t("footer.developers"),
    links: [
      { label: t("footer.readme"), href: docsPath(props.locale) },
      { label: t("footer.connectors"), href: docsPath(props.locale, "market-data/connectors") },
      { label: t("footer.architecture"), href: docsPath(props.locale, "architecture") },
      { label: `npm v${facts.version}`, href: LINKS.npm, external: true },
    ],
  },
  {
    heading: t("footer.agent"),
    links: [
      { label: t("footer.overview"), href: docsPath(props.locale, "agent") },
      { label: t("footer.registry"), href: docsPath(props.locale, "agent/tools") },
      { label: t("footer.safety"), href: docsPath(props.locale, "agent/safety") },
      { label: "llms.txt", href: LINKS.llms },
    ],
  },
  {
    heading: t("footer.community"),
    links: [
      { label: t("footer.contribute"), href: docsPath(props.locale, "contributing") },
      { label: "GitHub", href: LINKS.github, external: true },
      { label: "Telegram", href: LINKS.telegram, external: true },
      { label: t("footer.qq"), href: LINKS.qq, external: true },
    ],
  },
]);
</script>
<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <BrandMark :endorsed="t('footer.endorsement')" />
          <a class="release" :href="LINKS.commit">
            <KcqIcon name="github" :size="16" />
            {{ t("footer.releaseSource") }}
            <KcqIcon name="external" :size="13" />
          </a>
          <p v-if="onHome && feed.status.value !== 'idle' && feed.quote.value" class="footer-feed" :data-status="feed.status.value">
            <span class="status-dot" aria-hidden="true" />
            {{ feed.activeId.value }} · {{ t(`nav.feed.${feed.status.value}`, { date: feed.quote.value.date }) }}
          </p>
        </div>
        <nav v-for="column in columns" :key="column.heading" class="footer-column" :aria-label="column.heading">
          <p class="footer-heading">{{ column.heading }}</p>
          <ul>
            <li v-for="link in column.links" :key="link.href">
              <RouterLink v-if="link.route" class="footer-link" :to="link.href">{{ link.label }}</RouterLink>
              <a v-else class="footer-link" :href="link.href" :rel="link.external ? 'noopener' : undefined">
                {{ link.label }} <KcqIcon v-if="link.external" name="external" :size="13" />
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div class="footer-bar">
        <div class="fine-print">
          <p>{{ t("footer.credit") }} {{ t("footer.license", { core: facts.license, bundle: facts.workbench.license }) }}</p>
          <p>{{ t("footer.legal") }}</p>
        </div>
        <div class="footer-tools">
          <LocaleSwitch :locale="props.locale" />
          <ThemeControl variant="segmented" />
        </div>
      </div>
    </div>
  </footer>
</template>
<style scoped>
.site-footer {
  padding-block: clamp(40px, 4vw, 64px) 28px;
  border-top: 1px solid var(--kcq-rule);
  background: var(--kcq-page);
  color: var(--kcq-ink);
}
.footer-grid {
  display: grid;
  gap: 32px var(--kcq-column-gap);
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.footer-brand {
  grid-column: 1 / -1;
  display: flex;
  align-items: flex-start;
  flex-direction: column;
}
.footer-brand :deep(.brand-mark) { row-gap: 10px; }
.footer-brand :deep(.brand-word) { font-size: 20px; }
.footer-brand :deep(.brand-glyph) { width: 25px; height: 25px; }
.footer-brand :deep(.brand-endorse) { flex-basis: 100%; }
.footer-heading {
  font-size: 14px;
  font-weight: 600;
  line-height: 24px;
  margin-bottom: 10px;
}
.footer-link, .release {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-height: 34px;
  font-size: 14px;
  color: var(--kcq-ink-soft);
  text-decoration: none;
  transition: color var(--klc-motion-dur-fast);
}
.release { margin-top: 16px; }
.footer-link svg, .release svg:last-child {
  color: var(--kcq-ink-2);
  transition: transform var(--klc-motion-dur-base) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .footer-link:hover, .release:hover { color: var(--kcq-ink); }
  .footer-link:hover svg, .release:hover svg:last-child {
    color: currentColor;
    transform: translate(1px, -1px);
  }
}
.footer-bar, .footer-tools, .footer-feed {
  display: flex;
  align-items: center;
  gap: 16px;
}
.footer-bar {
  margin-top: clamp(32px, 3vw, 48px);
  padding-top: 22px;
  border-top: 1px solid var(--kcq-rule);
  justify-content: space-between;
}
/* 给最右侧主题项的英文提示留出边距。 */
.footer-tools { padding-inline-end: var(--klc-space-4); }
.fine-print, .footer-feed {
  color: var(--kcq-ink-2);
  font-size: 13px;
  line-height: 1.7;
}
.footer-feed {
  gap: 9px;
  margin-top: 10px;
  padding-left: 3px;
  font-variant-numeric: tabular-nums;
}
@media (min-width: 680px) {
  .footer-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
@media (min-width: 1024px) {
  .footer-grid { grid-template-columns: 1.85fr repeat(4, 1fr); }
  .footer-brand { grid-column: auto; }
}
@media (max-width: 759px) {
  .footer-bar { flex-direction: column-reverse; align-items: stretch; }
  .footer-tools { justify-content: space-between; }
  .fine-print { font-size: 12px; }
}
@media (pointer: coarse) {
  .footer-link, .release { min-height: var(--klc-density-hit-target-touch); }
}
</style>
