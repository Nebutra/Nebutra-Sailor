<!--
  Fold 4 — TradingView `/lightweight-charts/` Open-Source Engine & Developer Portal:
  - Monumental centered `.t-tv-section` H2 (`免费、开源且功能丰富` / `Free, open-source, and feature-rich`).
  - Twin transparent bordered portal cards (`GitHub ↗` & `文档 ↗` with `#2962FF → #D500F9` gradient
    titles, exact `tv-lwc-01-hero.png` layout) + 1-click `pnpm add @363045841yyt/klinechart`.
  - `24px`-radius Shiki code showcase card + BYOK & Apache-2.0 trust strip.
-->
<script setup lang="ts">
import { brand } from "@nebutra/brand/metadata";
import { useClipboard, useResizeObserver } from "@vueuse/core";
import code from "virtual:kcq-code";
import facts from "virtual:kcq-facts";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import CopyCommand from "../components/copy-command.vue";
import KcqIcon from "../components/kcq-icon.vue";
import { docsPath, LINKS } from "../links";
import { APP_PATH, type PublicLocale } from "../routes";
import activity from "./community/activity.json";
import { SNIPPETS as ALL_SNIPPETS } from "./developer-snippets";
import { HERO_MARKETS, type HeroMarketId } from "./hero/bars";

const SNIPPETS = ALL_SNIPPETS.filter((snippet) => snippet.id !== "agent");
const YEARLY_COMMITS = activity.weeks.reduce((sum, [, count]) => sum + (count ?? 0), 0);

const { t, tm, rt, locale } = useI18n();
const active = ref(0);
const tabs = ref<HTMLButtonElement[]>([]);
const highlighted = new Map(code.map((entry) => [entry.id, entry.html]));
const { copy, copied } = useClipboard({ copiedDuring: 1500, legacy: true });

const tablist = ref<HTMLElement>();
const indicator = ref<{ x: number; width: number } | null>(null);
function place() {
  const tab = tabs.value[active.value];
  if (tab) indicator.value = { x: tab.offsetLeft, width: tab.offsetWidth };
}
onMounted(place);
watch(active, () => nextTick(place));
useResizeObserver(tablist, place);

function onKey(event: KeyboardEvent) {
  const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  const target =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? SNIPPETS.length - 1
        : delta
          ? (active.value + delta + SNIPPETS.length) % SNIPPETS.length
          : -1;
  if (target < 0) return;
  event.preventDefault();
  active.value = target;
  tabs.value[target]?.focus();
}

const trustFacts = computed(() =>
  (tm("home.trust.facts") as unknown as string[]).map((fact) => rt(fact)),
);

