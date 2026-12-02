<!--
  TradingView-style Chromeless Top Bar:
  - Pure #000000 / #ffffff ground with zero resting divider line (only subtle hairline when scrolled).
  - Left: BrandMark + signature `🔍 搜索 (⌘K)` rounded pill (`#222222` in dark, `#f2f2f2` in light).
  - Center: borderless pill-hover section & doc navigation.
  - Right: GitHub star counter + high-impact primary CTA pill.
-->
<script setup lang="ts">
import { useIntersectionObserver } from "@vueuse/core";
import facts from "virtual:kcq-facts";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink, useRoute } from "vue-router";
import activity from "../home/community/activity.json";
import { docsPath } from "../links";
import { APP_PATH, publicPath, type PublicLocale } from "../routes";
import BrandMark from "./brand-mark.vue";
import KcqIcon from "./kcq-icon.vue";
import SymbolSearchDialog from "./symbol-search-dialog.vue";

const props = defineProps<{ locale: PublicLocale; onHome: boolean; scrolled: boolean }>();
const { t } = useI18n();
const route = useRoute();
const home = computed(() => publicPath("home", props.locale));
const SECTIONS = ["summary", "agent", "developers"] as const;
type SectionId = (typeof SECTIONS)[number];

const sections = computed(() =>
  SECTIONS.map((id) => ({
    id,
    href: props.onHome ? `#${id}` : `${home.value}#${id}`,
  })),
);

const searchOpen = ref(false);
const targets = shallowRef<HTMLElement[]>([]);
const active = ref<SectionId | null>(null);

function collectTargets() {
  targets.value = props.onHome
    ? [...document.querySelectorAll<HTMLElement>("main > section[id]")]
    : [];
  if (!props.onHome) active.value = null;
}

function onGlobalShortcut(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    event.preventDefault();
    searchOpen.value = !searchOpen.value;
  }
}

onMounted(() => {
  collectTargets();
  window.addEventListener("keydown", onGlobalShortcut);
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onGlobalShortcut);
});
watch(
  () => route.fullPath,
  () => nextTick(collectTargets),
);

useIntersectionObserver(
  targets,
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const id = entry.target.id;
      active.value = (SECTIONS as readonly string[]).includes(id) ? (id as SectionId) : null;
    }
  },
  { rootMargin: "-45% 0px -50% 0px" },
);

const starsLabel = computed(() =>
  t("nav.stars", { stars: activity.stars, date: activity.fetchedAt.slice(0, 10) }),
);
</script>
<template>
  <header class="site-header" :data-scrolled="props.scrolled || undefined">
    <div class="container site-header-row">
      <div class="site-brand-cluster">
        <RouterLink class="site-home" :to="home" :aria-label="t('nav.home')">
          <BrandMark />
        </RouterLink>
        <button
          type="button"
          class="tv-header-search"
          :aria-label="t('nav.search.triggerLabel')"
          @click="searchOpen = true"
        >
          <KcqIcon name="search" :size="15" />
          <span class="tv-header-search-text">{{ t("nav.search.trigger") }}</span>
          <span class="tv-header-search-kbd" aria-hidden="true">⌘K</span>
        </button>
      </div>

      <nav class="site-nav" :aria-label="t('nav.label')">
        <ul>
          <li v-for="item in sections" :key="item.id">
            <a
              :href="item.href"
              :data-section="item.id"
              :aria-current="active === item.id ? 'location' : undefined"
            >
              {{ t(`nav.${item.id}`) }}
            </a>
          </li>
          <li>
            <RouterLink :to="publicPath('benchmark', props.locale)">
              {{ t("nav.benchmark") }}
            </RouterLink>
          </li>
          <li>
            <a :href="docsPath(props.locale)">{{ t("nav.docs") }}</a>
          </li>
        </ul>
      </nav>

      <div class="site-tools">
        <button
          type="button"
          class="tv-header-search-compact"
          :aria-label="t('nav.search.triggerLabel')"
          @click="searchOpen = true"
        >
          <KcqIcon name="search" :size="16" />
        </button>
        <a
          class="button button-quiet site-github"
          :href="facts.upstream"
          rel="noopener"
          :data-tooltip="starsLabel"
        >
          {{ t("nav.github") }}
          <span class="site-stars t-num" aria-hidden="true">
            <KcqIcon name="star" :size="12" />{{ activity.stars }}
          </span>
          <span class="visually-hidden">{{ starsLabel }}</span>
        </a>
        <a class="button button-primary site-cta" :href="APP_PATH">
          {{ t("nav.app") }}
          <KcqIcon class="button-arrow" name="arrow" />
        </a>
      </div>
    </div>

    <SymbolSearchDialog
      :open="searchOpen"
      :locale="props.locale"
      :on-home="props.onHome"
      @close="searchOpen = false"
    />
  </header>
