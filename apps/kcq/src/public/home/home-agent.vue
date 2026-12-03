<!--
  Fold 3 — TradingView `/features/` Interactive Capability & AI Agent Tour:
  - Floating blurred capsule dock (`rgba(0,0,0,0.65)` + `blur(8px)` + `#303030` border).
  - Monumental centered `.t-tv-section` H2 (`76px`) with Electric Blue → Ultraviolet gradient line.
  - 4 borderless minimal icon-top capability columns (exact `tv-features-04-fold4.png` grammar).
  - Giant `24px`-radius `tv-card` showcase: stacked `28px–32px` bold clickable chapter titles on the
    left (`#FFFFFF` active vs muted `#666666` inactive) driving the real interactive AI Agent
    console + `AgentChart` replay on the right.
-->
<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import facts from "virtual:kcq-facts";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { glyphDots } from "../brand/glyph";
import KcqIcon, { type IconName } from "../components/kcq-icon.vue";
import AgentChart from "./agent/agent-chart.vue";
import { useProvideReplay } from "./agent/replay";
import { CACHED_BARS } from "./hero/bars";
import { type AgentStory, createAgentStory } from "./motion/agent-story";

const { t, tm, rt } = useI18n();

const lastClose = CACHED_BARS.at(-1)?.close ?? 0;

/** Every name must exist in the registry; developer-snippets.test.ts checks them against the source. */
const CALLS = [
  { tool: "drawings_list", input: {} },
  {
    tool: "drawings_write",
    input: {
      action: "create",
      kind: "horizontal-line",
      row: 0,
      anchors: [{ price: lastClose }],
      style: { stroke: "#2962FF" },
    },
  },
  { tool: "instruments_query", input: { symbol: "000300" } },
  {
    tool: "comparisons_write",
    input: { action: "create", symbol: "000300", source: "gotdx", instrumentType: "index" },
  },
] as const;
const registered = new Set(facts.tools.names);
const calls = CALLS.filter((call) => registered.has(call.tool)).map((call) => ({
  ...call,
  safety: facts.tools.safety[call.tool]!,
}));

const replay = useProvideReplay(calls.length);
const { step, playing, running, speed } = replay;

const CHAPTER_STEPS = [1, 2, 4].map((value) => Math.min(value, calls.length));
const chapter = computed(() => {
  let current = 0;
  CHAPTER_STEPS.forEach((value, index) => {
    if (step.value >= value) current = index;
  });
  return current;
});

const DOCK_ITEMS = [
  { key: "agent", href: "#agent", active: true },
  { key: "summary", href: "#summary", active: false },
  { key: "ideas", href: "#ideas", active: false },
  { key: "performance", href: "#performance", active: false },
  { key: "scripts", href: "#developers", active: false },
] as const;

const METRIC_ICONS: readonly IconName[] = ["grid", "search", "spark", "bell"];
interface MetricMessage {
  title: string;
  body: string;
}
interface ChapterMessage {
  title: string;
  body: string;
}

const featureMetrics = computed(() =>
  (tm("home.agent.metrics") as unknown as MetricMessage[]).map((item, idx) => ({
    icon: METRIC_ICONS[idx] ?? "spark",
    title: rt(item.title),
    body: rt(item.body),
  })),
);

const chapterCards = computed(() =>
  (tm("home.agent.chapters") as unknown as ChapterMessage[]).map((item) => ({
    title: rt(item.title),
    body: rt(item.body),
  })),
);

const storyActive = ref(false);
const pinned = ref<HTMLElement>();
const track = ref<HTMLElement>();
const typed = ref(1);
let story: AgentStory | undefined;
onMounted(() => {
  story = createAgentStory(pinned.value!, {
    track: () => track.value,
    onEnable: (active) => {
      storyActive.value = active;
      typed.value = 1;
      if (!active) replay.seek(calls.length);
    },
    onProgress: (progress) => {
      typed.value = Math.min(1, progress * (calls.length + 1));
      replay.scrub(progress);
    },
  });
});
const promptText = computed(() => t("home.agent.prompt"));
const shownPrompt = computed(() =>
  storyActive.value && step.value === 0 && !playing.value
    ? promptText.value.slice(0, Math.round(promptText.value.length * typed.value))
    : promptText.value,
);
onBeforeUnmount(() => {
  story?.revert();
});

