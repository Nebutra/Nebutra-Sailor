<!-- 开发者接入和托管行情目录。品牌标识属于行情源，示例标的只用于预览与打开图表。 -->
<script setup lang="ts">
import icons from "virtual:kcq-provider-icons";
import { useI18n } from "vue-i18n";
// 通达信官网 https://www.tdx.com.cn/templates/tdxOfficial/images/favicon.ico 的无损 WebP。
import tongdaxin from "../brand/tongdaxin.webp?inline";
import KcqIcon from "../components/kcq-icon.vue";
import { docsPath } from "../links";
import { usePublicLocale } from "../state/use-public-locale";
import DeveloperQuickstart from "./developer-quickstart.vue";
import { useConnectors } from "./use-connectors";

const { t } = useI18n();
const { locale } = usePublicLocale();
const { trends, rows } = useConnectors();
const logos = { gotdx: tongdaxin, ...icons };
</script>
<template>
  <section id="developers" class="band" aria-labelledby="developers-heading">
    <div class="container dev-stack">
      <DeveloperQuickstart />
      <section id="connectors" aria-labelledby="connectors-heading">
        <header>
          <div>
            <h3 id="connectors-heading">{{ t("home.developers.connectors.heading") }}</h3>
            <p>{{ t("home.developers.connectors.body") }}</p>
          </div>
          <a class="section-link" :href="docsPath(locale, 'market-data/connectors')">
            {{ t("home.developers.connectors.guide") }}
            <KcqIcon name="arrow" :size="16" />
          </a>
        </header>
        <ul role="list">
          <li v-for="row in rows" :key="row.source">
            <a class="provider" :href="row.href" :data-source="row.source">
              <span class="identity">
                <span class="mark" aria-hidden="true">
                  <img :src="logos[row.source]" width="48" height="48" alt="" />
                </span>
                <span>
                  <strong translate="no">{{ t(`home.developers.connectors.items.${row.source}.name`) }}</strong>
                  <span class="scope">{{ t(`home.developers.connectors.items.${row.source}.markets`) }}</span>
                </span>
              </span>
              <span class="example">
                <b class="t-num" translate="no">{{ row.id }}</b>
                <span class="instrument">{{ t(`home.chart.markets.${row.id}`) }}</span>
              </span>
              <svg
                ref="trends"
                class="trend"
                :class="{ gain: row.chart.returnPct > 0, loss: row.chart.returnPct < 0 }"
                viewBox="0 0 164 46"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient :id="`trend-${row.source}`" x2="0" y2="1">
                    <stop stop-color="currentColor" stop-opacity="0.22" />
                    <stop offset="1" stop-color="currentColor" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <path :d="row.chart.areaPath" :fill="`url(#trend-${row.source})`" />
                <path :d="row.chart.linePath" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" />
              </svg>
              <span class="as-of">
                <template v-if="row.date">
                  {{ t(row.cached ? "home.developers.connectors.cached" : "home.developers.connectors.asOf") }}
                  <time class="t-num" :datetime="row.date">{{ row.date }}</time>
                </template>
              </span>
              <span class="open">
                <span class="visually-hidden">{{ t("nav.app") }}</span>
                <KcqIcon name="arrow" :size="18" />
              </span>
            </a>
          </li>
        </ul>
        <details id="trust">
          <summary>
            <KcqIcon name="lock" />
            {{ t("home.trust.heading") }}
            <KcqIcon name="arrow" :size="13" />
          </summary>
          <p>{{ t("home.trust.model") }}</p>
          <p>{{ t("home.trust.market") }}</p>
        </details>
      </section>
    </div>
  </section>
