<script setup lang="ts">
import type { ChartController, DrawingObject, SymbolSpec } from "@363045841yyt/klinechart-core";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { extractTrendlineCandidates, formatBarDate, type TrendlineCandidate } from "./chart-bridge";
import {
  type AlertChannelType,
  type AlertConditionType,
  type AlertDeliveryItem,
  type CloudAlertItem,
  createCloudAlert,
  fetchCloudAlerts,
  removeCloudAlert,
  testCloudAlertWebhook,
} from "./hub-client";

const props = defineProps<{
  controller: ChartController | null;
  syncKey: string;
}>();

const primarySpec = shallowRef<SymbolSpec | null>(null);
const drawings = shallowRef<ReadonlyArray<DrawingObject>>([]);
const latestClose = ref(0);

const symbolInput = ref("BTCUSDT");
const condition = ref<AlertConditionType>("price_above");
const thresholdInput = ref("55000");
const noteInput = ref("");
const channel = ref<AlertChannelType>("browser_only");
const webhookUrlInput = ref("");
const webhookSecretInput = ref("");
const pickedTrendline = shallowRef<TrendlineCandidate | null>(null);

const alerts = shallowRef<CloudAlertItem[]>([]);
const deliveries = shallowRef<AlertDeliveryItem[]>([]);
const cloudConnected = ref(false);
const submitting = ref(false);
const testingWebhook = ref(false);
const statusMessage = ref("");
const statusError = ref("");

let unsub: Array<() => void> = [];

const CONDITION_OPTIONS: ReadonlyArray<{ id: AlertConditionType; label: string }> = [
  { id: "price_above", label: "涨破目标价" },
  { id: "price_below", label: "跌破目标价" },
  { id: "pct_up", label: "当日涨幅 ≥%" },
  { id: "pct_down", label: "当日跌幅 ≥%" },
  { id: "trendline_break_up", label: "突破画线" },
];

const CHANNEL_OPTIONS: ReadonlyArray<{ id: AlertChannelType; label: string }> = [
  { id: "browser_only", label: "云端日志+网页提醒" },
  { id: "feishu", label: "飞书群机器人" },
  { id: "wecom", label: "企微群机器人" },
  { id: "webhook", label: "通用签名 Webhook" },
];

const trendlineCandidates = computed(() => extractTrendlineCandidates(drawings.value));

async function reloadAlerts() {
  const res = await fetchCloudAlerts(props.syncKey);
  alerts.value = res.alerts;
  deliveries.value = res.deliveries;
  cloudConnected.value = res.cloudConnected;
}

watch(
  () => props.controller,
  (ctrl) => {
    unsub.forEach((fn) => {
      fn();
    });
    unsub = [];
    if (!ctrl) return;
    const sync = () => {
      const spec = ctrl.symbols.peek()[0] ?? null;
      primarySpec.value = spec;
      drawings.value = ctrl.drawings.peek();
      const bars = ctrl.data.peek();
      if (bars.length > 0) {
        const c = bars[bars.length - 1]?.close ?? 0;
        latestClose.value = c;
      }
      if (spec?.instrument.symbol) {
        symbolInput.value = spec.instrument.symbol;
        if (latestClose.value > 0 && (thresholdInput.value === "55000" || !thresholdInput.value)) {
          thresholdInput.value = (latestClose.value * 1.02).toFixed(
            latestClose.value >= 100 ? 2 : 4,
          );
        }
      }
    };
    sync();
    unsub = [
      ctrl.symbols.subscribe(sync),
      ctrl.drawings.subscribe(sync),
      ctrl.data.subscribe(sync),
    ];
  },
  { immediate: true },
);

watch(
  () => props.syncKey,
  () => {
    void reloadAlerts();
  },
);

onMounted(() => {
  void reloadAlerts();
});

onBeforeUnmount(() => {
  unsub.forEach((fn) => {
    fn();
  });
});

function importChartDrawing(cand: TrendlineCandidate) {
  pickedTrendline.value = cand;
  condition.value = cand.conditionDefault;
  thresholdInput.value = String(cand.threshold);
  noteInput.value = `${symbolInput.value} 突破${cand.kindLabel}`;
  statusMessage.value = `已从主图导入${cand.kindLabel}（${cand.priceOrSlopeLabel}）`;
  statusError.value = "";
}