interface ConnectorCard {
  key: "gotdx" | "tv" | "binance";
  marketId: HeroMarketId;
  featured?: boolean;
}
const CONNECTOR_SPECS: readonly ConnectorCard[] = [
  { key: "gotdx", marketId: "600519", featured: true },
  { key: "tv", marketId: "NVDA" },
  { key: "binance", marketId: "BTCUSDT" },
];
const connectors = computed(() =>
  CONNECTOR_SPECS.map((spec) => {
    const market = HERO_MARKETS.find((m) => m.id === spec.marketId)!;
    return {
      key: spec.key,
      featured: spec.featured,
      logo: market.logo,
      symbol: market.symbol,
      name: t(`home.developers.connectors.items.${spec.key}.name`),
      badge: t(`home.developers.connectors.items.${spec.key}.badge`),
      markets: t(`home.developers.connectors.items.${spec.key}.markets`),
      detail: t(`home.developers.connectors.items.${spec.key}.detail`),
      cta: t(`home.developers.connectors.items.${spec.key}.cta`),
      href: `${APP_PATH}?symbol=${encodeURIComponent(market.symbol)}`,
    };
  }),
);
</script>
<template>
  <section id="developers" class="band tv-dev-band" aria-labelledby="developers-heading">
    <div class="container tv-dev-stack">
      <header class="tv-dev-head">
        <h2 id="developers-heading" class="t-tv-section">
          <span>{{ t("home.developers.line1") }}</span>
          <span class="t-tv-gradient">{{ t("home.developers.line2") }}</span>
        </h2>
        <p class="t-lede tv-dev-lede">{{ t("home.developers.body") }}</p>
      </header>

      <!-- Twin TradingView Lightweight-Charts Portal Cards -->
      <div class="tv-portal-pair">
        <a class="tv-portal-card tv-card" :href="LINKS.github" rel="noopener">
          <div class="tv-portal-meta">
            <div class="tv-portal-heading">
              <strong class="tv-portal-title t-tv-gradient">GitHub</strong>
              <span class="tv-portal-stat t-num" :aria-label="t('nav.stars', { stars: activity.stars, date: activity.fetchedAt.slice(0, 10) })">
                <KcqIcon name="star" :size="12" />
                <span>{{ activity.stars }}</span>
              </span>
              <span class="tv-portal-stat t-num">
                {{ t("home.community.activity", { count: YEARLY_COMMITS }) }}
              </span>
            </div>
            <span class="tv-portal-sub">{{ t("home.developers.portalGithub", { license: facts.license }) }}</span>
          </div>
          <KcqIcon name="external" :size="18" class="tv-portal-ext" />
        </a>

        <a class="tv-portal-card tv-card" :href="docsPath(locale as PublicLocale)">
          <div class="tv-portal-meta">
            <strong class="tv-portal-title t-tv-gradient">{{ t("nav.docs") }}</strong>
            <span class="tv-portal-sub">{{ t("home.developers.portalDocs") }}</span>
          </div>
          <KcqIcon name="external" :size="18" class="tv-portal-ext" />
        </a>
      </div>

      <div class="tv-install-row">
        <CopyCommand
          :text="t('home.developers.install')"
          :label="t('home.developers.installCopy')"
          :done="t('home.developers.copied')"
        />
      </div>

      <!-- 2-Column TradingView 24px Code & Trust Grid -->
      <div class="tv-dev-grid">
        <div class="code-window tv-card">
          <div
            ref="tablist"
            class="code-tabs"
            role="tablist"
            :aria-label="t('home.developers.tabs')"
            :data-indicator="indicator ? '' : undefined"
            @keydown="onKey"
          >
            <button
              v-for="(snippet, index) in SNIPPETS"
              :id="`tab-${snippet.id}`"
              :key="snippet.id"
              ref="tabs"
              type="button"
              role="tab"
              class="code-tab t-label"
              :aria-selected="active === index"
              :aria-controls="`panel-${snippet.id}`"
              :tabindex="active === index ? 0 : -1"
              @click="active = index"
            >
              {{ snippet.label }}
            </button>
            <span
              v-if="indicator"
              class="code-tab-indicator"
              aria-hidden="true"
              :style="{ '--x': `${indicator.x}px`, '--w': indicator.width }"
            />
          </div>
          <div class="code-panels">
            <div
              v-for="(snippet, index) in SNIPPETS"
              :id="`panel-${snippet.id}`"
              :key="snippet.id"
              role="tabpanel"
              :aria-labelledby="`tab-${snippet.id}`"
              class="code-panel"
              :data-active="active === index || undefined"
              :inert="active !== index || undefined"
            >
              <div class="code-bar">
                <span class="code-file" translate="no">{{ snippet.file }}</span>
                <button
                  type="button"
                  class="code-copy-pill"
                  :data-copied="copied || undefined"
                  :aria-label="t('home.developers.copy')"
                  @click="copy(snippet.code)"
                >
                  <KcqIcon :name="copied ? 'check' : 'code'" :size="13" />
                  <span>{{ copied ? t("home.developers.copied") : t("home.developers.copy") }}</span>
                </button>
                <span class="visually-hidden" aria-live="polite">
                  {{ copied && active === index ? t("home.developers.copied") : "" }}
                </span>
              </div>
              <pre class="code" tabindex="0" translate="no"><code v-html="highlighted.get(snippet.id)" /></pre>
            </div>
          </div>
        </div>

        <aside id="trust" class="tv-trust-card tv-card">
          <div class="tv-trust-top">
            <h3 class="tv-trust-title">{{ t("home.trust.heading") }}</h3>
            <p class="tv-trust-body">{{ t("home.trust.body") }}</p>
            <p class="tv-trust-detail">{{ t("home.trust.detail", { brand: brand.name }) }}</p>
          </div>
          <div class="tv-trust-bottom">
            <ul class="fact-pills">
              <li v-for="fact in trustFacts" :key="fact" class="fact-pill">{{ fact }}</li>
            </ul>
            <div class="tv-community-links">
              <a :href="LINKS.github" rel="noopener" class="tv-comm-pill">
                <span>GitHub</span>
                <KcqIcon name="external" :size="12" />
              </a>
              <a :href="LINKS.qq" rel="noopener" class="tv-comm-pill">
                <span>{{ t("home.community.qq") }}</span>
                <KcqIcon name="external" :size="12" />
              </a>
              <a :href="LINKS.telegram" rel="noopener" class="tv-comm-pill">
                <span>{{ t("home.community.telegram") }}</span>
                <KcqIcon name="external" :size="12" />
              </a>
            </div>
          </div>
        </aside>
      </div>

      <!-- TradingView Market Data & Connectors Row (modeled on home-06-y13921.png Ecosystem Cards) -->
      <div class="tv-connectors-block">
        <div class="tv-connectors-head">
          <div class="tv-connectors-title-wrap">
            <a class="tv-connectors-heading" :href="docsPath(locale as PublicLocale)">
              <h3>{{ t("home.developers.connectors.heading") }}</h3>
              <KcqIcon name="arrow" :size="18" class="tv-conn-chevron" />
            </a>
            <p class="tv-connectors-sub">{{ t("home.developers.connectors.body") }}</p>
          </div>
        </div>

        <div class="tv-connectors-grid">
          <article
            v-for="conn in connectors"
            :key="conn.key"
            class="tv-connector-card tv-card"
            :data-featured="conn.featured || undefined"
          >
            <div class="tv-conn-top">
              <span class="tv-conn-emblem" aria-hidden="true">
                <img :src="conn.logo" alt="" width="40" height="40" decoding="sync" />
              </span>
              <div class="tv-conn-meta">
                <div class="tv-conn-name-row">
                  <strong translate="no">{{ conn.name }}</strong>
                  <span class="tv-conn-badge">{{ conn.badge }}</span>
                </div>
                <span class="tv-conn-markets">{{ conn.markets }}</span>
              </div>
            </div>

            <p class="tv-conn-detail">{{ conn.detail }}</p>

            <div class="tv-conn-foot">
              <span class="tv-conn-symbol t-num" translate="no">{{ conn.symbol }}</span>
              <a class="tv-conn-cta" :href="conn.href">
                <span>{{ conn.cta }}</span>
                <KcqIcon name="arrow" :size="12" class="button-arrow" />
              </a>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.tv-dev-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(28px, 4.5vw, 48px);
  min-width: 0;
}
.tv-dev-head {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 16px;
  max-width: 54rem;
  margin-inline: auto;
}
.tv-dev-head h2 {
  display: grid;
  justify-items: center;
  gap: 4px;
}
.tv-dev-head h2 span {
  display: block;
  padding-bottom: 0.05em;
}
.tv-dev-lede {
  max-width: 42rem;
}

