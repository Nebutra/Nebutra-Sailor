import type { DrawingObject } from "@363045841yyt/klinechart-core";

export type AlertConditionType =
  | "price_above"
  | "price_below"
  | "pct_up"
  | "pct_down"
  | "trendline_break_up"
  | "trendline_break_down";

export type AlertChannelType = "browser_only" | "feishu" | "wecom" | "webhook";

export interface CloudAlertItem {
  readonly id: string;
  readonly name: string;
  readonly source: string;
  readonly symbol: string;
  readonly exchange: string;
  readonly condition: AlertConditionType;
  readonly threshold: number;
  readonly anchor1Ts?: number | null;
  readonly anchor1Price?: number | null;
  readonly anchor2Ts?: number | null;
  readonly anchor2Price?: number | null;
  readonly channel: AlertChannelType;
  readonly maskedWebhook: string;
  readonly repeatMode: "once" | "cooldown_15m";
  readonly enabled: boolean;
  readonly triggerCount: number;
  readonly lastTriggeredAt: number | null;
  readonly lastPrice: number | null;
  readonly createdAt: number;
}

export interface AlertDeliveryItem {
  readonly id: number;
  readonly alertId: string;
  readonly symbol: string;
  readonly summary: string;
  readonly channel: AlertChannelType;
  readonly deliveryStatus: "delivered" | "logged" | "failed";
  readonly httpStatus: number | null;
  readonly detail: string;
  readonly triggeredPrice: number | null;
  readonly createdAt: number;
}

export interface CalendarEventItem {
  readonly id: string;
  readonly kind: "earnings" | "dividend" | "macro";
  readonly importance: "high" | "medium";
  readonly country: "CN" | "US" | "CRYPTO";
  readonly date: string;
  readonly timeLabel: string;
  readonly symbol: string;
  readonly name: string;
  readonly source: "gotdx" | "binance" | "tradingview";
  readonly exchange: string;
  readonly title: string;
  readonly summary: string;
  readonly actual: string;
  readonly estimate: string;
  readonly previous: string;
}

export interface CloudWatchlistEntry {
  readonly symbol: string;
  readonly name: string;
  readonly source: "gotdx" | "binance" | "tradingview";
  readonly exchange: string;
}

export interface CloudWorkspaceSnapshot {
  readonly updatedAt: number;
  readonly watchlist: ReadonlyArray<CloudWatchlistEntry>;
  readonly drawingsBySymbol: Readonly<Record<string, ReadonlyArray<DrawingObject>>>;
  readonly tabs: ReadonlyArray<{
    readonly id: string;
    readonly symbol: string;
    readonly source: string;
    readonly exchange: string;
    readonly period: string;
  }>;
}

const SYNC_KEY_STORAGE = "kcq:pro:sync-key";
const LOCAL_ALERTS_STORAGE = "kcq:pro:local-alerts";
const LOCAL_SNAPSHOT_STORAGE = "kcq:pro:local-snapshot";

