<script setup lang="ts">
import type { ChartController, KLineData } from "@363045841yyt/klinechart-core";
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import { drawRiskRewardOverlay, jumpChartToDate, readBarSnapshotAt } from "./chart-bridge";
import { formatCompactNumber } from "./orderflow-feed";

const props = defineProps<{
  controller: ChartController | null;
}>();

const bars = shallowRef<ReadonlyArray<KLineData>>([]);
const hoverIdx = ref<number | null>(null);
const globalLocked = ref(false);

const side = ref<"long" | "short">("long");
const entryInput = ref("100");
const stopInput = ref("96");
const targetInput = ref("112");
const maxRiskCashInput = ref("1000");
const rrDrawingIds = shallowRef<string[]>([]);
const rrFeedback = ref("");

const gotoDateInput = ref("2026-11-26");
const gotoFeedback = ref("");

let unsub: Array<() => void> = [];

function fillPricesFromLatest(close: number) {
  if (!Number.isFinite(close) || close <= 0) return;
  const decimals = close >= 100 ? 2 : 4;
  entryInput.value = close.toFixed(decimals);
  if (side.value === "long") {
    stopInput.value = (close * 0.965).toFixed(decimals);
    targetInput.value = (close * 1.105).toFixed(decimals);
  } else {
    stopInput.value = (close * 1.035).toFixed(decimals);
    targetInput.value = (close * 0.895).toFixed(decimals);
  }
}

watch(
  () => props.controller,
  (ctrl) => {
    unsub.forEach((fn) => {
      fn();
    });
    unsub = [];
    rrDrawingIds.value = [];
    if (!ctrl) {
      bars.value = [];
      hoverIdx.value = null;
      return;
    }
    const syncBars = () => {
      const next = ctrl.data.peek();
      const wasEmpty = bars.value.length === 0;
      bars.value = next;
      if (wasEmpty && next.length > 0) {
        fillPricesFromLatest(next[next.length - 1]?.close ?? 0);
      }
    };
    const syncInteract = () => {
      const snap = ctrl.interactionState.peek() as { crosshairIndex?: number | null };
      hoverIdx.value = typeof snap.crosshairIndex === "number" ? snap.crosshairIndex : null;
    };
    const syncLock = () => {
      globalLocked.value = ctrl.globalDrawingLock.peek();
    };
    syncBars();
    syncInteract();
    syncLock();
    unsub = [
      ctrl.data.subscribe(syncBars),
      ctrl.interactionState.subscribe(syncInteract),
      ctrl.globalDrawingLock.subscribe(syncLock),
    ];
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  unsub.forEach((fn) => {
    fn();
  });
});

const rrMetrics = computed(() => {
  const entry = Number(entryInput.value);
  const stop = Number(stopInput.value);
  const target = Number(targetInput.value);
  const maxRisk = Math.max(1, Number(maxRiskCashInput.value) || 1000);
  if (!Number.isFinite(entry) || !Number.isFinite(stop) || !Number.isFinite(target) || entry <= 0) {
    return null;
  }
  const perUnitRisk = side.value === "long" ? entry - stop : stop - entry;
  const perUnitReward = side.value === "long" ? target - entry : entry - target;
  if (perUnitRisk <= 0 || perUnitReward <= 0) return null;
  const ratio = perUnitReward / perUnitRisk;
  const suggestedQty = maxRisk / perUnitRisk;
  const expectedProfit = suggestedQty * perUnitReward;
  const stopPct = (perUnitRisk / entry) * 100;
  const targetPct = (perUnitReward / entry) * 100;
  return {
    entry,
    stop,
    target,
    ratio,
    suggestedQty,
    expectedProfit,
    maxRisk,
    stopPct,
    targetPct,
  };
});

function switchSide(next: "long" | "short") {
  side.value = next;
  if (bars.value.length > 0) {
    fillPricesFromLatest(bars.value[bars.value.length - 1]?.close ?? 0);
  }
}

