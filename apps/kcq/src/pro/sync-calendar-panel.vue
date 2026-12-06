<script setup lang="ts">
import type { ChartController, SymbolSpec } from "@363045841yyt/klinechart-core";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { formatBarDate } from "./chart-bridge";
import {
  type CalendarEventItem,
  type CloudWatchlistEntry,
  DEFAULT_CLOUD_WATCHLIST,
  fetchFinancialCalendar,
  saveCustomSyncKey,
} from "./hub-client";

const props = defineProps<{
  controller: ChartController | null;
  syncKey: string;
  signedIn: boolean;
  cloudConnected: boolean;
  lastSyncedAt: number | null;
  watchlist: ReadonlyArray<CloudWatchlistEntry>;
  onPushCloudNow: () => Promise<void>;
  onPullCloudByKey: (key: string) => Promise<boolean>;
  onAddCurrentToWatchlist: () => void;
  onRemoveFromWatchlist: (symbol: string) => void;
  onOpenCalendarOrWatchItem: (opts: {
    symbol: string;
    source: string;
    exchange: string;
    gotoDate?: string;
    eventLabel?: string;
  }) => void;
}>();

const primarySpec = shallowRef<SymbolSpec | null>(null);
const calendarItems = shallowRef<ReadonlyArray<CalendarEventItem>>([]);
const calFilter = ref<"all" | "earnings" | "dividend" | "macro">("all");
const inputSyncCode = ref("");
const syncFeedback = ref("");
const copiedCode = ref(false);
const syncingBusy = ref(false);

let unsub: Array<() => void> = [];

watch(
  () => props.controller,
  (ctrl) => {
    unsub.forEach((fn) => {
      fn();
    });
    unsub = [];
    if (!ctrl) return;
    const sync = () => {
      primarySpec.value = ctrl.symbols.peek()[0] ?? null;
    };
    sync();
    unsub = [ctrl.symbols.subscribe(sync)];
  },
  { immediate: true },
);

onMounted(async () => {
  calendarItems.value = await fetchFinancialCalendar();
});

onBeforeUnmount(() => {
  unsub.forEach((fn) => {
    fn();
  });
});

const filteredCalendar = computed(() => {
  if (calFilter.value === "all") return calendarItems.value;
  return calendarItems.value.filter((item) => item.kind === calFilter.value);
});

const displayWatchlist = computed(() =>
  props.watchlist.length > 0 ? props.watchlist : DEFAULT_CLOUD_WATCHLIST,
);

async function copySyncCode() {
  try {
    await navigator.clipboard.writeText(props.syncKey);
    copiedCode.value = true;
    setTimeout(() => {
      copiedCode.value = false;
    }, 1800);
  } catch {
    syncFeedback.value = `你的同步码：${props.syncKey}`;
  }
}

async function handleManualPush() {
  syncingBusy.value = true;
  syncFeedback.value = "";
  try {
    await props.onPushCloudNow();
    syncFeedback.value = "已把当前多标签、全部图表画线与自选股备份到云端";
  } finally {
    syncingBusy.value = false;
  }
}

async function handleBindAndPull() {
  const code = inputSyncCode.value.trim();
  if (!saveCustomSyncKey(code)) {
    syncFeedback.value = "同步码需为 6–64 位字母、数字、下划线或连字符";
    return;
  }
  syncingBusy.value = true;
  try {
    const ok = await props.onPullCloudByKey(code);
    syncFeedback.value = ok
      ? "已从云端恢复画线、自选清单与工作区状态！"
      : "该同步码暂无云端存档，后续修改将自动同步至此码。";
    inputSyncCode.value = "";
  } finally {
    syncingBusy.value = false;
  }
}

function kindBadgeLabel(kind: CalendarEventItem["kind"]): string {
  if (kind === "earnings") return "财报发布";
  if (kind === "dividend") return "分红除权";
  return "宏观重磅";
}
</script>

