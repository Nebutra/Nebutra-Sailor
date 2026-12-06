<script setup lang="ts">
import type { ChartController, SymbolSpec } from "@363045841yyt/klinechart-core";
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";

const props = defineProps<{
  controller: ChartController | null;
  syncKey: string;
}>();

const primarySpec = shallowRef<SymbolSpec | null>(null);
const clientTab = ref<"cursor" | "claude" | "chatgpt">("cursor");
const copiedSnippet = ref(false);
const copiedDeepLink = ref(false);
const testingMcp = ref(false);
const mcpResultText = ref("");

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

onBeforeUnmount(() => {
  unsub.forEach((fn) => {
    fn();
  });
});

const mcpEndpoint = computed(() => `${window.location.origin}/mcp`);

const activeSymbol = computed(() => primarySpec.value?.instrument.symbol || "600519");

const configSnippet = computed(() => {
  if (clientTab.value === "cursor") {
    return JSON.stringify(
      {
        mcpServers: {
          "kcq-superchart": {
            url: mcpEndpoint.value,
          },
        },
      },
      null,
      2,
    );
  }
  if (clientTab.value === "claude") {
    return JSON.stringify(
      {
        mcpServers: {
          "kcq-superchart": {
            command: "npx",
            args: ["-y", "mcp-remote", mcpEndpoint.value],
          },
        },
      },
      null,
      2,
    );
  }
  return `Streamable HTTP MCP URL:\n${mcpEndpoint.value}\n\n推荐对话指令示例：\n“帮我用 KCQ 查一下 ${activeSymbol.value} 的日线 RSI、MACD 和布林带支撑位，生成带指标和关键位画线的超级图表链接，并设一个突破提醒（同步码 ${props.syncKey}）。”`;
});

const shareSuperchartUrl = computed(() => {
  const sym = activeSymbol.value;
  const src =
    primarySpec.value?.instrument.source ||
    (/^\d{6}$/.test(sym) ? "gotdx" : sym.endsWith("USDT") ? "binance" : "tradingview");
  const exch =
    primarySpec.value?.instrument.exchange ||
    (src === "gotdx" ? "SH" : src === "binance" ? "BINANCE" : "NASDAQ");
  const params = new URLSearchParams({
    symbol: sym,
    source: src,
    exchange: exch,
    period: "D",
    indicators: "BOLL,MACD,RSI",
  });
  return `${window.location.origin}/app?${params.toString()}`;
});

async function copyConfig() {
  try {
    await navigator.clipboard.writeText(configSnippet.value);
    copiedSnippet.value = true;
    setTimeout(() => {
      copiedSnippet.value = false;
    }, 1800);
  } catch {
    // Ignore clipboard permission errors
  }
}

async function copyShareLink() {
  try {
    await navigator.clipboard.writeText(shareSuperchartUrl.value);
    copiedDeepLink.value = true;
    setTimeout(() => {
      copiedDeepLink.value = false;
    }, 1800);
  } catch {
    // Ignore
  }
}

async function runLiveMcpProbe() {
  testingMcp.value = true;
  mcpResultText.value = "";
  try {
    const resp = await fetch("/mcp", {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "kcq_get_market_snapshot",
          arguments: { symbol: activeSymbol.value, period: "D", limit: 40 },
        },
      }),
    });
    if (!resp.ok) {
      mcpResultText.value =
        "当前处于本地静态构建预览环境；部署上线后将直接返回线上 MCP 实时行情与指标 JSON。";
      return;
    }
    const json = (await resp.json()) as {
      result?: { structuredContent?: Record<string, unknown>; content?: Array<{ text?: string }> };
    };
    const sc = json.result?.structuredContent;
    if (sc) {
      mcpResultText.value = JSON.stringify(
        {
          symbol: sc.symbol,
          indicators: sc.indicators,
          superchartUrl: sc.superchartUrl,
        },
        null,
        2,
      );
    } else {
      mcpResultText.value = json.result?.content?.[0]?.text ?? "MCP 响应成功";
    }
  } catch {
    mcpResultText.value =
      "当前处于离线静态环境；线上 https://kcq.nebutra.com/mcp 提供完整实时服务。";
  } finally {
    testingMcp.value = false;
  }
}
</script>

<template>
  <div class="pro-panel-grid mcp-two-col">
    <!-- Left: Copy-paste MCP Config for Cursor / Claude / ChatGPT -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <div class="pro-subcard__title-group">
          <span class="pro-badge pro-badge--accent">官方 MCP 服务</span>
          <strong class="pro-subcard__title">让 ChatGPT / Claude / Cursor 直接操控你的 K 线图</strong>
        </div>
        <div class="pro-pill-switch" role="tablist" aria-label="外部 AI 客户端">
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': clientTab === 'cursor' }"
            @click="clientTab = 'cursor'"
          >
            Cursor
          </button>
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': clientTab === 'claude' }"
            @click="clientTab = 'claude'"
          >
            Claude Desktop
          </button>
          <button
            type="button"
            class="pro-pill-btn"
            :class="{ 'is-active': clientTab === 'chatgpt' }"
            @click="clientTab = 'chatgpt'"
          >
            ChatGPT / 提示词
          </button>
        </div>
      </header>

      <pre class="mcp-code-box">{{ configSnippet }}</pre>

      <div class="pro-action-row">
        <button type="button" class="pro-btn pro-btn--primary" @click="copyConfig">
          {{ copiedSnippet ? "已复制配置！" : "一键复制接入配置" }}
        </button>
        <button type="button" class="pro-btn" @click="copyShareLink">
          {{ copiedDeepLink ? "已复制带指标深链！" : `复制 ${activeSymbol} 带指标分享链接` }}
        </button>
      </div>
    </section>

    <!-- Right: Capabilities & Live Online MCP Tester -->
    <section class="pro-subcard">
      <header class="pro-subcard__head">
        <strong class="pro-subcard__title">外部 AI 接入后能帮你做什么？</strong>
        <button
          type="button"
          class="pro-btn pro-btn--sm pro-btn--primary"
          :disabled="testingMcp"
          @click="runLiveMcpProbe"
        >
          {{ testingMcp ? "请求中…" : `实测调用 ${activeSymbol} 快照` }}
        </button>
      </header>

      <ul class="mcp-feature-list">
        <li>
          <strong>kcq_search_symbols</strong> — 一句话同时检索 A 股、币安现货与纳斯达克/纽交所全市场代码。
        </li>
        <li>
          <strong>kcq_get_market_snapshot</strong> — 实时读取最新 K 线与算好的 MA20、BOLL、RSI14、MACD 指标数值，告别大模型瞎编价格。
        </li>
        <li>
          <strong>kcq_open_superchart</strong> — 自动生成带 <code>?indicators=BOLL,MACD&amp;hline=...</code> 的专属图表链接，点开直接画好关键位。
        </li>
        <li>
          <strong>kcq_create_cloud_alert</strong> — 聊天时直接让 AI 帮你挂上 24h 飞书/云端盯盘提醒。
        </li>
      </ul>

      <pre v-if="mcpResultText" class="mcp-code-box mcp-code-box--result">{{ mcpResultText }}</pre>
    </section>
  </div>
</template>
