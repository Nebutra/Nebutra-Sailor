<!-- 嵌入 KCQ 原生警报侧边面板的第二页签：单栏通栏排版，零嵌套卡片，复用 KCQ 基础控件。 -->
<script setup lang="ts">
import {
  BaseButton,
  BaseEmptyState,
  BaseInput,
  resolveKnownBrandLogoUrl,
  SymbolAvatar,
} from "@363045841yyt/klinechart";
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

const symbolInput = ref("600519");
const condition = ref<AlertConditionType>("price_above");
const thresholdInput = ref("1550");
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
  { id: "price_above", label: "涨破" },
  { id: "price_below", label: "跌破" },
  { id: "pct_up", label: "涨幅≥%" },
  { id: "pct_down", label: "跌幅≥%" },
  { id: "trendline_break_up", label: "画线突破" },
];

const CHANNEL_OPTIONS: ReadonlyArray<{ id: AlertChannelType; label: string }> = [
  { id: "browser_only", label: "网页与日志" },
  { id: "feishu", label: "飞书机器人" },
  { id: "wecom", label: "企微机器人" },
  { id: "webhook", label: "Webhook" },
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
        latestClose.value = bars[bars.length - 1]?.close ?? 0;
      }
      if (spec?.instrument.symbol) {
        const nextSym = spec.instrument.symbol;
        const changedSym = symbolInput.value !== nextSym;
        symbolInput.value = nextSym;
        if (latestClose.value > 0 && (changedSym || !thresholdInput.value)) {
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
  statusMessage.value = `已读取主图${cand.kindLabel}（${cand.priceOrSlopeLabel}）`;
  statusError.value = "";
}

async function handleTestWebhook() {
  statusError.value = "";
  statusMessage.value = "";
  if (channel.value !== "browser_only" && !webhookUrlInput.value.trim()) {
    statusError.value = "请填写 https:// 开头的机器人地址";
    return;
  }
  testingWebhook.value = true;
  try {
    const res = await testCloudAlertWebhook({
      symbol: symbolInput.value || "600519",
      channel: channel.value,
      webhookUrl: webhookUrlInput.value,
      webhookSecret: webhookSecretInput.value || undefined,
    });
    if (res.ok) statusMessage.value = `测试已发出：${res.detail}`;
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
    statusError.value = "请输入监控品种代码";
    return;
  }
  if (!Number.isFinite(num) || num <= 0) {
    statusError.value = "请输入大于 0 的目标价或涨跌幅";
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
      name: noteInput.value.trim() || `${sym} 云端盯盘`,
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
      ? "已部署至云端守护，关闭网页仍每 15 秒巡检"
      : "已保存至本地提醒列表";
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
  <div class="cloud-alerts">
    <form class="cloud-alerts__composer" @submit.prevent="handleCreateAlert">
      <div class="cloud-alerts__status-line">
        <span class="cloud-alerts__caption">关网页后服务端持续巡检推送</span>
        <span class="cloud-alerts__pill" :class="{ 'is-online': cloudConnected }">
          {{ cloudConnected ? "7×24 在线" : "本地预览" }}
        </span>
      </div>

      <div class="cloud-alerts__chips" role="radiogroup" aria-label="触发条件">
        <BaseButton
          v-for="opt in CONDITION_OPTIONS"
          :key="opt.id"
          variant="chip"
          :aria-pressed="condition === opt.id"
          @click="condition = opt.id"
        >
          {{ opt.label }}
        </BaseButton>
      </div>

      <div v-if="trendlineCandidates.length > 0" class="cloud-alerts__import">
        <span class="cloud-alerts__caption">导入画线：</span>
        <BaseButton
          v-for="cand in trendlineCandidates.slice(0, 2)"
          :key="cand.id"
          size="sm"
          variant="chip"
          @click="importChartDrawing(cand)"
        >
          {{ cand.kindLabel }} {{ cand.priceOrSlopeLabel }}
        </BaseButton>
      </div>

      <div class="cloud-alerts__two-col">
        <label class="cloud-alerts__field">
          <span>品种代码</span>
          <BaseInput v-model="symbolInput" placeholder="600519 / BTCUSDT" />
        </label>
        <label class="cloud-alerts__field">
          <span>{{ condition.startsWith("pct_") ? "涨跌幅度 (%)" : "触发价位" }}</span>
          <BaseInput v-model="thresholdInput" inputmode="decimal" />
        </label>
      </div>

      <label class="cloud-alerts__field">
        <span>提醒备注（选填）</span>
        <BaseInput v-model="noteInput" placeholder="如：放量突破前高关注" />
      </label>

      <div class="cloud-alerts__chips" role="radiogroup" aria-label="推送渠道">
        <BaseButton
          v-for="ch in CHANNEL_OPTIONS"
          :key="ch.id"
          variant="chip"
          :aria-pressed="channel === ch.id"
          @click="channel = ch.id"
        >
          {{ ch.label }}
        </BaseButton>
      </div>

      <template v-if="channel !== 'browser_only'">
        <label class="cloud-alerts__field">
          <span>Webhook 地址（https://）</span>
          <BaseInput
            v-model="webhookUrlInput"
            type="url"
            placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
          />
        </label>
        <label class="cloud-alerts__field">
          <span>加签密钥（选填）</span>
          <BaseInput v-model="webhookSecretInput" type="password" autocomplete="off" />
        </label>
      </template>

      <div class="cloud-alerts__actions">
        <BaseButton size="sm" variant="primary" type="submit" :disabled="submitting">
          {{ submitting ? "提交中…" : "新建云端盯盘" }}
        </BaseButton>
        <BaseButton
          v-if="channel !== 'browser_only'"
          size="sm"
          :disabled="testingWebhook"
          @click="handleTestWebhook"
        >
          {{ testingWebhook ? "发送中…" : "测试推送" }}
        </BaseButton>
      </div>

      <p v-if="statusError" role="alert" class="cloud-alerts__error">{{ statusError }}</p>
      <p v-else-if="statusMessage" role="status" class="cloud-alerts__ok">{{ statusMessage }}</p>
    </form>

    <div class="cloud-alerts__section-head">
      <span>运行中规则 ({{ alerts.length }})</span>
      <BaseButton size="inline" @click="reloadAlerts">刷新</BaseButton>
    </div>

    <BaseEmptyState v-if="alerts.length === 0" size="compact">
      暂无云端盯盘规则
    </BaseEmptyState>

    <ul v-else class="cloud-alerts__list">
      <li v-for="item in alerts" :key="item.id" class="cloud-alerts__row">
        <SymbolAvatar
          :symbol="{
            symbol: item.symbol,
            exchange: item.exchange,
            source: item.source,
            logoUrl: resolveKnownBrandLogoUrl(item.symbol),
          }"
          size="xs"
        />
        <div class="cloud-alerts__row-main">
          <div class="cloud-alerts__row-top">
            <strong class="cloud-alerts__sym">{{ item.symbol }}</strong>
            <span class="cloud-alerts__cond">{{ conditionLabel(item) }}</span>
          </div>
          <div class="cloud-alerts__row-sub">
            <span>{{ item.name }}</span>
            <span v-if="item.lastPrice"> · {{ item.lastPrice }}</span>
          </div>
        </div>
        <BaseButton size="sm" @click="handleDelete(item.id)">删除</BaseButton>
      </li>
    </ul>

    <template v-if="deliveries.length > 0">
      <div class="cloud-alerts__section-head">
        <span>最近推送回执</span>
      </div>
      <ul class="cloud-alerts__list">
        <li v-for="d in deliveries.slice(0, 5)" :key="d.id" class="cloud-alerts__receipt">
          <span class="cloud-alerts__sym">{{ d.symbol }}</span>
          <span class="cloud-alerts__receipt-text">{{ d.summary }}</span>
          <span class="cloud-alerts__time">{{ formatBarDate(d.createdAt).slice(5) }}</span>
        </li>
      </ul>
    </template>
  </div>
</template>