/* Twin Portal Cards (exact TradingView /lightweight-charts/ hero pair) */
.tv-portal-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  max-width: 56rem;
  width: 100%;
  margin-inline: auto;
}
@media (min-width: 640px) {
  .tv-portal-pair {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.tv-portal-card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 24px 28px;
  border-radius: 18px;
  text-decoration: none;
  transition: border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .tv-portal-card:hover {
    border-color: var(--kcq-ink-2);
    text-decoration: none;
  }
}
.tv-portal-meta {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.tv-portal-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.tv-portal-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 22px;
  padding-inline: 8px;
  border-radius: 999px;
  border: 1px solid var(--kcq-rule);
  background: var(--kcq-control);
  color: var(--kcq-ink-soft);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}
.tv-portal-title {
  font-family: var(--kcq-font-display);
  font-size: 24px;
  line-height: 1.15;
  font-weight: 700;
}
.tv-portal-sub {
  font-size: 14px;
  color: var(--kcq-ink-soft);
  text-wrap: pretty;
}
.tv-portal-ext {
  color: var(--kcq-ink-2);
  margin-top: 2px;
}

.tv-install-row {
  display: flex;
  justify-content: center;
  min-width: 0;
}

.tv-dev-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  min-width: 0;
}
@media (min-width: 1024px) {
  .tv-dev-grid {
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    align-items: stretch;
  }
}