<template>
  <div class="pro-panel-grid sync-two-col">
    <!-- Left: Cloud Workspace Sync + Cloud Watchlist -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <div class="pro-subcard__title-group">
          <strong class="pro-subcard__title">换电脑换手机 · 自动云同步</strong>
          <span class="pro-badge" :class="props.cloudConnected ? 'pro-badge--up' : ''">
            {{ props.cloudConnected ? "云端实时同步" : "本机存储" }}
          </span>
        </div>
        <span v-if="props.lastSyncedAt" class="pro-muted-note">
          上次同步 {{ formatBarDate(props.lastSyncedAt).slice(11) || "刚刚" }}
        </span>
      </header>

      <div class="sync-code-box">
        <div class="sync-code-meta">
          <span class="pro-muted-note">
            {{ props.signedIn ? "已绑定当前登录账号云空间：" : "跨设备专属云同步码（手机输入即可接力看图）：" }}
          </span>
          <code class="sync-code-pill">{{ props.syncKey }}</code>
        </div>
        <div class="pro-quick-row">
          <button type="button" class="pro-btn pro-btn--sm" @click="copySyncCode">
            {{ copiedCode ? "已复制同步码" : "复制同步码" }}
          </button>
          <button
            type="button"
            class="pro-btn pro-btn--sm pro-btn--primary"
            :disabled="syncingBusy"
            @click="handleManualPush"
          >
            {{ syncingBusy ? "同步中…" : "立即备份画线与自选" }}
          </button>
        </div>
      </div>

      <form v-if="!props.signedIn" class="sync-bind-row" @submit.prevent="handleBindAndPull">
        <input
          v-model="inputSyncCode"
          type="text"
          aria-label="输入其他设备的云同步码"
          placeholder="粘贴另一台电脑/手机的同步码恢复画线…"
          class="pro-input"
        />
        <button type="submit" class="pro-btn pro-btn--sm" :disabled="syncingBusy">
          拉取恢复
        </button>
      </form>
      <p v-if="syncFeedback" class="pro-feedback-note">{{ syncFeedback }}</p>

      <div class="pro-divider" />

      <div class="watchlist-header">
        <strong class="pro-subcard__title">云端跨市场自选股</strong>
        <button
          v-if="primarySpec?.instrument.symbol"
          type="button"
          class="pro-btn pro-btn--sm"
          @click="props.onAddCurrentToWatchlist()"
        >
          + 加入当前 {{ primarySpec.instrument.symbol }}
        </button>
      </div>

      <div class="cloud-watchlist-chips">
        <div v-for="item in displayWatchlist" :key="item.symbol" class="watch-chip">
          <button
            type="button"
            class="watch-chip__open"
            @click="
              props.onOpenCalendarOrWatchItem({
                symbol: item.symbol,
                source: item.source,
                exchange: item.exchange,
              })
            "
          >
            <strong>{{ item.symbol }}</strong>
            <span>{{ item.name }}</span>
          </button>
          <button
            v-if="props.watchlist.length > 1"
            type="button"
            class="watch-chip__remove"
            :aria-label="`移除 ${item.symbol}`"
            @click="props.onRemoveFromWatchlist(item.symbol)"
          >
            ×
          </button>
        </div>
      </div>
    </section>

    <!-- Right: Earnings, Dividend & Macro Economic Calendar -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <strong class="pro-subcard__title">财报分红与宏观重磅日历</strong>
        <div class="pro-pill-switch" role="tablist" aria-label="日历分类过滤">
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': calFilter === 'all' }"
            @click="calFilter = 'all'"
          >
            全部
          </button>
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': calFilter === 'earnings' }"
            @click="calFilter = 'earnings'"
          >
            财报
          </button>
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': calFilter === 'dividend' }"
            @click="calFilter = 'dividend'"
          >
            分红
          </button>
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': calFilter === 'macro' }"
            @click="calFilter = 'macro'"
          >
            宏观
          </button>
        </div>
      </header>

      <div class="calendar-list">
        <div v-for="ev in filteredCalendar" :key="ev.id" class="calendar-row">
          <div class="calendar-row__meta">
            <div class="calendar-row__top">
              <span
                class="pro-badge"
                :class="
                  ev.kind === 'macro'
                    ? 'pro-badge--down'
                    : ev.kind === 'earnings'
                      ? 'pro-badge--accent'
                      : 'pro-badge--up'
                "
              >
                {{ kindBadgeLabel(ev.kind) }}
              </span>
              <strong>{{ ev.date }} · {{ ev.timeLabel }}</strong>
              <span class="calendar-symbol-tag">{{ ev.symbol }} {{ ev.name }}</span>
            </div>
            <div class="calendar-row__title">{{ ev.title }}</div>
            <div class="calendar-row__stats pro-muted-note">
              <span>结果/状态：<strong>{{ ev.actual }}</strong></span>
              <span>预期：{{ ev.estimate }}</span>
              <span>前值：{{ ev.previous }}</span>
            </div>
          </div>
          <button
            type="button"
            class="pro-btn pro-btn--sm"
            @click="
              props.onOpenCalendarOrWatchItem({
                symbol: ev.symbol,
                source: ev.source,
                exchange: ev.exchange,
                gotoDate: ev.date,
                eventLabel: `${ev.date} ${ev.title.slice(0, 10)}`,
              })
            "
          >
            切图并标事件线
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
