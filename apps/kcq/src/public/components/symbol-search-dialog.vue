<!--
  TradingView-style Global Symbol & Command Search Dialog (`⌘K`):
  - Opens from the header `🔍 搜索 (⌘K)` pill or via `⌘K` / `Ctrl+K`.
  - Filter across flagship A-share, Crypto and US equity instruments with circular vector logos,
    live quotes, and one-click preview on `/home#summary` or direct launch into `/app?symbol=...`.
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { HERO_MARKETS, type HeroMarketId } from "../home/hero/bars";
import { APP_PATH, publicPath, type PublicLocale } from "../routes";
import { useMarketFeed } from "../state/use-market-feed";
import KcqIcon from "./kcq-icon.vue";

const props = defineProps<{ open: boolean; locale: PublicLocale; onHome: boolean }>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const router = useRouter();
const feed = useMarketFeed();

type FilterTab = "all" | "stocks" | "crypto";
const tab = ref<FilterTab>("all");
const query = ref("");
const activeIdx = ref(0);
const inputEl = ref<HTMLInputElement>();

const filtered = computed(() => {
  const q = query.value.trim().toUpperCase();
  return HERO_MARKETS.filter((item) => {
    if (tab.value === "crypto" && item.id !== "BTCUSDT") return false;
    if (tab.value === "stocks" && item.id === "BTCUSDT") return false;
    if (!q) return true;
    const localName = t(`home.chart.markets.${item.id}`).toUpperCase();
    return (
      item.symbol.toUpperCase().includes(q) ||
      item.exchange.toUpperCase().includes(q) ||
      localName.includes(q)
    );
  });
});

watch(
  () => props.open,
  async (next) => {
    if (!next) return;
    query.value = "";
    tab.value = "all";
    activeIdx.value = 0;
    await nextTick();
    inputEl.value?.focus();
  },
);

watch([tab, query], () => {
  activeIdx.value = 0;
});