const COLUMNS = 21;
const ROWS = 21;
const dots = glyphDots(COLUMNS, ROWS, 16, calls.length);
const circles = (list: typeof dots, r: number) =>
  list
    .map(
      (dot) =>
        `M${(dot.column + 0.5 - r).toFixed(2)} ${dot.row + 0.5}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`,
    )
    .join("");
const bands = calls.map((_, band) =>
  circles(
    dots.filter((dot) => dot.onGlyph && dot.band === band),
    0.34,
  ),
);

const progress = computed(() =>
  t("home.agent.progress", { done: step.value, total: calls.length }),
);
const state = (index: number) =>
  index < step.value ? "done" : index === running.value ? "running" : "queued";
const { copy, copied, text: copiedText } = useClipboard({ copiedDuring: 1600, legacy: true });
</script>
<template>
  <section id="agent" class="band tv-features-band" aria-labelledby="agent-heading">
    <div class="container tv-features-stack">
      <!-- Floating Glass Pill Dock (exact TradingView /features/ dock) -->
      <nav class="tv-pill-dock-wrap" :aria-label="t('home.agent.dockLabel')">
        <div class="tv-pill-dock">
          <a
            v-for="item in DOCK_ITEMS"
            :key="item.key"
            :href="item.href"
            class="tv-dock-item"
            :data-active="item.active || undefined"
          >
            {{ t(`home.agent.dock.${item.key}`) }}
          </a>
        </div>
      </nav>

      <!-- Monumental Centered H2 -->
      <header class="tv-section-header">
        <h2 id="agent-heading" class="t-tv-section">
          <span>{{ t("home.agent.line1") }}</span>
          <span class="t-tv-gradient">{{ t("home.agent.line2") }}</span>
        </h2>
        <p class="t-lede tv-section-lede">{{ t("home.agent.body") }}</p>
      </header>

      <!-- 4 Borderless Minimal Icon-Top Columns (TradingView /features/ fold 4) -->
      <div class="tv-minimal-cols">
        <div v-for="metric in featureMetrics" :key="metric.title" class="tv-minimal-col">
          <span class="tv-minimal-icon" aria-hidden="true">
            <KcqIcon :name="metric.icon" :size="24" />
          </span>
          <h3 class="tv-minimal-title">{{ metric.title }}</h3>
          <p class="tv-minimal-body">{{ metric.body }}</p>
        </div>
      </div>

      <!-- Giant 24px-Radius Interactive Showcase Stage -->
      <div ref="track" class="agent-story" :data-story="storyActive || undefined">
        <div ref="pinned" class="tv-showcase-card tv-card">
          <!-- Left: TradingView 32px Stacked Clickable Titles (#FFFFFF active vs #555555 muted) -->
          <ol class="tv-stacked-switcher">
            <li v-for="(item, index) in chapterCards" :key="item.title">
              <button
                type="button"
                class="tv-stack-btn"
                :aria-current="chapter === index ? 'step' : undefined"
                @click="replay.seek(CHAPTER_STEPS[index]!)"
              >
                <span class="tv-stack-title">{{ item.title }}</span>
                <span v-if="chapter === index" class="tv-stack-desc">{{ item.body }}</span>
              </button>
            </li>
          </ol>

          <!-- Right: Real Interactive Agent Console + Chart -->
          <div class="agent-console product-frame" :data-playing="playing || undefined">
            <div class="console-bar">
              <span class="t-ui console-title">{{ t("home.agent.console") }} · {{ facts.tools.count }} Tools</span>
              <svg
                class="console-glyph"
                :viewBox="`0 0 ${COLUMNS} ${ROWS}`"
                role="img"
                :aria-label="`${t('home.agent.fieldLabel')} ${progress}`"
              >
                <defs>
                  <pattern id="agent-ground" width="1" height="1" patternUnits="userSpaceOnUse">
                    <circle class="glyph-dot" cx="0.5" cy="0.5" r="0.16" />
                  </pattern>
                </defs>
                <rect :width="COLUMNS" :height="ROWS" fill="url(#agent-ground)" />
                <path
                  v-for="(band, index) in bands"
                  :key="index"
                  :d="band"
                  :class="['glyph-dot', index < step ? 'is-lit' : 'is-mark']"
                />
              </svg>
            </div>

            <div class="console-body">
              <div class="transcript">
                <p class="transcript-prompt">
                  <span class="t-ui transcript-who">{{ t("home.agent.you") }}</span>
                  <span>
                    <span class="visually-hidden">{{ promptText }}</span>
                    <span aria-hidden="true">{{ shownPrompt }}</span><span
                      v-if="shownPrompt.length < promptText.length"
                      class="caret"
                      aria-hidden="true"
                    /><span class="ghost" aria-hidden="true">{{ promptText.slice(shownPrompt.length) }}</span>
                  </span>
                </p>
                <ol class="transcript-calls" aria-live="polite">
                  <li v-for="(call, index) in calls" :key="call.tool" class="call" :data-state="state(index)">
                    <span class="call-mark" aria-hidden="true">
                      <KcqIcon v-if="state(index) === 'done'" name="check" :size="12" />
                    </span>
                    <span class="call-head">
                      <span class="call-name" translate="no">{{ call.tool }}</span>
                      <span class="call-safety" :data-safety="call.safety">{{ t(`home.agent.safety.${call.safety}`) }}</span>
                    </span>
                    <span class="call-result">
                      <span v-if="state(index) === 'running'" class="shimmer">{{ t("home.agent.running") }}</span>
                      <template v-else>{{ t("home.agent.returns", { result: rt(tm("home.agent.results")[index]!) }) }}</template>
                    </span>
                  </li>
                </ol>
              </div>
              <AgentChart class="console-chart" />
            </div>

            <div class="scrubber" role="group" :aria-label="t('home.agent.scrub')">
              <button type="button" class="scrub-button" :aria-label="t('home.agent.back')" :disabled="step === 0" @click="replay.seek(step - 1)">
                <KcqIcon name="step-back" :size="14" />
              </button>
              <button
                type="button"
                class="scrub-button scrub-play"
                :aria-label="playing ? t('home.agent.pause') : step >= calls.length ? t('home.agent.replay') : t('home.agent.play')"
                @click="replay.toggle()"
              >
                <KcqIcon :name="playing ? 'pause' : step >= calls.length ? 'replay' : 'play'" :size="14" />
              </button>
              <button type="button" class="scrub-button" :aria-label="t('home.agent.forward')" :disabled="step >= calls.length" @click="replay.seek(step + 1)">
                <KcqIcon name="step-forward" :size="14" />
              </button>
              <ol class="scrub-track">
                <li v-for="index in calls.length" :key="index">
                  <button
                    type="button"
                    class="scrub-tick"
                    :data-done="index <= step || undefined"
                    :aria-label="t('home.agent.step', { step: index, total: calls.length })"
                    :aria-current="index === step ? 'step' : undefined"
                    @click="replay.seek(index)"
                  />
                </li>
              </ol>
              <button type="button" class="scrub-button scrub-speed t-num" :aria-label="`${t('home.agent.speed')} ${speed}×`" @click="replay.cycleSpeed()">
                {{ speed }}×
              </button>
            </div>

            <ul class="composer" :aria-label="t('home.agent.chipsLabel')">
              <li v-for="(chip, index) in (tm('home.agent.chips') as unknown as string[])" :key="index">
                <button
                  type="button"
                  class="suggestion"
                  :data-copied="(copied && copiedText === rt(chip)) || undefined"
                  @click="copy(rt(chip))"
                >
                  <KcqIcon name="prompt" :size="12" />
                  <span>{{ rt(chip) }}</span>
                </button>
              </li>
            </ul>
            <p class="visually-hidden" aria-live="polite">{{ copied ? t("home.agent.chipCopied") : "" }}</p>
            <p class="console-note t-ui">{{ t("home.agent.note", { commit: facts.commit.slice(0, 8) }) }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.tv-features-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(36px, 5vw, 64px);
  min-width: 0;
}

/* TradingView Floating Glass Pill Dock */
.tv-pill-dock-wrap {
  display: flex;
  justify-content: center;
  min-width: 0;
}
.tv-pill-dock {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 5px;
  border: 1px solid var(--kcq-rule);
  border-radius: 36px;
  background: var(--kcq-dock-bg);
  backdrop-filter: blur(8px);
}
.tv-pill-dock::-webkit-scrollbar {
  display: none;
}
.tv-dock-item {
  flex: none;
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 16px;
  border-radius: 30px;
  color: var(--kcq-ink-soft);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}
.tv-dock-item[data-active] {
  background: var(--kcq-ink);
  color: var(--kcq-page);
  font-weight: 600;
}
@media (hover: hover) and (pointer: fine) {
  .tv-dock-item:not([data-active]):hover {
    color: var(--kcq-ink);
    background: var(--kcq-hover);
    text-decoration: none;
  }
}

.tv-section-header {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 18px;
  max-width: 54rem;
  margin-inline: auto;
}
.tv-section-header h2 {
  display: grid;
  justify-items: center;
  gap: 4px;
}
.tv-section-header h2 span {
  display: block;
  padding-bottom: 0.05em;
}
.tv-section-lede {
  max-width: 40rem;
}

/* 4 Borderless Minimal Columns (exact match to TradingView /features/ fold 4) */
.tv-minimal-cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px 24px;
}
@media (min-width: 640px) {
  .tv-minimal-cols {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 1024px) {
  .tv-minimal-cols {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.tv-minimal-col {
  display: grid;
  align-content: start;
  gap: 10px;
}
.tv-minimal-icon {
  display: inline-flex;
  color: var(--kcq-ink);
  margin-bottom: 4px;
}
.tv-minimal-title {
  font-size: 18px;
  line-height: 1.3;
  font-weight: 700;
  color: var(--kcq-ink);
}
.tv-minimal-body {
  font-size: 14px;
  line-height: 1.55;
  color: var(--kcq-ink-2);
}

/* Giant 24px-radius Showcase Stage */
.agent-story {
  display: flow-root;
  min-width: 0;
}
.tv-showcase-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px;
  padding: clamp(20px, 3.5vw, 40px);
}
@media (min-width: 1024px) {
  .tv-showcase-card {
    grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
    align-items: center;
    gap: 36px;
  }
  .agent-story[data-story] .tv-showcase-card {
    position: sticky;
    top: calc(var(--kcq-header-height) + 20px);
    margin-bottom: 18vh;
  }
}

/* Stacked 32px Bold Clickable Titles (#FFFFFF active vs #555555 inactive) */
.tv-stacked-switcher {
  display: grid;
  align-content: center;
  gap: 18px;
}
.tv-stack-btn {
  display: grid;
  gap: 8px;
  width: 100%;
  padding: 6px 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.tv-stack-title {
  font-family: var(--kcq-font-display);
  font-size: clamp(22px, 2.6vw, 34px);
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: color-mix(in oklab, var(--kcq-ink-2) 68%, var(--kcq-page));
  transition: color var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.tv-stack-btn[aria-current="step"] .tv-stack-title {
  color: var(--kcq-ink);
}
@media (hover: hover) and (pointer: fine) {
  .tv-stack-btn:hover .tv-stack-title {
    color: var(--kcq-ink-soft);
  }
  .tv-stack-btn[aria-current="step"]:hover .tv-stack-title {
    color: var(--kcq-ink);
  }
}
.tv-stack-desc {
  font-size: 15px;
  line-height: 1.6;
  color: var(--kcq-ink-soft);
  max-width: 24rem;
}

/* Agent Console */
.agent-console {
  display: grid;
  align-self: start;
  min-width: 0;
  background: var(--kcq-chart-ground);
}
.console-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--kcq-rule);
  color: var(--kcq-ink-2);
}
.console-title {
  font-weight: 600;
}
.console-glyph {
  width: 24px;
  height: 24px;
}
.glyph-dot {
  fill: var(--kcq-rule);
  transition: fill var(--klc-motion-dur-fast) var(--klc-motion-ease-out);
}
.glyph-dot.is-mark {
  fill: var(--kcq-rule-strong);
}
.glyph-dot.is-lit {
  fill: var(--kcq-accent);
}
.console-body {
  display: grid;
}
.transcript {
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 16px;
}
.transcript-prompt {
  display: grid;
  gap: 4px;
  min-height: 60px;
  font-size: 14px;
  line-height: 1.5;
}
.transcript-who {
  color: var(--kcq-ink-2);
}
.ghost {
  color: var(--kcq-ink-2);
}
.caret {
  display: inline-block;
  width: 1px;
  height: 1.1em;
  margin-left: 1px;
  vertical-align: text-bottom;
  background: var(--kcq-accent);
}
.transcript-calls {
  display: grid;
  gap: 8px;
}
.call {
  display: grid;
  grid-template-columns: 16px minmax(0, 1fr);
  gap: 0 8px;
  font-size: 12px;
  line-height: 1.4;
}
.call > :not(.call-mark) {
  grid-column: 2;
}
.call[data-state="queued"] .call-name {
  color: var(--kcq-ink-2);
}
.call-mark {
  grid-row: 1;
  display: grid;
  place-items: center;
  width: 12px;
  height: 12px;
  margin-top: 2px;
  border: 1px solid var(--kcq-rule-strong);
  border-radius: 999px;
  color: var(--kcq-ink);
}
.call[data-state="done"] .call-mark {
  border-color: transparent;
  color: var(--kcq-accent-text);
}
.call[data-state="running"] .call-mark {
  border-color: var(--kcq-accent);
  border-top-color: transparent;
  animation: spin 900ms linear infinite;
}
@keyframes spin {
  to {
    rotate: 1turn;
  }
}
.call-head {
  grid-row: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
}
.call-name {
  color: var(--kcq-ink);
  font-family: var(--kcq-font-mono);
  font-weight: 500;
}
.call-safety,
.call-result {
  color: var(--kcq-ink-2);
}
.shimmer {
  color: transparent;
  background: linear-gradient(
      90deg,
      var(--kcq-ink-2) 0%,
      var(--kcq-ink-2) 40%,
      var(--kcq-ink) 50%,
      var(--kcq-ink-2) 60%,
      var(--kcq-ink-2) 100%
    )
    0 0 / 300% 100%;
  background-clip: text;
  -webkit-background-clip: text;
  animation: shimmer 1.6s linear infinite;
}
@keyframes shimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0 0;
  }
}
.console-chart {
  border-top: 1px solid var(--kcq-rule);
}
.scrubber {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  border-top: 1px solid var(--kcq-rule);
}
.scrub-button {
  display: inline-grid;
  place-items: center;
  min-width: 32px;
  height: 32px;
  padding: 0 4px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--kcq-ink);
  font-size: 12px;
  cursor: pointer;
}
.scrub-button:disabled {
  color: var(--kcq-ink-2);
  opacity: 0.5;
  cursor: default;
}
.scrub-play {
  background: var(--kcq-control);
}
.scrub-track {
  display: flex;
  flex: 1;
  gap: 4px;
  margin-inline: 8px;
}
.scrub-track li {
  flex: 1;
}
.scrub-tick {
  display: block;
  width: 100%;
  height: 32px;
  padding: 0;
  border: 0;
  background: linear-gradient(var(--kcq-rule-strong), var(--kcq-rule-strong)) center / 100% 2px no-repeat;
  cursor: pointer;
}
.scrub-tick[data-done] {
  background-image: linear-gradient(var(--kcq-accent), var(--kcq-accent));
}
.composer {
  display: grid;
  gap: 2px 16px;
  padding: 8px 16px;
  border-top: 1px solid var(--kcq-rule);
}
.suggestion {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 30px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--kcq-ink-2);
  font-size: 12px;
  text-align: left;
  cursor: copy;
}
.suggestion[data-copied] {
  color: var(--kcq-ink);
}
@media (hover: hover) and (pointer: fine) {
  .suggestion:hover {
    color: var(--kcq-ink);
  }
}
.console-note {
  padding: 0 16px 12px;
  color: var(--kcq-ink-2);
}
@media (min-width: 768px) {
  .console-body {
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  }
  .composer {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .console-chart {
    align-self: center;
    border-top: 0;
    border-left: 1px solid var(--kcq-rule);
  }
}
@media (prefers-reduced-motion: reduce) {
  .shimmer {
    animation: none;
    color: var(--kcq-ink-2);
    background: none;
  }
  .call[data-state="running"] .call-mark {
    animation: none;
  }
}
</style>
