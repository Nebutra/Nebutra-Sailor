import type { KcqActivationPayload } from "@nebutra/analytics/events";
import { brand } from "@nebutra/brand/metadata";

export type HelpSection = "guide" | "sync" | "mcp" | "roadmap" | "feedback";
export interface FeedbackDiagnostics {
  chartRevision: string;
  theme: "light" | "dark";
  viewport: "compact" | "wide";
}

export interface SuperchartsRoadmapItem {
  readonly issue: number;
  readonly tag: string;
  readonly title: string;
  readonly summary: string;
  readonly href: string;
}

export const SUPERCHARTS_ROADMAP: readonly SuperchartsRoadmapItem[] = [
  {
    issue: 428,
    tag: "Core 排期中",
    title: "K 线历史回放（Bar Replay）与无未来函数 AI",
    summary:
      "支持任意历史截断柱步进与倍速推演，并在回放态严格隔离 AI 智能体上下文，杜绝未来函数泄漏。",
    href: "https://github.com/363045841/KLineChartQuant/issues/428",
  },
  {
    issue: 429,
    tag: "Core 排期中",
    title: "2 / 4 / 8 宫格同屏多图分屏与同步",
    summary: "单标签页内支持多图网格并列看盘，按需开启品种、时间周期、时间戳十字线与可视区间联动。",
    href: "https://github.com/363045841/KLineChartQuant/issues/429",
  },
  {
    issue: 430,
    tag: "Core 排期中",
    title: "Heikin-Ashi、砖形图 Renko 与筹码分布 TPO",
    summary:
      "引入非时间降噪图表及可见范围/交易时段成交量分布（POC / VAH / VAL），同步开放给 Agent 读取。",
    href: "https://github.com/363045841/KLineChartQuant/issues/430",
  },
  {
    issue: 431,
    tag: "Core 排期中",
    title: "跨市场标的筛选器（Screener）与板块热图",
    summary:
      "覆盖 A 股、美股与加密货币现货的多因子条件筛选与市值热力图，点击任意结果一键秒切主图。",
    href: "https://github.com/363045841/KLineChartQuant/issues/431",
  },
];

export function buildFeedbackUrl(message: string, diagnostics?: FeedbackDiagnostics): string {
  const url = new URL(`${brand.social.github}/${brand.name}-Sailor/issues/new`);
  let body = `## KCQ 反馈\n\n${message.trim().slice(0, 2000)}`;
  if (diagnostics) {
    body += `\n\n## 基础诊断\n\nChart: ${diagnostics.chartRevision}\nTheme: ${diagnostics.theme}\nViewport: ${diagnostics.viewport}`;
  }
  url.searchParams.set("title", "[KCQ] 产品反馈");
  url.searchParams.set("body", body);
  return url.href;
}

/** Count runs created during this mount; opening old sessions is not activation. */
export function collectRunMilestones(mountedAt: number) {
  const seen = new Map<string, Set<string>>();
  return (
    runs: ReadonlyArray<{ id: string; status: string; startedAt?: number; endedAt?: number }>,
  ) => {
    const actions: KcqActivationPayload["action"][] = [];
    for (const run of runs) {
      if (!run.id || run.startedAt === undefined || run.startedAt < mountedAt) continue;
      const recorded = seen.get(run.id) ?? new Set<string>();
      const record = (action: KcqActivationPayload["action"]) => {
        if (recorded.has(action)) return;
        recorded.add(action);
        actions.push(action);
      };
      record("agent_run_started");
      if (run.status === "completed") record("agent_run_completed");
      if (run.status === "failed" || run.status === "interrupted") record("agent_run_failed");
      seen.set(run.id, recorded);
    }
    return actions;
  };
}