.code-window {
  --shiki-foreground: var(--kcq-ink);
  --shiki-background: transparent;
  --shiki-token-keyword: var(--kcq-accent-ink);
  --shiki-token-constant: var(--kcq-accent-ink);
  --shiki-token-string: var(--kcq-ink-soft);
  --shiki-token-string-expression: var(--kcq-ink-soft);
  --shiki-token-comment: var(--kcq-ink-2);
  --shiki-token-function: var(--kcq-ink);
  --shiki-token-parameter: var(--kcq-ink);
  --shiki-token-punctuation: var(--kcq-ink-2);
  --shiki-token-link: var(--kcq-accent-ink);
  min-width: 0;
  background: var(--kcq-surface);
  overflow: hidden;
}
.code-tabs {
  position: relative;
  display: flex;
  overflow-x: auto;
  padding-inline: 12px;
  border-bottom: 1px solid var(--kcq-rule);
  scrollbar-width: none;
}
.code-tab {
  flex: none;
  outline-offset: -2px;
  min-height: 44px;
  padding-inline: 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: transparent;
  color: var(--kcq-ink-2);
  cursor: pointer;
}
.code-tab[aria-selected="true"] {
  color: var(--kcq-ink);
}
.code-tab-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 1px;
  height: 2px;
  background: var(--kcq-accent);
  transform: translateX(var(--x)) scaleX(var(--w));
  transform-origin: left center;
  transition: transform var(--klc-motion-dur-slow) var(--klc-motion-ease-out);
  pointer-events: none;
}
.code-panels {
  display: grid;
}
.code-panel {
  grid-area: 1 / 1;
  min-width: 0;
}
.code-panel:not([data-active]) {
  visibility: hidden;
}
.code-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 16px 6px;
}
.code-file {
  font-size: 12px;
  color: var(--kcq-ink-2);
}
/* TradingView `</> 获取这个图表` style code button */
.code-copy-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid var(--kcq-rule);
  border-radius: 8px;
  background: transparent;
  color: var(--kcq-ink-soft);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.code-copy-pill[data-copied] {
  border-color: var(--kcq-accent);
  color: var(--kcq-ink);
}
@media (hover: hover) and (pointer: fine) {
  .code-copy-pill:hover {
    border-color: var(--kcq-accent);
    color: var(--kcq-ink);
  }
}
.code {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--kcq-rule-strong) transparent;
  outline-offset: -2px;
  padding: 6px 16px 24px 0;
  font-size: 13.5px;
  line-height: 22px;
  color: var(--kcq-ink);
  tab-size: 2;
  counter-reset: line;
}
.code :deep(.line) {
  counter-increment: line;
}
.code :deep(.line)::before {
  content: counter(line);
  display: inline-block;
  width: 44px;
  padding-right: 14px;
  text-align: right;
  color: var(--kcq-ink-2);
  opacity: 0.6;
  user-select: none;
}

