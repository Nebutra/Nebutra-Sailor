<!-- Vue 接入与托管行情分开展示，连接器进入实际品种。 -->
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import KcqIcon from "../components/kcq-icon.vue";
import { docsPath } from "../links";
import { APP_PATH } from "../routes";
import { usePublicLocale } from "../state/use-public-locale";
import DeveloperQuickstart from "./developer-quickstart.vue";
import { HERO_MARKETS, type HeroMarketId } from "./hero/bars";

const { t } = useI18n();
const { locale } = usePublicLocale();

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
      <DeveloperQuickstart />

      <div class="tv-connectors-block">
        <div class="tv-connectors-head">
          <div class="tv-connectors-title-wrap">
            <a class="tv-connectors-heading" :href="docsPath(locale, 'market-data')">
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

        <details id="trust">
          <summary>
            <KcqIcon name="lock" />
            {{ t("home.trust.heading") }}
            <KcqIcon name="arrow" :size="13" />
          </summary>
          <p>{{ t("home.trust.model") }}</p>
          <p>{{ t("home.trust.market") }}</p>
        </details>
      </div>
    </div>
  </section>
</template>
<style scoped>
.tv-dev-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(44px, 6vw, 88px);
  min-width: 0;
}
#trust {
  font-size: 14px;
  color: var(--kcq-ink-soft);
}
#trust summary { width: fit-content; }
#trust summary:hover { color: var(--kcq-ink); }
#trust p { max-width: 72ch; line-height: 1.65; margin-top: 6px; }
.tv-connectors-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 22px;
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

<style>
/* 接入条件和托管密钥使用同一种原生展开控件，无脚本也能查看。 */
#developers summary {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  list-style: none;
  cursor: pointer;
}
#developers summary::-webkit-details-marker { display: none; }
#developers summary svg:last-child { transform: rotate(90deg); }
#developers details[open] summary svg:last-child { transform: rotate(-90deg); }
@media (pointer: coarse) {
  #developers summary, #developers .requirements > a { min-height: 44px; }
}
</style>
