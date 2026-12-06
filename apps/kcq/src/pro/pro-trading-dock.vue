<script setup lang="ts">
import type { ChartController, DrawingObject, SymbolSpec } from "@363045841yyt/klinechart-core";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import type { SuperchartOpenOptions } from "../quick-start";
import BacktestPanel from "./backtest-panel.vue";
import CloudAlertsPanel from "./cloud-alerts-panel.vue";
import {
  type CloudWatchlistEntry,
  type CloudWorkspaceSnapshot,
  DEFAULT_CLOUD_WATCHLIST,
  pullCloudWorkspace,
  pushCloudWorkspace,
  resolveOrCreateSyncKey,
} from "./hub-client";
import McpConnectPanel from "./mcp-connect-panel.vue";
import OrderflowPanel from "./orderflow-panel.vue";
import ProToolsPanel from "./pro-tools-panel.vue";
import SyncCalendarPanel from "./sync-calendar-panel.vue";

export type ProTabId = "orderflow" | "backtest" | "alerts" | "tools" | "sync" | "mcp";

const props = defineProps<{
  controller: ChartController | null;
  userId?: string | null;
  signedIn: boolean;
  onOpenSuperchart: (opts: SuperchartOpenOptions) => Promise<boolean>;
}>();

const activeTab = ref<ProTabId | null>(null);
const expandedTall = ref(false);

const syncKey = ref(resolveOrCreateSyncKey(props.userId));
const cloudConnected = ref(false);
const lastSyncedAt = ref<number | null>(null);
const watchlist = shallowRef<CloudWatchlistEntry[]>([...DEFAULT_CLOUD_WATCHLIST]);
const drawingsBySymbol = shallowRef<Record<string, ReadonlyArray<DrawingObject>>>({});
const activeSymbolLabel = ref("");

let unsubController: Array<() => void> = [];
let autoPushTimer: ReturnType<typeof setTimeout> | null = null;
let applyingRemoteDrawings = false;

const DOCK_TABS: ReadonlyArray<{ id: ProTabId; label: string }> = [
  { id: "orderflow", label: "盘口与大单" },
  { id: "backtest", label: "策略回测" },
  { id: "alerts", label: "24h 云盯盘" },
  { id: "tools", label: "看盘百宝箱" },
  { id: "sync", label: "云同步与日历" },
  { id: "mcp", label: "接入外部 AI" },
];

const activeTabTitle = computed(() => DOCK_TABS.find((t) => t.id === activeTab.value)?.label ?? "");

function toggleTab(id: ProTabId) {
  activeTab.value = activeTab.value === id ? null : id;
}

function buildCurrentSnapshot(): CloudWorkspaceSnapshot {
  const ctrl = props.controller;
  const nextDrawingsMap = { ...drawingsBySymbol.value };
  const tabsSummary: Array<{
    id: string;
    symbol: string;
    source: string;
    exchange: string;
    period: string;
  }> = [];
  if (ctrl) {
    const spec: SymbolSpec | undefined = ctrl.symbols.peek()[0];
    if (spec?.instrument.symbol) {
      const userDrawings = ctrl.drawings.peek().filter((d) => !d.ownerId);
      nextDrawingsMap[spec.instrument.symbol] = userDrawings;
      tabsSummary.push({
        id: "active",
        symbol: spec.instrument.symbol,
        source: spec.instrument.source,
        exchange: spec.instrument.exchange,
        period: spec.period ?? "D",
      });
    }
  }
  drawingsBySymbol.value = nextDrawingsMap;
  return {
    updatedAt: Date.now(),
    watchlist: watchlist.value,
    drawingsBySymbol: nextDrawingsMap,
    tabs: tabsSummary,
  };
}

async function pushCloudNow() {
  const snap = buildCurrentSnapshot();
  const res = await pushCloudWorkspace(syncKey.value, snap);
  cloudConnected.value = res.cloudConnected;
  lastSyncedAt.value = res.updatedAt;
}

