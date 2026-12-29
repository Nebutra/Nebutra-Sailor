<!-- 接入区使用与 Nebutra CodeBlock 相同的文件标签、品牌图标和复制操作。 -->
<script setup lang="ts">
import files from "virtual:kcq-code";
import facts from "virtual:kcq-facts";
import { useI18n } from "vue-i18n";
import mark from "../brand/kcq-button-mark-blue.svg";
import CopyCommand from "../components/copy-command.vue";
import KcqIcon from "../components/kcq-icon.vue";
import { docsPath, INSTALL_COMMAND, LINKS } from "../links";
import { usePublicLocale } from "../state/use-public-locale";
import { useExampleTabs } from "./use-example-tabs";

const vueIcon = files.find((file) => file.id === "vue")!.icon;
const { t } = useI18n();
const { locale } = usePublicLocale();
const { active, onClick, onKey } = useExampleTabs(files.length);
</script>
<template>
  <div class="integration">
    <header class="intro">
      <div class="lockup" translate="no">
        <img :src="mark" width="28" height="28" alt="KLineChartQuant" />
        <span aria-hidden="true">×</span>
        <img :src="vueIcon" width="26" height="26" alt="" />
        Vue 3
      </div>
      <h2 id="developers-heading">{{ t("home.developers.heading") }}</h2>
      <p class="description">{{ t("home.developers.body") }}</p>
      <CopyCommand
        class="install"
        :text="INSTALL_COMMAND"
        :label="t('home.developers.installCopy')"
        :done="t('home.developers.copied')"
      />
      <div class="requirements">
        <a :href="LINKS.npm" translate="no">npm v{{ facts.version }} <KcqIcon name="external" :size="13" /></a>
        <details>
          <summary>{{ t("home.developers.requirements") }} <KcqIcon name="arrow" :size="13" /></summary>
          <dl>
            <div>
              <dt>{{ t("home.developers.runtime") }}</dt>
              <dd translate="no">Vue {{ facts.workbench.vue }} · Node.js {{ facts.workbench.node }}</dd>
            </div>
            <div>
              <dt>{{ t("home.developers.bundle") }}</dt>
              <dd><a :href="facts.workbench.href">{{ facts.workbench.license }} <KcqIcon name="external" :size="13" /></a></dd>
            </div>
            <div>
              <dt>{{ t("home.developers.engine") }}</dt>
              <dd><a :href="facts.license_href">{{ facts.license }} <KcqIcon name="external" :size="13" /></a></dd>
            </div>
          </dl>
        </details>
      </div>
      <div class="actions">
        <a class="button button-contrast" :href="docsPath(locale, 'quickstart')">
          {{ t("home.developers.readme") }} <KcqIcon name="arrow" class="button-arrow" />
        </a>
        <a class="button button-quiet" :href="LINKS.github">
          <KcqIcon name="github" :size="18" /> GitHub
        </a>
      </div>
    </header>

    <div class="editor">
      <div class="toolbar">
        <div role="tablist" :aria-label="t('home.developers.tabs')" @keydown="onKey">
          <button
            v-for="(file, index) in files"
            :id="`tab-${file.id}`"
            :key="file.id"
            type="button"
            role="tab"
            :aria-selected="active === index"
            :aria-controls="`panel-${file.id}`"
            :tabindex="active === index ? 0 : -1"
            translate="no"
            @click="onClick($event, index)"
          >
            <span class="tab-face" aria-hidden="true" />
            <img :src="file.icon" alt="" width="17" height="17" />
            {{ file.file }}
          </button>
        </div>
        <CopyCommand
          v-for="(file, index) in files"
          v-show="active === index"
          :key="file.id"
          variant="icon"
          :text="file.code"
          :label="t('home.developers.copy', { file: file.file })"
          :done="t('home.developers.copied')"
        />
      </div>
      <div class="panels">
        <div
          v-for="(file, index) in files"
          :inert="active !== index"
          :aria-hidden="active !== index"
          :id="`panel-${file.id}`"
          :key="file.id"
          role="tabpanel"
          tabindex="0"
          :aria-labelledby="`tab-${file.id}`"
        >
          <pre translate="no"><code v-html="file.html" /></pre>
          <div class="hint">
            <KcqIcon name="code" :size="16" />
            <span>{{ t(`home.developers.hints.${file.id}`) }}</span>
            <a :href="docsPath(locale, file.docs)">{{ t("home.developers.guide") }} <KcqIcon name="arrow" :size="14" /></a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.integration {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
}
.intro {
  align-self: center;
  min-width: 0;
}
.lockup, .actions, .requirements, .requirements a, .toolbar, [role="tablist"], [role="tab"],
.hint, .hint a, summary {
  display: flex;
  align-items: center;
}
.lockup {
  gap: 9px;
  font: 600 18px / 1 var(--kcq-font-display);
}
.lockup span {
  margin-inline: 3px;
  color: var(--kcq-ink-2);
  font-weight: 400;
}
h2 {
  margin: 22px 0 16px;
  font: 600 clamp(36px, 4.2vw, 60px) / 1.14 var(--kcq-font-display);
  letter-spacing: -0.035em;
  text-wrap: balance;
}
.description {
  color: var(--kcq-ink-soft);
  font-size: clamp(16px, 1.3vw, 18px);
  line-height: 1.65;
  max-width: 42ch;
  text-wrap: pretty;
}
.install {
  margin-top: 26px;
  width: min(100%, 440px);
  padding: 5px 6px 5px 16px;
  justify-content: space-between;
  border-radius: 12px;
}
.actions {
  flex-wrap: wrap;
}
.requirements {
  position: relative;
  align-items: flex-start;
  margin-top: 8px;
  font-size: 13px;
  color: var(--kcq-ink-soft);
}
.requirements > a { position: absolute; min-height: 32px; }
.requirements details { width: min(100%, 440px); }
.requirements summary { margin-left: 106px; width: fit-content; }
.requirements summary:hover { color: var(--kcq-ink); }
.requirements dl {
  margin: 6px 0 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--kcq-surface);
}
.requirements dl div {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 8px;
  line-height: 1.9;
}
.requirements dd { color: var(--kcq-ink); margin: 0; }
.requirements a, .hint a {
  gap: 4px;
  color: var(--kcq-accent-ink);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}