/* Right Trust & BYOK Card */
.tv-trust-card {
  display: grid;
  align-content: space-between;
  gap: 24px;
  padding: clamp(24px, 3vw, 36px);
}
.tv-trust-top {
  display: grid;
  gap: 14px;
}
.tv-trust-title {
  font-family: var(--kcq-font-display);
  font-size: 24px;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-trust-body {
  font-size: 16px;
  line-height: 1.6;
  color: var(--kcq-ink-soft);
}
.tv-trust-detail {
  font-size: 14px;
  line-height: 1.6;
  color: var(--kcq-ink-2);
}
.tv-trust-bottom {
  display: grid;
  gap: 16px;
}
.fact-pills,
.tv-community-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.fact-pill {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklab, var(--kcq-accent) 32%, var(--kcq-rule));
  background: var(--kcq-accent-wash);
  color: var(--kcq-accent-text);
  font-size: 12px;
  font-weight: 600;
}
.tv-comm-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid var(--kcq-rule);
  border-radius: 999px;
  color: var(--kcq-ink);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-comm-pill:hover {
    border-color: var(--kcq-accent);
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
}

/* TradingView Market Data & Connectors Ecosystem (home-06-y13921.png) */
.tv-connectors-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 22px;
  padding-top: 12px;
  min-width: 0;
}
.tv-connectors-title-wrap {
  display: grid;
  gap: 8px;
}
.tv-connectors-heading {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  color: var(--kcq-ink);
  text-decoration: none;
}
.tv-connectors-heading h3 {
  font-family: var(--kcq-font-display);
  font-size: clamp(24px, 2.8vw, 32px);
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.tv-conn-chevron {
  transition: transform var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .tv-connectors-heading:hover {
    color: var(--kcq-accent-text);
    text-decoration: none;
  }
  .tv-connectors-heading:hover .tv-conn-chevron {
    transform: translateX(3px);
  }
}
.tv-connectors-sub {
  font-size: 15px;
  color: var(--kcq-ink-2);
  max-width: 44rem;
}
.tv-connectors-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  min-width: 0;
}
@media (min-width: 900px) {
  .tv-connectors-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.tv-connector-card {
  display: grid;
  align-content: space-between;
  gap: 18px;
  min-width: 0;
  padding: 24px;
  border-radius: 20px;
  transition: border-color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.tv-connector-card[data-featured] {
  background: radial-gradient(
      24rem 14rem at 0% 0%,
      color-mix(in oklab, var(--kcq-accent) 14%, transparent),
      transparent 75%
    ),
    var(--kcq-card-bg);
}
@media (hover: hover) and (pointer: fine) {
  .tv-connector-card:hover {
    border-color: var(--kcq-rule-strong);
  }
}
.tv-conn-top {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.tv-conn-emblem {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--kcq-control);
  box-shadow: inset 0 0 0 1px var(--kcq-rule);
}
.tv-conn-emblem img {
  width: 30px;
  height: 30px;
  border-radius: 999px;
}
.tv-conn-meta {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.tv-conn-name-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.tv-conn-name-row strong {
  font-size: 17px;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-conn-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--kcq-ink);
  color: var(--kcq-page);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.tv-conn-markets {
  font-size: 13px;
  color: var(--kcq-ink-2);
}
.tv-conn-detail {
  font-size: 14px;
  line-height: 1.58;
  color: var(--kcq-ink-soft);
}
.tv-conn-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid var(--kcq-rule);
}
.tv-conn-symbol {
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--kcq-control);
  color: var(--kcq-ink-2);
  font-family: var(--kcq-font-mono);
  font-size: 11px;
  font-weight: 600;
}
.tv-conn-cta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--kcq-ink);
  color: var(--kcq-page);
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  .tv-conn-cta:hover {
    background: var(--kcq-accent);
    color: #ffffff;
    text-decoration: none;
  }
}
</style>
