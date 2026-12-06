<script setup lang="ts">
import type { ChartController, KLineData, SymbolSpec } from "@363045841yyt/klinechart-core";
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import { drawHorizontalPriceLine } from "./chart-bridge";
import {
  computeBarOrderflow,
  type DepthRow,
  formatCompactNumber,
  formatTimeClock,
  type LiveTapeTrade,
  parseBinanceDepthSnapshot,
} from "./orderflow-feed";

const props = defineProps<{
  controller: ChartController | null;
  onQuickOpenSymbol: (symbol: string, source: string, exchange: string) => void;
}>();

const bars = shallowRef<ReadonlyArray<KLineData>>([]);
const primarySpec = shallowRef<SymbolSpec | null>(null);
const asks = shallowRef<DepthRow[]>([]);
const bids = shallowRef<DepthRow[]>([]);
const bidRatioPct = ref(50);
const spread = ref(0);
const depthStatus = ref<"idle" | "live" | "degraded">("idle");
const tapeTrades = shallowRef<LiveTapeTrade[]>([]);
const whaleOnly = ref(false);
const actionHint = ref("");

let unsubController: Array<() => void> = [];
let depthTimer: ReturnType<typeof setInterval> | null = null;
let tradeSource: EventSource | null = null;

const activeSymbol = computed(() => primarySpec.value?.instrument.symbol?.trim() || "");
const activeSource = computed(() => primarySpec.value?.instrument.source || "");
const isCryptoLiveBook = computed(
  () => activeSource.value === "binance" && Boolean(activeSymbol.value),
);
const lastClose = computed(() =>
  bars.value.length > 0 ? (bars.value[bars.value.length - 1]?.close ?? 0) : 0,
);

const barFlow = computed(() => computeBarOrderflow(bars.value));

const displayedTrades = computed(() =>
  whaleOnly.value ? tapeTrades.value.filter((t) => t.isWhale) : tapeTrades.value,
);