function formatPrice(value: number) {
  return new Intl.NumberFormat(props.locale === "zh" ? "zh-CN" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function signedPct(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

async function previewOnSummary(id: HeroMarketId) {
  feed.selectMarket(id);
  emit("close");
  if (!props.onHome) {
    await router.push(`${publicPath("home", props.locale)}#summary`);
    return;
  }
  document.getElementById("summary")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function openInWorkstation(symbol: string) {
  emit("close");
  window.location.assign(`${APP_PATH}?symbol=${encodeURIComponent(symbol)}`);
}

function onDialogKey(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    emit("close");
    return;
  }
  if (!filtered.value.length) return;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    activeIdx.value = (activeIdx.value + 1) % filtered.value.length;
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    activeIdx.value = (activeIdx.value - 1 + filtered.value.length) % filtered.value.length;
  } else if (event.key === "Enter") {
    const picked = filtered.value[activeIdx.value];
    if (picked) {
      event.preventDefault();
      void previewOnSummary(picked.id);
    }
  }
}

function onWindowKey(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    event.preventDefault();
    if (props.open) emit("close");
  }
}

onMounted(() => window.addEventListener("keydown", onWindowKey));
onBeforeUnmount(() => window.removeEventListener("keydown", onWindowKey));
</script>
<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="tv-search-backdrop"
      role="presentation"
      @click.self="emit('close')"
      @keydown="onDialogKey"
    >
      <div
        class="tv-search-modal"
        role="dialog"
        aria-modal="true"
        :aria-label="t('nav.search.title')"
      >
        <header class="tv-search-head">
          <span class="tv-search-title">{{ t("nav.search.title") }}</span>
          <button
            type="button"
            class="tv-search-close"
            :aria-label="t('nav.search.close')"
            @click="emit('close')"
          >
            <KcqIcon name="close" :size="16" />
          </button>
        </header>

        <div class="tv-search-input-row">
          <KcqIcon name="search" :size="16" class="tv-search-icon" />
          <input
            ref="inputEl"
            v-model="query"
            type="search"
            class="tv-search-input"
            :placeholder="t('nav.search.placeholder')"
            autocomplete="off"
            spellcheck="false"
          />
          <kbd>ESC</kbd>
        </div>

        <div class="tv-search-tabs" role="tablist">
          <button
            v-for="key in (['all', 'stocks', 'crypto'] as const)"
            :key="key"
            type="button"
            role="tab"
            class="tv-search-tab"
            :aria-selected="tab === key"
            @click="tab = key"
          >
            {{ t(`nav.search.tabs.${key}`) }}
          </button>
        </div>

        <ul v-if="filtered.length" class="tv-search-list">
          <li
            v-for="(item, idx) in filtered"
            :key="item.id"
            class="tv-search-item"
            :data-active="idx === activeIdx || undefined"
            @mouseenter="activeIdx = idx"
          >
            <button
              type="button"
              class="tv-search-pick"
              @click="previewOnSummary(item.id)"
            >
              <span class="tv-search-logo" aria-hidden="true">
                <img :src="item.logo" alt="" width="28" height="28" />
              </span>
              <span class="tv-search-meta">
                <span class="tv-search-sym-row">
                  <strong class="t-num" translate="no">{{ item.symbol }}</strong>
                  <span class="tv-search-badge" translate="no">{{ item.exchange }}</span>
                </span>
                <span class="tv-search-name">{{ t(`home.chart.markets.${item.id}`) }}</span>
              </span>
              <span class="tv-search-quote t-num">
                <span class="tv-search-price">{{ formatPrice(feed.quotes.value[item.id]?.last ?? 0) }}</span>
                <span
                  class="tv-search-delta"
                  :data-trend="(feed.quotes.value[item.id]?.changePercent ?? 0) >= 0 ? 'up' : 'down'"
                >
                  {{ signedPct(feed.quotes.value[item.id]?.changePercent ?? 0) }}
                </span>
              </span>
            </button>
            <button
              type="button"
              class="tv-search-launch"
              @click="openInWorkstation(item.symbol)"
            >
              <span>{{ t("nav.search.launch") }}</span>
              <KcqIcon name="arrow" :size="12" class="button-arrow" />
            </button>
          </li>
        </ul>
        <p v-else class="tv-search-empty">
          {{ t("nav.search.empty") }}
          <a :href="APP_PATH">{{ t("nav.search.openFull") }}</a>
        </p>

        <footer class="tv-search-foot">
          <span>{{ t("nav.search.hint") }}</span>
          <a :href="APP_PATH" class="tv-search-all">
            {{ t("nav.search.openFull") }}
            <KcqIcon name="arrow" :size="12" class="button-arrow" />
          </a>
        </footer>
      </div>
    </div>
  </Teleport>
</template>
<style scoped>
.tv-search-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  align-items: start;
  justify-items: center;
  padding: clamp(48px, 10vh, 104px) 16px 24px;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(8px);
}
.tv-search-modal {
  width: min(100%, 640px);
  border: 1px solid var(--kcq-rule-strong);
  border-radius: 20px;
  background: var(--kcq-raised);
  color: var(--kcq-ink);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.55);
  overflow: hidden;
}
.tv-search-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 10px;
}
.tv-search-title {
  font-size: 16px;
  font-weight: 600;
}
.tv-search-close {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--kcq-ink-2);
  cursor: pointer;
}
.tv-search-close:hover {
  background: var(--kcq-hover);
  color: var(--kcq-ink);
}
.tv-search-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  border-block: 1px solid var(--kcq-rule);
}
.tv-search-icon {
  color: var(--kcq-ink-2);
}
.tv-search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--kcq-ink);
  font: inherit;
  font-size: 15px;
}
.tv-search-input::placeholder {
  color: var(--kcq-ink-2);
}
.tv-search-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 12px 20px 8px;
}
.tv-search-tab {
  min-height: 30px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: var(--kcq-control);
  color: var(--kcq-ink-2);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.tv-search-tab[aria-selected="true"] {
  background: var(--kcq-ink);
  color: var(--kcq-page);
  font-weight: 600;
}
.tv-search-list {
  display: grid;
  padding: 6px 12px;
}
.tv-search-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 12px;
}
.tv-search-item[data-active] {
  background: var(--kcq-hover);
}
.tv-search-pick {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 8px 4px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.tv-search-logo {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  overflow: hidden;
}
.tv-search-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tv-search-meta {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.tv-search-sym-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tv-search-badge {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--kcq-control);
  color: var(--kcq-ink-2);
  font-family: var(--kcq-font-mono);
  font-size: 10px;
}
.tv-search-name {
  font-size: 12px;
  color: var(--kcq-ink-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tv-search-quote {
  display: grid;
  justify-items: end;
  gap: 2px;
  font-size: 13px;
}
.tv-search-price {
  font-weight: 600;
}
.tv-search-delta {
  font-size: 11px;
  font-weight: 600;
}
.tv-search-delta[data-trend="up"] {
  color: var(--kcq-up);
}
.tv-search-delta[data-trend="down"] {
  color: var(--kcq-down);
}
.tv-search-launch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 30px;
  padding: 0 10px;
  border: 1px solid var(--kcq-rule);
  border-radius: 999px;
  background: var(--kcq-surface);
  color: var(--kcq-ink);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.tv-search-launch:hover {
  border-color: var(--kcq-accent);
  color: var(--kcq-accent-text);
}
.tv-search-empty {
  padding: 28px 20px;
  text-align: center;
  font-size: 14px;
  color: var(--kcq-ink-2);
}
.tv-search-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid var(--kcq-rule);
  font-size: 12px;
  color: var(--kcq-ink-2);
}
.tv-search-all {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
  text-decoration: none;
}
@media (max-width: 520px) {
  .tv-search-launch span {
    display: none;
  }
}
</style>
