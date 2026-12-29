<!-- 收尾仅保留两个行动入口。右侧线稿从全站共用的蜡烛 K 字形生成。 -->
<script setup lang="ts">
import { useId } from "vue";
import { useI18n } from "vue-i18n";
import { glyphPath256 } from "../brand/glyph";
import KcqIcon from "../components/kcq-icon.vue";
import { docsPath } from "../links";
import { APP_PATH } from "../routes";
import { usePublicLocale } from "../state/use-public-locale";

const { t } = useI18n();
const { locale } = usePublicLocale();
const id = useId();
const glyph = glyphPath256();
</script>
<template>
  <section id="start" class="band band-closing closing" aria-labelledby="start-heading">
    <div class="container close-layout">
      <div class="invitation">
        <h2 id="start-heading">{{ t("home.cta.heading") }}</h2>
        <p>{{ t("home.cta.body") }}</p>
        <div class="actions">
          <a class="button button-contrast" :href="APP_PATH">
            {{ t("nav.app") }} <KcqIcon name="arrow" class="button-arrow" />
          </a>
          <a class="button button-quiet" :href="docsPath(locale, 'quickstart')">
            <KcqIcon name="code" :size="18" /> {{ t("home.cta.docs") }}
          </a>
        </div>
      </div>
      <div class="art" aria-hidden="true">
        <svg viewBox="0 0 600 400" focusable="false">
          <defs>
            <path :id="`mark-${id}`" :d="glyph" />
            <linearGradient :id="`face-${id}`" x1="0" y1="0" x2="0.85" y2="1">
              <stop stop-color="var(--kcq-ink)" />
              <stop offset="0.48" stop-color="var(--kcq-accent-ink)" />
              <stop offset="1" stop-color="var(--kcq-accent)" stop-opacity=".32" />
            </linearGradient>
            <linearGradient :id="`edge-${id}`" x1="0" y1="0" x2="0" y2="1">
              <stop stop-color="var(--kcq-accent)" />
              <stop offset=".48" stop-color="var(--kcq-accent-ink)" />
              <stop offset="1" stop-color="var(--kcq-accent)" />
            </linearGradient>
          </defs>
          <g class="guides" fill="none">
            <path d="M0 64H600M0 288H600M144 0V400M376 0V400" stroke-dasharray="2 5" />
            <path d="M139 64h10m-5-5v10M139 288h10m-5-5v10M371 64h10m-5-5v10M371 288h10m-5-5v10" />
          </g>
          <g transform="translate(132 48)">
            <use
              v-for="layer in 24"
              :key="layer"
              :href="`#mark-${id}`"
              :x="(25 - layer) * 4"
              :y="(25 - layer) * 2"
              :stroke="`url(#edge-${id})`"
              :stroke-opacity="layer / 26"
              fill="var(--kcq-page)"
              fill-opacity=".45"
            />
            <use :href="`#mark-${id}`" :fill="`url(#face-${id})`" stroke="var(--kcq-ink)" stroke-opacity=".5" />
          </g>
        </svg>
      </div>
    </div>
  </section>
</template>
<style scoped>
.closing {
  padding-block: 0;
  overflow: clip;
}
.close-layout {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  align-items: center;
}
.invitation {
  z-index: 1;
  padding-block: clamp(64px, 7vw, 104px);
}
h2 {
  font: 600 clamp(36px, 5vw, 72px) / 1.12 var(--kcq-font-display);
  letter-spacing: -0.04em;
  text-wrap: balance;
}
p {
  max-width: 31em;
  margin-top: var(--klc-space-16);
  font-size: clamp(16px, 1.3vw, 18px);
  line-height: 1.65;
  color: var(--kcq-ink-soft);
  text-wrap: balance;
}
.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 30px;
}
.actions .button {
  min-height: 46px;
  padding-inline: clamp(14px, 1.5vw, 22px);
  border-radius: var(--klc-radius-full);
}
.art {
  position: relative;
  pointer-events: none;
}
.art::before, .art::after {
  content: "";
  position: absolute;
  inset: -25% -40%;
}
.art::before {
  background: radial-gradient(closest-side, color-mix(in oklab, var(--kcq-accent) 28%, transparent), transparent);
}
.art::after {
  background: radial-gradient(var(--kcq-accent-ink) .8px, transparent 1px) center / 14px 14px;
  mask-image: radial-gradient(closest-side, transparent 26%, currentColor 50%, transparent);
  opacity: .27;
}
.art svg {
  display: block;
  position: relative;
  z-index: 1;
  width: 100%;
}
.guides {
  stroke: var(--kcq-accent-ink);
  stroke-opacity: .33;
}
.guides path + path { stroke-opacity: .9; }
@media (max-width: 759px) {
  .close-layout {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    text-align: center;
  }
  .art {
    grid-row: 1;
    width: min(80%, 312px);
    margin-top: 20px;
  }
  .invitation { padding-block: 12px 56px; }
  h2 { font-size: clamp(34px, 8vw, 48px); }
  p { max-width: 23em; margin-inline: auto; }
  .actions { justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 24px; }
}
</style>