function applyRiskRewardOnChart() {
  if (!props.controller || !rrMetrics.value) {
    rrFeedback.value = "请确认止盈与止损价方向正确（做多：止盈 > 入场 > 止损）";
    return;
  }
  if (bars.value.length < 2) {
    rrFeedback.value = "请先在图表选择商品加载 K 线后再画框";
    return;
  }
  rrDrawingIds.value = drawRiskRewardOverlay(props.controller, {
    side: side.value,
    entry: rrMetrics.value.entry,
    stop: rrMetrics.value.stop,
    target: rrMetrics.value.target,
    rrRatio: rrMetrics.value.ratio,
    previousIds: rrDrawingIds.value,
  });
  rrFeedback.value = "已在主图画出绿盈红损测算框，可直接拖动微调";
}

function clearRiskReward() {
  if (!props.controller || rrDrawingIds.value.length === 0) return;
  try {
    props.controller.removeBatch(rrDrawingIds.value);
  } catch {
    // Ignore
  }
  rrDrawingIds.value = [];
  rrFeedback.value = "已清除盈亏比测算框";
}

async function handleJumpDate(presetDaysAgo?: number) {
  if (!props.controller) return;
  if (typeof presetDaysAgo === "number") {
    const base =
      bars.value.length > 0
        ? (bars.value[bars.value.length - 1]?.timestamp ?? Date.now())
        : Date.now();
    const d = new Date(base - presetDaysAgo * 86_400_000);
    gotoDateInput.value = d.toISOString().slice(0, 10);
  }
  const res = await jumpChartToDate(
    props.controller,
    gotoDateInput.value,
    `定位 ${gotoDateInput.value}`,
  );
  gotoFeedback.value = res.message;
}

function toggleLockDrawings() {
  if (!props.controller) return;
  props.controller.setGlobalDrawingLock(!globalLocked.value);
}

const dataWindow = computed(() => readBarSnapshotAt(bars.value, hoverIdx.value));
</script>