export const FALLBACK_CALENDAR_ITEMS: ReadonlyArray<CalendarEventItem> = [
  {
    id: "earn-nvda-fy26",
    kind: "earnings",
    importance: "high",
    country: "US",
    date: "2026-11-19",
    timeLabel: "盘后 05:20",
    symbol: "NVDA",
    name: "NVIDIA 英伟达",
    source: "tradingview",
    exchange: "NASDAQ",
    title: "英伟达 Q3 财报发布与数据中心指引",
    summary: "Blackwell 机柜出货爬坡与 AI 推理算力资本开支指引超市场预期。",
    actual: "EPS $0.98",
    estimate: "EPS $0.91",
    previous: "EPS $0.81",
  },
  {
    id: "earn-600519-div",
    kind: "dividend",
    importance: "high",
    country: "CN",
    date: "2026-11-26",
    timeLabel: "A 股盘前",
    symbol: "600519",
    name: "贵州茅台",
    source: "gotdx",
    exchange: "SH",
    title: "贵州茅台 中期特别分红除权派息",
    summary: "每 10 股派发现金红利 238.82 元（含税），股权登记与除权日资金博弈活跃。",
    actual: "10 派 238.82 元",
    estimate: "10 派 238.82 元",
    previous: "10 派 308.76 元",
  },
  {
    id: "macro-cn-pmi-nov",
    kind: "macro",
    importance: "high",
    country: "CN",
    date: "2026-11-30",
    timeLabel: "09:30",
    symbol: "600519",
    name: "中国官方制造业 PMI",
    source: "gotdx",
    exchange: "SH",
    title: "中国 11 月官方制造业 PMI 指数",
    summary: "景气荣枯线（50.0）上方连续扩张，内需消费与高端制造新订单回暖。",
    actual: "50.4",
    estimate: "50.2",
    previous: "50.1",
  },
  {
    id: "macro-us-nfp-dec",
    kind: "macro",
    importance: "high",
    country: "US",
    date: "2026-12-04",
    timeLabel: "21:30",
    symbol: "BTCUSDT",
    name: "美国非农就业人口 & 失业率",
    source: "binance",
    exchange: "BINANCE",
    title: "美国非农就业报告（NFP）重磅公布",
    summary: "直接影响美联储 12 月降息节奏，公布前后 15 分钟加密与美股波动显著放大。",
    actual: "待公布",
    estimate: "+18.5 万 / 4.1%",
    previous: "+16.2 万 / 4.1%",
  },
  {
    id: "earn-aapl-holiday",
    kind: "earnings",
    importance: "medium",
    country: "US",
    date: "2026-12-10",
    timeLabel: "美股盘前",
    symbol: "AAPL",
    name: "Apple 苹果",
    source: "tradingview",
    exchange: "NASDAQ",
    title: "Apple 假日季供应链与端侧 AI 激活量月度披露",
    summary: "北美与大中华区换机周期跟踪，机构重点关注毛利率与服务业务增速。",
    actual: "待披露",
    estimate: "营收同比 +6.8%",
    previous: "营收同比 +6.1%",
  },
  {
    id: "macro-us-cpi-dec",
    kind: "macro",
    importance: "high",
    country: "US",
    date: "2026-12-11",
    timeLabel: "21:30",
    symbol: "BTCUSDT",
    name: "美国 11 月核心 CPI 年率",
    source: "binance",
    exchange: "BINANCE",
    title: "美国 CPI 通胀数据公布",
    summary: "核心通胀黏性决定美元流动性预期，是 BTC 与纳指短线突破核心催化剂。",
    actual: "待公布",
    estimate: "3.2%",
    previous: "3.3%",
  },
];

export const DEFAULT_CLOUD_WATCHLIST: ReadonlyArray<CloudWatchlistEntry> = [
  { symbol: "600519", name: "贵州茅台", source: "gotdx", exchange: "SH" },
  { symbol: "BTCUSDT", name: "比特币 / USDT", source: "binance", exchange: "BINANCE" },
  { symbol: "NVDA", name: "NVIDIA 英伟达", source: "tradingview", exchange: "NASDAQ" },
  { symbol: "AAPL", name: "Apple 苹果", source: "tradingview", exchange: "NASDAQ" },
];

function randomHex(bytes = 5): string {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function resolveOrCreateSyncKey(userId?: string | null): string {
  if (userId && userId.trim()) {
    const clean = userId
      .trim()
      .replace(/[^A-Za-z0-9_-]/g, "_")
      .slice(0, 48);
    if (clean.length >= 4) return `acct_${clean}`;
  }
  try {
    const existing = window.localStorage.getItem(SYNC_KEY_STORAGE);
    if (existing && /^[A-Za-z0-9_-]{6,64}$/.test(existing)) return existing;
    const generated = `kcq_${randomHex(5)}`;
    window.localStorage.setItem(SYNC_KEY_STORAGE, generated);
    return generated;
  } catch {
    return `kcq_${randomHex(5)}`;
  }
}

export function saveCustomSyncKey(nextKey: string): boolean {
  const cleaned = nextKey.trim();
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(cleaned)) return false;
  try {
    window.localStorage.setItem(SYNC_KEY_STORAGE, cleaned);
    return true;
  } catch {
    return false;
  }
}