async function handleTestWebhook() {
  statusError.value = "";
  statusMessage.value = "";
  if (channel.value !== "browser_only" && !webhookUrlInput.value.trim()) {
    statusError.value = "请先粘贴 https:// 开头的机器人或 Webhook 地址";
    return;
  }
  testingWebhook.value = true;
  try {
    const res = await testCloudAlertWebhook({
      symbol: symbolInput.value || "BTCUSDT",
      channel: channel.value,
      webhookUrl: webhookUrlInput.value,
      webhookSecret: webhookSecretInput.value || undefined,
    });
    if (res.ok) statusMessage.value = `测试成功：${res.detail}`;
    else statusError.value = res.detail;
  } finally {
    testingWebhook.value = false;
  }
}

async function handleCreateAlert() {
  statusError.value = "";
  statusMessage.value = "";
  const sym = symbolInput.value.trim().toUpperCase();
  const num = Number(thresholdInput.value);
  if (!sym) {
    statusError.value = "请输入要盯盘的品种代码（如 600519、BTCUSDT、NVDA）";
    return;
  }
  if (!Number.isFinite(num) || num <= 0) {
    statusError.value = "请输入大于 0 的目标价格或涨跌幅百分比";
    return;
  }
  const activeInst = primarySpec.value?.instrument;
  const matchedActive = activeInst && activeInst.symbol.toUpperCase() === sym;
  const inferredSource = matchedActive
    ? activeInst.source
    : /^\d{6}$/.test(sym)
      ? "gotdx"
      : sym.endsWith("USDT")
        ? "binance"
        : "tradingview";
  const inferredExchange = matchedActive
    ? activeInst.exchange
    : inferredSource === "gotdx"
      ? /^[569]/.test(sym)
        ? "SH"
        : "SZ"
      : inferredSource === "binance"
        ? "BINANCE"
        : "NASDAQ";

  submitting.value = true;
  try {
    const tl = condition.value.startsWith("trendline_") ? pickedTrendline.value : null;
    const res = await createCloudAlert(props.syncKey, {
      symbol: sym,
      source: inferredSource,
      exchange: inferredExchange,
      condition: condition.value,
      threshold: num,
      name: noteInput.value.trim() || `${sym} 云盯盘提醒`,
      channel: channel.value,
      webhookUrl: webhookUrlInput.value.trim() || undefined,
      webhookSecret: webhookSecretInput.value.trim() || undefined,
      anchor1Ts: tl?.anchor1Ts,
      anchor1Price: tl?.anchor1Price,
      anchor2Ts: tl?.anchor2Ts,
      anchor2Price: tl?.anchor2Price,
    });
    if (!res.ok) {
      statusError.value = res.error ?? "创建失败";
      return;
    }
    statusMessage.value = res.cloudConnected
      ? "已部署到 24h 云端守护服务！即使关掉浏览器也会每 15 秒盯盘。"
      : "已保存到当前浏览器提醒列表。";
    noteInput.value = "";
    await reloadAlerts();
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(id: string) {
  await removeCloudAlert(props.syncKey, id);
  await reloadAlerts();
}

function conditionLabel(item: CloudAlertItem): string {
  if (item.condition === "price_above") return `涨破 ${item.threshold}`;
  if (item.condition === "price_below") return `跌破 ${item.threshold}`;
  if (item.condition === "pct_up") return `涨幅 ≥ +${item.threshold}%`;
  if (item.condition === "pct_down") return `跌幅 ≥ -${item.threshold}%`;
  return `画线突破 ${item.threshold}`;
}
</script>

<template>
  <div class="pro-panel-grid alerts-two-col">
    <!-- Left: Create 24/7 Cloud Alert -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <div class="pro-subcard__title-group">
          <strong class="pro-subcard__title">新建关网页也能响的 24h 云盯盘</strong>
          <span
            class="pro-badge"
            :class="cloudConnected ? 'pro-badge--up' : ''"
          >
            {{ cloudConnected ? "云端 7×24 守护在线" : "本地预览模式" }}
          </span>
        </div>
      </header>

      <form class="alerts-form" @submit.prevent="handleCreateAlert">
        <div class="pro-pill-switch" role="radiogroup" aria-label="触发条件">
          <button
            v-for="opt in CONDITION_OPTIONS"
            :key="opt.id"
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': condition === opt.id }"
            @click="condition = opt.id"
          >
            {{ opt.label }}
          </button>
        </div>

        <!-- Import from live chart drawings -->
        <div v-if="trendlineCandidates.length > 0" class="import-drawings-bar">
          <span class="pro-muted-note">一键导入图表画线：</span>
          <button
            v-for="cand in trendlineCandidates.slice(0, 3)"
            :key="cand.id"
            type="button"
            class="pro-btn pro-btn--sm"
            @click="importChartDrawing(cand)"
          >
            {{ cand.kindLabel }} ({{ cand.priceOrSlopeLabel }})
          </button>
        </div>

        <div class="alerts-input-row">
          <label class="pro-field">
            <span>监控品种</span>
            <input
              v-model="symbolInput"
              type="text"
              placeholder="600519 / BTCUSDT / NVDA"
              class="pro-input"
            />
          </label>
          <label class="pro-field">
            <span>
              {{ condition.startsWith("pct_") ? "涨跌幅阈值 (%)" : "触发目标价" }}
            </span>
            <input
              v-model="thresholdInput"
              type="text"
              inputmode="decimal"
              class="pro-input"
            />
          </label>
          <label class="pro-field">
            <span>提醒备注（可选）</span>
            <input
              v-model="noteInput"
              type="text"
              placeholder="如：放量突破前高加仓"
              class="pro-input"
            />
          </label>
        </div>

        <div class="pro-pill-switch" role="radiogroup" aria-label="推送渠道">
          <button
            v-for="ch in CHANNEL_OPTIONS"
            :key="ch.id"
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': channel === ch.id }"
            @click="channel = ch.id"
          >
            {{ ch.label }}
          </button>
        </div>

        <div v-if="channel !== 'browser_only'" class="alerts-webhook-row">
          <label class="pro-field alerts-webhook-url">
            <span>Webhook 地址（仅限 https:// 公网地址）</span>
            <input
              v-model="webhookUrlInput"
              type="url"
              placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
              class="pro-input"
            />
          </label>
          <label class="pro-field">
            <span>签名密钥（选填）</span>
            <input
              v-model="webhookSecretInput"
              type="password"
              autocomplete="off"
              placeholder="加签密钥"
              class="pro-input"
            />
          </label>
        </div>

        <div class="pro-action-row">
          <button type="submit" class="pro-btn pro-btn--primary" :disabled="submitting">
            {{ submitting ? "创建中…" : "开启 24h 云端盯盘" }}
          </button>
          <button
            v-if="channel !== 'browser_only'"
            type="button"
            class="pro-btn"
            :disabled="testingWebhook"
            @click="handleTestWebhook"
          >
            {{ testingWebhook ? "发送中…" : "发送测试提醒" }}
          </button>
        </div>

        <p v-if="statusError" role="alert" class="pro-error-note">{{ statusError }}</p>
        <p v-else-if="statusMessage" role="status" class="pro-feedback-note">{{ statusMessage }}</p>
      </form>
    </section>

    <!-- Right: Active Rules & Trigger Receipt Log -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <strong class="pro-subcard__title">运行中的盯盘规则 ({{ alerts.length }})</strong>
        <button type="button" class="pro-btn pro-btn--sm" @click="reloadAlerts">刷新状态</button>
      </header>

      <div v-if="alerts.length === 0" class="tape-empty">
        暂无云盯盘规则。左侧设置目标价或导入画线，关掉网页后服务端也会持续盯盘推送。
      </div>
      <div v-else class="alert-list">
        <div v-for="item in alerts" :key="item.id" class="alert-row">
          <div class="alert-row__main">
            <div class="alert-row__top">
              <strong>{{ item.symbol }}</strong>
              <span class="pro-badge" :class="item.enabled ? 'pro-badge--up' : ''">
                {{ item.enabled ? "监控中" : "已触发完成" }}
              </span>
              <span class="alert-cond">{{ conditionLabel(item) }}</span>
            </div>
            <div class="pro-muted-note">
              {{ item.name }}
              <span v-if="item.maskedWebhook"> · {{ item.maskedWebhook }}</span>
              <span v-if="item.lastPrice"> · 最近巡检价 {{ item.lastPrice }}</span>
            </div>
          </div>
          <button type="button" class="pro-btn pro-btn--sm" @click="handleDelete(item.id)">
            删除
          </button>
        </div>
      </div>

      <template v-if="deliveries.length > 0">
        <div class="pro-divider" />
        <div class="pro-muted-note">最近触发与推送回执：</div>
        <div class="delivery-list">
          <div v-for="d in deliveries.slice(0, 4)" :key="d.id" class="delivery-row">
            <span class="pro-badge pro-badge--accent">{{ d.symbol }}</span>
            <span class="delivery-summary">{{ d.summary }}</span>
            <span class="pro-muted-note">{{ formatBarDate(d.createdAt).slice(5) }}</span>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>