.requirements a:hover, .hint a:hover { text-decoration: underline; }
.actions {
  margin-top: 18px;
  gap: 12px;
}
.actions .button { border-radius: 999px; padding-inline: 18px; }
.editor {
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
  align-self: center;
  border-radius: 18px;
  border: 1px solid var(--kcq-rule);
  background: linear-gradient(120deg, color-mix(in oklab, var(--kcq-accent) 5%, transparent), transparent 58%), var(--kcq-surface);
  box-shadow: 0 16px 65px -28px var(--kcq-accent-wash);
}
.toolbar {
  justify-content: space-between;
  padding: 9px 12px;
  border-bottom: 1px solid var(--kcq-rule);
}
/* 让运动中的底板始终位于两个文件名下方。 */
[role="tablist"] { isolation: isolate; gap: 4px; }
[role="tab"] {
  position: relative;
  gap: 8px;
  background: transparent;
  border: 0;
  border-radius: var(--klc-radius-md);
  padding: 0 12px;
  min-height: 36px;
  font-size: 14px;
  font-weight: 500;
  color: var(--kcq-ink-soft);
  cursor: pointer;
  transition: color var(--klc-motion-dur-press) var(--klc-motion-ease-out);
}
.tab-face {
  position: absolute;
  inset: 0;
  z-index: -1;
  visibility: hidden;
  pointer-events: none;
  border-radius: inherit;
  background: var(--kcq-raised);
  box-shadow: inset 0 0 0 1px var(--kcq-rule);
  transform-origin: left center;
}
[role="tab"][aria-selected="true"] { color: var(--kcq-ink); }
[role="tab"][aria-selected="true"] .tab-face { visibility: visible; }
@media (hover: hover) and (pointer: fine) {
  [role="tab"]:hover { color: var(--kcq-ink); }
}
/* 共用网格行，用较高文件撑开编辑器，切换不推动下方的行情目录。 */
.panels {
  display: grid;
  overflow: clip;
}
[role="tabpanel"] {
  grid-area: 1 / 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  outline-offset: -3px;
  border-radius: 0 0 18px 18px;
}
[role="tabpanel"][inert] {
  opacity: 0;
  pointer-events: none;
}
@media (prefers-reduced-motion: no-preference) {
  [role="tabpanel"] {
    transition:
      opacity 160ms ease-out 50ms,
      transform 240ms var(--klc-motion-ease-out);
  }
  [role="tabpanel"][inert] {
    transform: translateX(-8px);
    transition: opacity 90ms ease-in, transform 140ms ease-out;
  }
  [role="tabpanel"]:not([inert]) ~ [inert] { transform: translateX(8px); }
}
pre {
  flex: 1;
  counter-reset: line;
  padding: clamp(18px, 2vw, 28px) 16px;
  font: 400 clamp(12px, 1vw, 14px) / 1.7 var(--kcq-font-mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  tab-size: 2;
}
pre :deep(.line) {
  display: inline-block;
  vertical-align: top;
  position: relative;
  width: 100%;
  padding-left: 40px;
  counter-increment: line;
}
pre :deep(.line)::before {
  position: absolute;
  right: calc(100% - 24px);
  content: counter(line);
  color: var(--kcq-ink-2);
  user-select: none;
}
.hint {
  gap: 8px;
  padding: 14px 20px;
  border-top: 1px solid var(--kcq-rule);
  color: var(--kcq-ink-soft);
  font-size: 13px;
  line-height: 1.55;
}
.hint > svg { flex: none; }
.hint a { margin-left: auto; }
@media (min-width: 940px) {
  .integration {
    grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
    column-gap: clamp(40px, 5vw, 76px);
  }
}
@media (pointer: coarse) {
  [role="tab"] { min-height: var(--klc-density-hit-target-touch); }
}
@media (max-width: 560px) {
  .toolbar { padding: 6px; }
  [role="tablist"] { gap: 0; }
  [role="tab"] { font-size: 12px; padding: 0 7px; gap: 5px; }
  .actions .button { padding-inline: 14px; }
  pre { padding: 16px 12px; }
  pre :deep(.line) { padding-left: 0; }
  pre :deep(.line)::before, .hint > svg { display: none; }
  .hint { padding: 12px; font-size: 12px; }
  .install { padding-inline: 10px 4px; }
  .install :deep(code) { font-size: 12px; }
  .requirements { font-size: 12px; }
  .requirements summary { margin-left: 94px; }
}
</style>