</template>
<style scoped>
.dev-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(56px, 7vw, 96px);
}
header, .identity, .open, summary {
  display: flex;
  align-items: center;
}
header {
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 24px;
  flex-wrap: wrap;
  margin-bottom: 26px;
}
h3 {
  font: 600 clamp(26px, 3vw, 40px) / 1.18 var(--kcq-font-display);
  letter-spacing: -0.025em;
  text-wrap: balance;
}
header p {
  color: var(--kcq-ink-soft);
  font-size: 16px;
  line-height: 1.55;
  margin-top: 10px;
}
.section-link {
  color: var(--kcq-accent-ink);
  min-height: 44px;
}
.section-link:hover { text-decoration: underline; }
ul {
  list-style: none;
  padding: 0;
  margin: 0;
  border-block: 1px solid var(--kcq-rule);
}
li + li { border-top: 1px solid var(--kcq-rule); }
.provider {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(104px, 1fr) minmax(116px, 0.85fr) auto;
  gap: clamp(16px, 3.5vw, 60px);
  align-items: center;
  padding: 26px 12px;
  color: var(--kcq-ink);
  text-decoration: none;
  border-radius: var(--klc-radius-sm);
}
.identity { gap: 18px; }
.mark {
  display: grid;
  flex: none;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 12px;
}
.mark img { display: block; width: 100%; height: auto; }
[data-source="tradingview"] .mark { background: var(--kcq-ink); }
[data-source="tradingview"] img { width: 72%; }
:global(html[data-theme="light"] #connectors [data-source="tradingview"] img) {
  filter: brightness(0) invert(1);
}
[data-source="binance"] .mark {
  background: var(--kcq-raised);
  box-shadow: inset 0 0 0 1px var(--kcq-rule);
}
[data-source="binance"] img { width: 66%; }
.identity strong {
  font: 600 clamp(18px, 1.65vw, 22px) / 1.2 var(--kcq-font-ui);
  letter-spacing: -0.025em;
}
.example b { font-size: 17px; font-weight: 600; }
.scope, .instrument, .as-of {
  display: block;
  color: var(--kcq-ink-soft);
  font-size: 14px;
  line-height: 1.45;
}
.scope, .instrument { margin-top: 4px; }
.trend { width: 100%; max-width: 176px; justify-self: center; }
.gain { color: var(--kcq-up); }
.loss { color: var(--kcq-down); }
.as-of { text-align: end; font-size: 13px; color: var(--kcq-ink-2); }
time { display: block; color: var(--kcq-ink-soft); font-size: 14px; margin-top: 4px; }
.open {
  width: 38px;
  height: 38px;
  justify-content: center;
  border-radius: 50%;
  background: var(--kcq-control);
  transition: background-color var(--klc-motion-dur-fast), color var(--klc-motion-dur-fast);
}
.provider:is(:hover, :focus-visible) { background: var(--kcq-surface); }
.provider:is(:hover, :focus-visible) .open {
  background: var(--kcq-ink);
  color: var(--kcq-page);
}
details {
  margin-top: 12px;
  color: var(--kcq-ink-soft);
  font-size: 14px;
}
summary {
  cursor: pointer;
  gap: 8px;
  width: fit-content;
  min-height: 44px;
  list-style: none;
}
summary::-webkit-details-marker { display: none; }
summary:hover { color: var(--kcq-ink); }
summary svg:last-child { transform: rotate(90deg); }
details[open] summary svg:last-child { transform: rotate(-90deg); }
details p { max-width: 72ch; line-height: 1.65; }
@media (max-width: 959px) {
  .provider { gap: 16px; padding-inline: 0; }
  .identity { gap: 12px; }
}
@media (max-width: 759px) {
  header { margin-bottom: 12px; }
  header p { font-size: 14px; }
  .provider {
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 10px;
    padding-block: 20px;
  }
  .mark { width: 40px; height: 40px; border-radius: 10px; }
  .scope { font-size: 12px; }
  .example b { font-size: 13px; }
  .open { background: transparent; width: auto; height: auto; }
  .trend, .as-of, .instrument { display: none; }
}
@media (max-width: 369px) {
  .identity { gap: 8px; }
  .mark { width: 34px; height: 34px; border-radius: 8px; }
  .identity strong { font-size: 16px; }
  .provider { gap: 6px; }
}
</style>