</template>
<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: var(--klc-z-index-sticky);
  background: color-mix(in oklab, var(--kcq-page) 88%, transparent);
  backdrop-filter: blur(12px);
  box-shadow: 0 1px 0 transparent;
  transition: box-shadow var(--klc-motion-dur-base) var(--klc-motion-ease-out);
}
.site-header[data-scrolled] {
  box-shadow: 0 1px 0 var(--kcq-rule);
}
.site-header-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: var(--klc-space-64) var(--klc-density-hit-target-touch);
  align-items: center;
  column-gap: var(--klc-space-8);
  height: var(--kcq-header-height);
}
.site-brand-cluster {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}
.site-home {
  display: inline-flex;
  min-width: 0;
  min-height: var(--klc-density-comfortable);
  align-items: center;
  text-decoration: none;
}

/* TradingView signature 200x38px header search pill (#222222 on dark, #f2f2f2 on light) */
.tv-header-search {
  display: none;
  align-items: center;
  gap: 8px;
  min-width: 184px;
  height: 38px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 40px;
  background: var(--kcq-control);
  color: var(--kcq-ink-2);
  font-size: 14px;
  cursor: pointer;
  transition:
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.tv-header-search-text {
  flex: 1;
  text-align: left;
  white-space: nowrap;
}
.tv-header-search-kbd {
  font-family: var(--kcq-font-mono);
  font-size: 12px;
  opacity: 0.78;
}
@media (hover: hover) and (pointer: fine) {
  .tv-header-search:hover {
    color: var(--kcq-ink);
    border-color: var(--kcq-rule-strong);
  }
}

.tv-header-search-compact {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--kcq-control);
  color: var(--kcq-ink-2);
  cursor: pointer;
}

.site-nav {
  grid-column: 1 / -1;
  grid-row: 2;
  min-width: 0;
  align-self: stretch;
  overflow-x: auto;
  scrollbar-width: none;
}
.site-nav ul {
  display: flex;
  align-items: center;
  height: 100%;
  width: max-content;
  min-width: 100%;
  gap: 2px;
}
.site-nav a {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding-inline: 12px;
  border-radius: 36px;
  color: var(--kcq-ink-soft);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition:
    color var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    background-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.site-nav a[aria-current] {
  color: var(--kcq-accent-text);
}
@media (hover: hover) and (pointer: fine) {
  .site-nav a:hover {
    color: var(--kcq-ink);
    background: var(--kcq-hover);
  }
}

.site-tools {
  grid-column: 2;
  grid-row: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.site-github,
.site-cta {
  min-height: 36px;
  padding-inline: 12px;
  border-radius: 999px;
}
.site-github {
  position: relative;
  display: none;
  gap: 8px;
  padding-right: 5px;
  border-color: var(--kcq-rule);
}
.site-github::after {
  content: attr(data-tooltip);
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: var(--klc-z-index-sticky);
  pointer-events: none;
  white-space: nowrap;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--kcq-rule);
  background: var(--kcq-raised);
  color: var(--kcq-ink);
  font-size: 12px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  opacity: 0;
  transform: scale(0.96);
  transform-origin: top right;
  transition:
    opacity var(--klc-motion-dur-fast) var(--klc-motion-ease-out),
    transform var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.site-github:focus-visible::after {
  opacity: 1;
  transform: scale(1);
}
@media (hover: hover) and (pointer: fine) {
  .site-github:hover::after {
    opacity: 1;
    transform: scale(1);
  }
}
.site-stars {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 24px;
  padding-inline: 8px;
  border-radius: 999px;
  background: var(--kcq-control);
  color: var(--kcq-ink-soft);
  font-size: 12px;
  line-height: 1;
}
@media (min-width: 480px) {
  .site-cta {
    padding-inline: 16px;
  }
}
@media (pointer: coarse) {
  .site-github,
  .site-cta,
  .site-home {
    min-height: var(--klc-density-comfortable);
  }
}
@media (min-width: 768px) {
  .tv-header-search {
    display: inline-flex;
  }
  .tv-header-search-compact {
    display: none;
  }
  .site-github {
    display: inline-flex;
  }
}
@media (min-width: 1280px) {
  .site-header-row {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: var(--kcq-header-height);
    column-gap: 20px;
  }
  .site-nav {
    grid-column: 2;
    grid-row: 1;
  }
  .site-nav a {
    font-size: 15px;
    padding-inline: 14px;
  }
  .site-tools {
    grid-column: 3;
  }
}
@media (max-width: 479px) {
  .site-cta .button-arrow {
    display: none;
  }
}
@media (max-width: 359px) {
  .tv-header-search-compact {
    display: none;
  }
}
</style>