const cvdPath = computed(() => {
  const pts = barFlow.value.cvdPoints;
  if (pts.length < 2) return { line: "", area: "", positive: true };
  const w = 280;
  const h = 64;
  let min = Infinity;
  let max = -Infinity;
  for (const v of pts) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = Math.max(1e-6, max - min);
  const coords = pts.map((v, idx) => {
    const x = (idx / (pts.length - 1)) * w;
    const y = h - 6 - ((v - min) / span) * (h - 12);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M ${coords.join(" L ")}`;
  const area = `${line} L ${w},${h} L 0,${h} Z`;
  const positive = (pts[pts.length - 1] ?? 0) >= (pts[0] ?? 0);
  return { line, area, positive };
});

function stopLiveStreams() {
  if (depthTimer) {
    clearInterval(depthTimer);
    depthTimer = null;
  }
  if (tradeSource) {
    tradeSource.close();
    tradeSource = null;
  }
}

async function fetchDepthOnce(symbol: string) {
  try {
    const resp = await fetch(
      `/market/binance/api/v1/market-data/sources/binance/depth?symbol=${encodeURIComponent(symbol)}&limit=10`,
      { credentials: "omit" },
    );
    if (!resp.ok) {
      depthStatus.value = "degraded";
      return;
    }
    const json: unknown = await resp.json();
    const parsed = parseBinanceDepthSnapshot(json, 6);
    if (parsed) {
      asks.value = parsed.asks;
      bids.value = parsed.bids;
      bidRatioPct.value = parsed.bidRatioPct;
      spread.value = parsed.spread;
      depthStatus.value = "live";
    }
  } catch {
    depthStatus.value = "degraded";
  }
}

function connectCryptoStreams(symbol: string) {
  stopLiveStreams();
  asks.value = [];
  bids.value = [];
  tapeTrades.value = [];
  depthStatus.value = "idle";
  void fetchDepthOnce(symbol);
  depthTimer = setInterval(() => {
    void fetchDepthOnce(symbol);
  }, 2800);

  if (typeof EventSource === "undefined") return;
  try {
    const es = new EventSource(
      `/market/binance/api/v1/market-data/sources/binance/trades/stream?symbol=${encodeURIComponent(symbol)}&kind=aggregated`,
    );
    tradeSource = es;
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as {
          type?: string;
          trades?: Array<{
            tradeId?: string;
            timestamp?: number;
            price?: string | number;
            size?: string | number;
            side?: "buy" | "sell";
          }>;
        };
        if (msg.type !== "trades" || !Array.isArray(msg.trades)) return;
        const incoming: LiveTapeTrade[] = [];
        for (const t of msg.trades.slice(-12)) {
          const price = Number(t.price);
          const size = Number(t.size);
          if (!Number.isFinite(price) || !Number.isFinite(size) || size <= 0) continue;
          const notional = price * size;
          const ts = Number(t.timestamp) || Date.now();
          incoming.push({
            id: String(t.tradeId || `${ts}-${Math.random()}`),
            timestamp: ts,
            timeText: formatTimeClock(ts),
            price,
            size,
            notional,
            side: t.side === "sell" ? "sell" : "buy",
            isWhale: notional >= 15_000,
          });
        }
        if (incoming.length > 0) {
          tapeTrades.value = [...incoming.reverse(), ...tapeTrades.value].slice(0, 32);
        }
      } catch {
        // Ignore malformed SSE frame
      }
    };
    es.onerror = () => {
      // Keep snapshot ladder running cleanly if SSE is unavailable offline
    };
  } catch {
    // Ignore
  }
}

watch(
  () => props.controller,
  (ctrl) => {
    unsubController.forEach((fn) => {
      fn();
    });
    unsubController = [];
    if (!ctrl) {
      bars.value = [];
      primarySpec.value = null;
      stopLiveStreams();
      return;
    }
    const sync = () => {
      bars.value = ctrl.data.peek();
      primarySpec.value = ctrl.symbols.peek()[0] ?? null;
    };
    sync();
    unsubController = [ctrl.data.subscribe(sync), ctrl.symbols.subscribe(sync)];
  },
  { immediate: true },
);

watch(
  [activeSymbol, activeSource],
  ([sym, src]) => {
    actionHint.value = "";
    if (src === "binance" && sym) {
      connectCryptoStreams(sym);
    } else {
      stopLiveStreams();
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  unsubController.forEach((fn) => {
    fn();
  });
  stopLiveStreams();
});

function markPriceOnChart(price: number, role: "support" | "resistance") {
  if (!props.controller) return;
  const label = `${role === "support" ? "盘口支撑" : "盘口压力"} ${formatPrice(price)}`;
  const created = drawHorizontalPriceLine(props.controller, price, label, role);
  if (created) {
    actionHint.value = `已在主图画出 ${label}`;
  }
}

function formatPrice(val: number): string {
  if (!Number.isFinite(val)) return "—";
  if (val >= 1000) return val.toFixed(2);
  if (val >= 1) return val.toFixed(2);
  return val.toFixed(4);
}
</script>

<template>
  <div class="pro-panel-grid orderflow-layout">
    <div v-if="!activeSymbol" class="pro-empty-card">
      <div class="pro-empty-title">先选一个标的，立即查看实时盘口与主力资金流</div>
      <p class="pro-empty-desc">
        加密品种提供毫秒级十档买卖盘口与逐笔大单监控；A 股与美股提供主力净流入（CVD）与筹码密集支撑压力带。点击任意价位可直接画到主图上。
      </p>
      <div class="pro-quick-row">
        <button
          type="button"
          class="pro-btn pro-btn--primary"
          @click="props.onQuickOpenSymbol('BTCUSDT', 'binance', 'BINANCE')"
        >
          看 BTC 实时盘口与大单
        </button>
        <button
          type="button"
          class="pro-btn"
          @click="props.onQuickOpenSymbol('600519', 'gotdx', 'SH')"
        >
          看 贵州茅台 资金流
        </button>
        <button
          type="button"
          class="pro-btn"
          @click="props.onQuickOpenSymbol('NVDA', 'tradingview', 'NASDAQ')"
        >
          看 英伟达 筹码阶梯
        </button>
      </div>
    </div>

    <template v-else>
      <!-- Left: Live Order Book (Crypto) OR Volume Profile Ladder (Stocks) -->
      <section class="pro-subcard">
        <header class="pro-subcard__head">
          <div class="pro-subcard__title-group">
            <span class="pro-badge pro-badge--accent">
              {{ isCryptoLiveBook && depthStatus === "live" ? "实时盘口 DOM" : "筹码密集价位" }}
            </span>
            <strong class="pro-subcard__title">{{ activeSymbol }} 买卖挂单与支撑压力</strong>
          </div>
          <span class="pro-muted-note">点任意价格一键画线</span>
        </header>

        <!-- Imbalance meter -->
        <div class="imbalance-strip">
          <div class="imbalance-labels">
            <span class="tone-up">
              买方力量 {{ isCryptoLiveBook && asks.length ? bidRatioPct : barFlow.buyRatioPct }}%
            </span>
            <span v-if="isCryptoLiveBook && spread > 0" class="pro-muted-note">
              点差 {{ formatPrice(spread) }}
            </span>
            <span class="tone-down">
              卖方 {{ (100 - (isCryptoLiveBook && asks.length ? bidRatioPct : barFlow.buyRatioPct)).toFixed(1) }}%
            </span>
          </div>
          <div class="imbalance-bar">
            <div
              class="imbalance-bar__buy"
              :style="{
                width: `${isCryptoLiveBook && asks.length ? bidRatioPct : barFlow.buyRatioPct}%`,
              }"
            />
          </div>
        </div>

        <!-- Crypto Live Asks/Bids -->
        <div v-if="isCryptoLiveBook && (asks.length > 0 || bids.length > 0)" class="book-ladder">
          <div class="book-head">
            <span>价格 (点按画线)</span>
            <span>挂单量</span>
            <span>累计深度</span>
          </div>
          <button
            v-for="row in asks"
            :key="`ask-${row.price}`"
            type="button"
            class="book-row book-row--ask"
            @click="markPriceOnChart(row.price, 'resistance')"
          >
            <span class="book-depth-bg book-depth-bg--ask" :style="{ width: `${row.pctOfMax}%` }" />
            <span class="book-cell tone-down">{{ formatPrice(row.price) }}</span>
            <span class="book-cell">{{ row.size.toFixed(4) }}</span>
            <span class="book-cell pro-muted-note">{{ row.total.toFixed(3) }}</span>
          </button>

          <div class="book-mid">
            <strong>最新现价 {{ formatPrice(lastClose) }}</strong>
            <span v-if="actionHint" class="book-hint">{{ actionHint }}</span>
          </div>

          <button
            v-for="row in bids"
            :key="`bid-${row.price}`"
            type="button"
            class="book-row book-row--bid"
            @click="markPriceOnChart(row.price, 'support')"
          >
            <span class="book-depth-bg book-depth-bg--bid" :style="{ width: `${row.pctOfMax}%` }" />
            <span class="book-cell tone-up">{{ formatPrice(row.price) }}</span>
            <span class="book-cell">{{ row.size.toFixed(4) }}</span>
            <span class="book-cell pro-muted-note">{{ row.total.toFixed(3) }}</span>
          </button>
        </div>

        <!-- Equities / Fallback Volume Profile Clusters -->
        <div v-else class="book-ladder">
          <div class="book-head">
            <span>筹码密集价位 (点按画线)</span>
            <span>性质</span>
            <span>成交集中度</span>
          </div>
          <button
            v-for="cluster in barFlow.volumeClusters"
            :key="`vp-${cluster.price}`"
            type="button"
            class="book-row"
            @click="markPriceOnChart(cluster.price, cluster.role)"
          >
            <span
              class="book-depth-bg"
              :class="cluster.role === 'support' ? 'book-depth-bg--bid' : 'book-depth-bg--ask'"
              :style="{ width: `${cluster.pctOfMax}%` }"
            />
            <span class="book-cell" :class="cluster.role === 'support' ? 'tone-up' : 'tone-down'">
              {{ formatPrice(cluster.price) }}
            </span>
            <span class="book-cell">
              {{ cluster.role === "support" ? "下方筹码支撑" : "上方套牢压力" }}
            </span>
            <span class="book-cell pro-muted-note">{{ formatCompactNumber(cluster.volume) }}</span>
          </button>
          <div v-if="actionHint" class="book-mid">
            <span class="book-hint">{{ actionHint }}</span>
          </div>
        </div>
      </section>

      <!-- Right: CVD Smart Money Flow + Live Whale Trade Tape -->
      <section class="pro-subcard">
        <header class="pro-subcard__head">
          <div class="pro-subcard__title-group">
            <strong class="pro-subcard__title">主力净流入（CVD）与异动成交</strong>
            <span
              class="pro-badge"
              :class="barFlow.netDelta >= 0 ? 'pro-badge--up' : 'pro-badge--down'"
            >
              净流向 {{ barFlow.netDelta >= 0 ? "+" : "" }}{{ formatCompactNumber(barFlow.netDelta) }}
            </span>
          </div>
          <div v-if="isCryptoLiveBook" class="pro-pill-switch" role="group" aria-label="逐笔过滤">
            <button
              type="button"
              class="pro-pill-btn"
              :class="{ 'is-active': !whaleOnly }"
              @click="whaleOnly = false"
            >
              全部逐笔
            </button>
            <button
              type="button"
              class="pro-pill-btn"
              :class="{ 'is-active': whaleOnly }"
              @click="whaleOnly = true"
            >
              仅大单 (&ge;$1.5万)
            </button>
          </div>
        </header>

        <!-- CVD Spark Curve -->
        <div class="cvd-box">
          <div class="cvd-metrics">
            <span>主动买量 <strong class="tone-up">{{ formatCompactNumber(barFlow.buyVolume) }}</strong></span>
            <span>主动卖量 <strong class="tone-down">{{ formatCompactNumber(barFlow.sellVolume) }}</strong></span>
            <span>近 60 根累计买卖差（CVD）</span>
          </div>
          <svg
            v-if="cvdPath.line"
            viewBox="0 0 280 64"
            preserveAspectRatio="none"
            class="cvd-svg"
            aria-label="累计买卖差曲线"
          >
            <path
              :d="cvdPath.area"
              :fill="cvdPath.positive ? 'rgba(8, 153, 129, 0.16)' : 'rgba(242, 54, 69, 0.16)'"
            />
            <path
              :d="cvdPath.line"
              fill="none"
              :stroke="cvdPath.positive ? 'var(--klc-color-up, rgb(8 153 129))' : 'var(--klc-color-down, rgb(242 54 69))'"
              stroke-width="1.8"
            />
          </svg>
        </div>

        <!-- Live Crypto Trade Stream -->
        <div v-if="isCryptoLiveBook" class="tape-list">
          <div class="book-head">
            <span>时间</span>
            <span>方向 / 成交价</span>
            <span>成交额 (USDT)</span>
          </div>
          <div v-if="displayedTrades.length === 0" class="tape-empty">
            {{ whaleOnly ? "正在监听 $15,000 以上主力大单…" : "正在接入实时逐笔成交流…" }}
          </div>
          <div
            v-for="t in displayedTrades.slice(0, 8)"
            :key="t.id"
            class="tape-row"
            :class="{ 'tape-row--whale': t.isWhale }"
          >
            <span class="pro-muted-note">{{ t.timeText }}</span>
            <span :class="t.side === 'buy' ? 'tone-up' : 'tone-down'">
              {{ t.side === "buy" ? "主买" : "主卖" }} {{ formatPrice(t.price) }}
            </span>
            <span>
              <strong>{{ formatCompactNumber(t.notional) }}</strong>
              <span v-if="t.isWhale" class="whale-tag">大单</span>
            </span>
          </div>
        </div>

        <!-- Stock Abnormal Volume Bars -->
        <div v-else class="tape-list">
          <div class="book-head">
            <span>近期倍量异动 K 线</span>
            <span>收盘价</span>
            <span>单根成交量</span>
          </div>
          <button
            v-for="b in [...bars].slice(-25).sort((a, c) => (c.volume ?? 0) - (a.volume ?? 0)).slice(0, 5)"
            :key="b.timestamp"
            type="button"
            class="tape-row tape-row--clickable"
            @click="markPriceOnChart(b.close, b.close >= b.open ? 'support' : 'resistance')"
          >
            <span class="pro-muted-note">{{ new Date(b.timestamp).toISOString().slice(0, 10) }}</span>
            <span :class="b.close >= b.open ? 'tone-up' : 'tone-down'">
              {{ b.close >= b.open ? "放量阳线" : "放量阴线" }} {{ formatPrice(b.close) }}
            </span>
            <span>{{ formatCompactNumber(b.volume ?? 0) }}</span>
          </button>
        </div>
      </section>
    </template>
  </div>
</template>