<template>
  <div class="pro-panel-grid tools-three-col">
    <!-- Tool 1: Risk / Reward & Position Size Calculator -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <strong class="pro-subcard__title">拉框算盈亏比 &amp; 建议仓位</strong>
        <div class="pro-pill-switch" role="group" aria-label="做多或做空">
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': side === 'long' }"
            @click="switchSide('long')"
          >
            做多
          </button>
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': side === 'short' }"
            @click="switchSide('short')"
          >
            做空
          </button>
        </div>
      </header>

      <div class="tools-form-grid">
        <label class="pro-field">
          <span>入场价</span>
          <input v-model="entryInput" type="text" inputmode="decimal" class="pro-input" />
        </label>
        <label class="pro-field">
          <span>止损防守价</span>
          <input v-model="stopInput" type="text" inputmode="decimal" class="pro-input" />
        </label>
        <label class="pro-field">
          <span>止盈目标价</span>
          <input v-model="targetInput" type="text" inputmode="decimal" class="pro-input" />
        </label>
        <label class="pro-field">
          <span>单笔最多亏 (元/U)</span>
          <input v-model="maxRiskCashInput" type="text" inputmode="decimal" class="pro-input" />
        </label>
      </div>

      <div v-if="rrMetrics" class="rr-summary-bar">
        <div>
          <span>盈亏比</span>
          <strong :class="rrMetrics.ratio >= 2 ? 'tone-up' : ''">
            1 : {{ rrMetrics.ratio.toFixed(2) }}
          </strong>
        </div>
        <div>
          <span>建议买入数量</span>
          <strong>
            {{
              rrMetrics.suggestedQty >= 10
                ? rrMetrics.suggestedQty.toFixed(0)
                : rrMetrics.suggestedQty.toFixed(3)
            }}
          </strong>
        </div>
        <div>
          <span>止盈 / 止损幅度</span>
          <span>
            <em class="tone-up">+{{ rrMetrics.targetPct.toFixed(1) }}%</em> /
            <em class="tone-down">-{{ rrMetrics.stopPct.toFixed(1) }}%</em>
          </span>
        </div>
      </div>

      <div class="pro-action-row">
        <button type="button" class="pro-btn pro-btn--primary" @click="applyRiskRewardOnChart">
          一键画上主图（绿盈红损框）
        </button>
        <button
          v-if="bars.length > 0"
          type="button"
          class="pro-btn"
          @click="fillPricesFromLatest((bars[bars.length - 1]?.close ?? 0))"
        >
          取最新现价
        </button>
        <button
          v-if="rrDrawingIds.length > 0"
          type="button"
          class="pro-btn"
          @click="clearRiskReward"
        >
          清除
        </button>
      </div>
      <p v-if="rrFeedback" class="pro-feedback-note">{{ rrFeedback }}</p>
    </section>

    <!-- Tool 2: Go to Date & Drawing Quick Control -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <strong class="pro-subcard__title">历史日期秒跳 &amp; 画线总控</strong>
        <span class="pro-muted-note">自动补齐历史数据并居中</span>
      </header>

      <form class="goto-row" @submit.prevent="handleJumpDate()">
        <label class="pro-field goto-field">
          <span>输入复盘日期 (YYYY-MM-DD)</span>
          <input
            v-model="gotoDateInput"
            type="text"
            placeholder="2026-11-26"
            class="pro-input"
          />
        </label>
        <button type="submit" class="pro-btn pro-btn--primary">立即跳转定位</button>
      </form>

      <div class="pro-quick-row">
        <button type="button" class="pro-btn pro-btn--sm" @click="handleJumpDate(30)">
          跳至 1 个月前
        </button>
        <button type="button" class="pro-btn pro-btn--sm" @click="handleJumpDate(90)">
          跳至 3 个月前
        </button>
        <button type="button" class="pro-btn pro-btn--sm" @click="handleJumpDate(180)">
          跳至半年前
        </button>
      </div>
      <p v-if="gotoFeedback" class="pro-feedback-note">{{ gotoFeedback }}</p>

      <div class="pro-divider" />

      <div class="pro-quick-row">
        <button
          type="button"
          class="pro-btn pro-btn--sm"
          :class="{ 'pro-btn--primary': globalLocked }"
          @click="toggleLockDrawings"
        >
          {{ globalLocked ? "已锁定画线防误触" : "锁定全部画线" }}
        </button>
        <button
          type="button"
          class="pro-btn pro-btn--sm"
          @click="props.controller?.undoDrawing()"
        >
          撤回画线
        </button>
        <button
          type="button"
          class="pro-btn pro-btn--sm"
          @click="props.controller?.scrollToRight()"
        >
          回到最新一根
        </button>
      </div>
    </section>

    <!-- Tool 3: Precision Data Window -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <strong class="pro-subcard__title">精确数值窗（跟随鼠标十字线）</strong>
        <span class="pro-badge">
          {{ dataWindow?.isHovered ? "十字线悬停" : "最新收盘" }}
        </span>
      </header>

      <div v-if="!dataWindow" class="tape-empty">选择商品后自动显示单根 K 线完整精确数值</div>
      <dl v-else class="data-window-list">
        <div>
          <dt>K 线时间</dt>
          <dd>{{ dataWindow.dateText }}</dd>
        </div>
        <div>
          <dt>开盘 / 收盘</dt>
          <dd>{{ dataWindow.open }} / <strong>{{ dataWindow.close }}</strong></dd>
        </div>
        <div>
          <dt>最高 / 最低</dt>
          <dd class="tone-up">{{ dataWindow.high }} <span class="pro-muted-note">/</span> <span class="tone-down">{{ dataWindow.low }}</span></dd>
        </div>
        <div>
          <dt>单根涨跌幅</dt>
          <dd :class="dataWindow.changePct >= 0 ? 'tone-up' : 'tone-down'">
            {{ dataWindow.changePct >= 0 ? "+" : "" }}{{ dataWindow.changePct.toFixed(2) }}%
          </dd>
        </div>
        <div>
          <dt>高低振幅</dt>
          <dd>{{ dataWindow.amplitudePct.toFixed(2) }}%</dd>
        </div>
        <div>
          <dt>成交量</dt>
          <dd>{{ formatCompactNumber(dataWindow.volume) }}</dd>
        </div>
        <div>
          <dt>偏离 MA20</dt>
          <dd :class="dataWindow.distMa20Pct >= 0 ? 'tone-up' : 'tone-down'">
            {{ dataWindow.distMa20Pct >= 0 ? "+" : "" }}{{ dataWindow.distMa20Pct.toFixed(2) }}%
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>