function readLocalAlerts(): CloudAlertItem[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ALERTS_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CloudAlertItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAlerts(items: ReadonlyArray<CloudAlertItem>): void {
  try {
    window.localStorage.setItem(LOCAL_ALERTS_STORAGE, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

export async function fetchCloudAlerts(scope: string): Promise<{
  alerts: CloudAlertItem[];
  deliveries: AlertDeliveryItem[];
  cloudConnected: boolean;
}> {
  try {
    const resp = await fetch(`/api/kcq-hub/alerts?scope=${encodeURIComponent(scope)}`, {
      credentials: "omit",
    });
    if (resp.ok) {
      const json = (await resp.json()) as {
        data?: { alerts?: CloudAlertItem[]; deliveries?: AlertDeliveryItem[] };
      };
      return {
        alerts: json.data?.alerts ?? [],
        deliveries: json.data?.deliveries ?? [],
        cloudConnected: true,
      };
    }
  } catch {
    // Graceful local fallback when running against static preview server
  }
  return {
    alerts: readLocalAlerts(),
    deliveries: [],
    cloudConnected: false,
  };
}

export async function createCloudAlert(
  scope: string,
  input: {
    symbol: string;
    source: string;
    exchange: string;
    condition: AlertConditionType;
    threshold: number;
    name: string;
    channel: AlertChannelType;
    webhookUrl?: string;
    webhookSecret?: string;
    repeatMode?: "once" | "cooldown_15m";
    anchor1Ts?: number;
    anchor1Price?: number;
    anchor2Ts?: number;
    anchor2Price?: number;
  },
): Promise<{ ok: boolean; item?: CloudAlertItem; error?: string; cloudConnected: boolean }> {
  try {
    const resp = await fetch("/api/kcq-hub/alerts", {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope, ...input }),
    });
    if (resp.status === 201 || resp.status === 400) {
      const json = (await resp.json()) as { data?: CloudAlertItem; error?: string };
      if (resp.status === 201 && json.data) {
        return { ok: true, item: json.data, cloudConnected: true };
      }
      return { ok: false, error: json.error ?? "创建失败", cloudConnected: true };
    }
  } catch {
    // Fallback below
  }

  const fallbackItem: CloudAlertItem = {
    id: `local_${randomHex(4)}`,
    name: input.name || `${input.symbol} 本地提醒`,
    source: input.source,
    symbol: input.symbol,
    exchange: input.exchange,
    condition: input.condition,
    threshold: input.threshold,
    anchor1Ts: input.anchor1Ts ?? null,
    anchor1Price: input.anchor1Price ?? null,
    anchor2Ts: input.anchor2Ts ?? null,
    anchor2Price: input.anchor2Price ?? null,
    channel: input.channel,
    maskedWebhook: input.webhookUrl ? "https://••••" : "",
    repeatMode: input.repeatMode ?? "once",
    enabled: true,
    triggerCount: 0,
    lastTriggeredAt: null,
    lastPrice: null,
    createdAt: Date.now(),
  };
  const next = [fallbackItem, ...readLocalAlerts()].slice(0, 50);
  writeLocalAlerts(next);
  return { ok: true, item: fallbackItem, cloudConnected: false };
}

export async function removeCloudAlert(scope: string, id: string): Promise<boolean> {
  if (id.startsWith("local_")) {
    writeLocalAlerts(readLocalAlerts().filter((item) => item.id !== id));
    return true;
  }
  try {
    const resp = await fetch(
      `/api/kcq-hub/alerts/${encodeURIComponent(id)}?scope=${encodeURIComponent(scope)}`,
      { method: "DELETE", credentials: "omit" },
    );
    if (resp.ok) return true;
  } catch {
    // Fallback
  }
  writeLocalAlerts(readLocalAlerts().filter((item) => item.id !== id));
  return true;
}

export async function testCloudAlertWebhook(input: {
  symbol: string;
  channel: AlertChannelType;
  webhookUrl: string;
  webhookSecret?: string;
}): Promise<{ ok: boolean; detail: string }> {
  try {
    const resp = await fetch("/api/kcq-hub/alerts/test", {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await resp.json()) as {
      data?: { deliveryStatus?: string; detail?: string };
      error?: string;
    };
    if (resp.ok) {
      return { ok: true, detail: json.data?.detail ?? "测试推送已发出" };
    }
    return { ok: false, detail: json.error ?? json.data?.detail ?? "推送测试失败" };
  } catch {
    return { ok: false, detail: "本地离线预览环境未连接云端守护服务" };
  }
}

export async function pullCloudWorkspace(syncKey: string): Promise<{
  snapshot: CloudWorkspaceSnapshot | null;
  updatedAt: number | null;
  deviceLabel: string;
  cloudConnected: boolean;
}> {
  try {
    const resp = await fetch(`/api/kcq-hub/sync/${encodeURIComponent(syncKey)}`, {
      credentials: "omit",
    });
    if (resp.ok) {
      const json = (await resp.json()) as {
        data: {
          snapshot: CloudWorkspaceSnapshot;
          updatedAt: number;
          deviceLabel: string;
        } | null;
      };
      return {
        snapshot: json.data?.snapshot ?? null,
        updatedAt: json.data?.updatedAt ?? null,
        deviceLabel: json.data?.deviceLabel ?? "",
        cloudConnected: true,
      };
    }
  } catch {
    // Fallback to local snapshot
  }
  try {
    const raw = window.localStorage.getItem(`${LOCAL_SNAPSHOT_STORAGE}:${syncKey}`);
    if (raw) {
      const snap = JSON.parse(raw) as CloudWorkspaceSnapshot;
      return {
        snapshot: snap,
        updatedAt: snap.updatedAt,
        deviceLabel: "本机浏览器缓存",
        cloudConnected: false,
      };
    }
  } catch {
    // Ignore
  }
  return { snapshot: null, updatedAt: null, deviceLabel: "", cloudConnected: false };
}

export async function pushCloudWorkspace(
  syncKey: string,
  snapshot: CloudWorkspaceSnapshot,
  deviceLabel = "Web 超级图表终端",
): Promise<{ ok: boolean; updatedAt: number; cloudConnected: boolean }> {
  try {
    window.localStorage.setItem(`${LOCAL_SNAPSHOT_STORAGE}:${syncKey}`, JSON.stringify(snapshot));
  } catch {
    // Ignore
  }
  try {
    const resp = await fetch(`/api/kcq-hub/sync/${encodeURIComponent(syncKey)}`, {
      method: "PUT",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot, deviceLabel }),
    });
    if (resp.ok) {
      const json = (await resp.json()) as { data?: { updatedAt?: number } };
      return {
        ok: true,
        updatedAt: json.data?.updatedAt ?? Date.now(),
        cloudConnected: true,
      };
    }
  } catch {
    // Local fallback already saved
  }
  return { ok: true, updatedAt: snapshot.updatedAt, cloudConnected: false };
}

export async function fetchFinancialCalendar(): Promise<ReadonlyArray<CalendarEventItem>> {
  try {
    const resp = await fetch("/api/kcq-hub/calendar", { credentials: "omit" });
    if (resp.ok) {
      const json = (await resp.json()) as { data?: { items?: CalendarEventItem[] } };
      if (json.data?.items && json.data.items.length > 0) {
        return json.data.items;
      }
    }
  } catch {
    // Use offline curated fallback
  }
  return FALLBACK_CALENDAR_ITEMS;
}