function scheduleDebouncedPush() {
  if (applyingRemoteDrawings) return;
  if (autoPushTimer) clearTimeout(autoPushTimer);
  autoPushTimer = setTimeout(() => {
    void pushCloudNow();
  }, 1800);
}

function applySavedDrawingsForActiveSymbol(ctrl: ChartController) {
  const sym = ctrl.symbols.peek()[0]?.instrument.symbol;
  if (!sym) return;
  const saved = drawingsBySymbol.value[sym];
  if (saved && saved.length > 0 && ctrl.drawings.peek().length === 0) {
    applyingRemoteDrawings = true;
    try {
      ctrl.replaceDrawings(saved);
    } catch {
      // Ignore schema mismatch
    } finally {
      applyingRemoteDrawings = false;
    }
  }
}

async function pullCloudByKey(targetKey: string): Promise<boolean> {
  syncKey.value = targetKey;
  const res = await pullCloudWorkspace(targetKey);
  cloudConnected.value = res.cloudConnected;
  if (!res.snapshot) return false;
  if (res.snapshot.watchlist && res.snapshot.watchlist.length > 0) {
    watchlist.value = [...res.snapshot.watchlist];
  }
  if (res.snapshot.drawingsBySymbol) {
    drawingsBySymbol.value = { ...res.snapshot.drawingsBySymbol };
  }
  lastSyncedAt.value = res.updatedAt;
  if (props.controller) {
    applySavedDrawingsForActiveSymbol(props.controller);
  }
  return true;
}

function addCurrentToWatchlist() {
  const spec = props.controller?.symbols.peek()[0];
  if (!spec?.instrument.symbol) return;
  const sym = spec.instrument.symbol;
  if (watchlist.value.some((w) => w.symbol === sym)) return;
  const src: CloudWatchlistEntry["source"] =
    spec.instrument.source === "gotdx" || spec.instrument.source === "binance"
      ? spec.instrument.source
      : "tradingview";
  watchlist.value = [
    {
      symbol: sym,
      name: spec.instrument.name || sym,
      source: src,
      exchange: spec.instrument.exchange || "NASDAQ",
    },
    ...watchlist.value,
  ].slice(0, 24);
  scheduleDebouncedPush();
}

function removeFromWatchlist(symbol: string) {
  watchlist.value = watchlist.value.filter((w) => w.symbol !== symbol);
  scheduleDebouncedPush();
}

function handleQuickOpen(symbol: string, source: string, exchange: string) {
  void props.onOpenSuperchart({
    symbol,
    source,
    exchange,
    period: "D",
    forceReplace: true,
  });
}

function handleOpenCalendarOrWatch(opts: {
  symbol: string;
  source: string;
  exchange: string;
  gotoDate?: string;
  eventLabel?: string;
}) {
  void props.onOpenSuperchart({
    symbol: opts.symbol,
    source: opts.source,
    exchange: opts.exchange,
    period: "D",
    gotoDate: opts.gotoDate,
    eventLabel: opts.eventLabel,
    forceReplace: true,
  });
}

watch(
  () => props.userId,
  (uid) => {
    const resolved = resolveOrCreateSyncKey(uid);
    if (resolved !== syncKey.value) {
      void pullCloudByKey(resolved);
    }
  },
);

watch(
  () => props.controller,
  (ctrl) => {
    unsubController.forEach((fn) => {
      fn();
    });
    unsubController = [];
    if (!ctrl) {
      activeSymbolLabel.value = "";
      return;
    }
    const onSymbols = () => {
      const spec = ctrl.symbols.peek()[0];
      activeSymbolLabel.value = spec?.instrument.symbol || "";
      applySavedDrawingsForActiveSymbol(ctrl);
    };
    const onDrawings = () => {
      if (!applyingRemoteDrawings && ctrl.symbols.peek()[0]?.instrument.symbol) {
        scheduleDebouncedPush();
      }
    };
    onSymbols();
    unsubController = [ctrl.symbols.subscribe(onSymbols), ctrl.drawings.subscribe(onDrawings)];
  },
  { immediate: true },
);

function onWindowKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && activeTab.value !== null) {
    activeTab.value = null;
  }
}

onMounted(() => {
  window.addEventListener("keydown", onWindowKeydown);
  // Silent background pull on startup (never throws offline)
  void pullCloudByKey(syncKey.value);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onWindowKeydown);
  unsubController.forEach((fn) => {
    fn();
  });
  if (autoPushTimer) clearTimeout(autoPushTimer);
});
</script>

<template>
  <section class="pro-dock-shell" aria-label="专业操盘百宝箱工作坞">
    <!-- Expandable Split Workspace Drawer -->
    <div
      v-if="activeTab !== null"
      class="pro-dock-drawer"
      :class="{ 'pro-dock-drawer--tall': expandedTall }"
      role="region"
      :aria-label="activeTabTitle"
    >
      <header class="pro-dock-drawer__header">
        <div class="pro-dock-drawer__title">
          <strong>{{ activeTabTitle }}</strong>
          <span v-if="activeSymbolLabel" class="pro-badge pro-badge--accent">
            {{ activeSymbolLabel }}
          </span>
        </div>
        <div class="pro-dock-drawer__controls">
          <button
            type="button"
            class="pro-icon-action"
            @click="expandedTall = !expandedTall"
          >
            {{ expandedTall ? "标准高度" : "加高面板" }}
          </button>
          <button
            type="button"
            class="pro-icon-action"
            aria-label="收起底部操盘面板"
            @click="activeTab = null"
          >
            收起
          </button>
        </div>
      </header>

      <div class="pro-dock-drawer__body">
        <OrderflowPanel
          v-if="activeTab === 'orderflow'"
          :controller="props.controller"
          :on-quick-open-symbol="handleQuickOpen"
        />
        <BacktestPanel
          v-else-if="activeTab === 'backtest'"
          :controller="props.controller"
          :on-quick-open-symbol="handleQuickOpen"
        />
        <CloudAlertsPanel
          v-else-if="activeTab === 'alerts'"
          :controller="props.controller"
          :sync-key="syncKey"
        />
        <ProToolsPanel
          v-else-if="activeTab === 'tools'"
          :controller="props.controller"
        />
        <SyncCalendarPanel
          v-else-if="activeTab === 'sync'"
          :controller="props.controller"
          :sync-key="syncKey"
          :signed-in="props.signedIn"
          :cloud-connected="cloudConnected"
          :last-synced-at="lastSyncedAt"
          :watchlist="watchlist"
          :on-push-cloud-now="pushCloudNow"
          :on-pull-cloud-by-key="pullCloudByKey"
          :on-add-current-to-watchlist="addCurrentToWatchlist"
          :on-remove-from-watchlist="removeFromWatchlist"
          :on-open-calendar-or-watch-item="handleOpenCalendarOrWatch"
        />
        <McpConnectPanel
          v-else-if="activeTab === 'mcp'"
          :controller="props.controller"
          :sync-key="syncKey"
        />
      </div>
    </div>

    <!-- Bottom 30px TradingView-style Dock Bar -->
    <div class="pro-dock-bar">
      <div class="pro-dock-bar__tabs" role="toolbar" aria-label="实战操盘工具栏">
        <button
          v-for="tab in DOCK_TABS"
          :key="tab.id"
          type="button"
          class="pro-dock-tab"
          :class="{ 'is-active': activeTab === tab.id }"
          :aria-pressed="activeTab === tab.id"
          @click="toggleTab(tab.id)"
        >
          <span>{{ tab.label }}</span>
        </button>
      </div>

      <div class="pro-dock-bar__status">
        <button
          type="button"
          class="pro-sync-indicator"
          @click="toggleTab('sync')"
        >
          <span
            class="sync-dot"
            :class="cloudConnected ? 'sync-dot--online' : 'sync-dot--local'"
          />
          <span>{{ cloudConnected ? "云端已同步" : "本机自动保存" }}</span>
        </button>
      </div>
    </div>
  </section>
</template>
