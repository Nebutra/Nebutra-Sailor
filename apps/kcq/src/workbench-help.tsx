import { brand } from "@nebutra/brand/metadata";
import {
  Button,
  ButtonLink,
  Checkbox,
  CopyButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
  UiLabelsProvider,
} from "@nebutra/ui/primitives/canonical";
import { useState } from "react";
import {
  buildFeedbackUrl,
  type FeedbackDiagnostics,
  type HelpSection,
  SUPERCHARTS_ROADMAP,
} from "./workbench-support";

export interface WorkbenchHelpProps {
  section: HelpSection | null;
  signedIn: boolean;
  signInUrl: string;
  analyticsConsent: boolean;
  diagnostics: FeedbackDiagnostics;
  onClose: () => void;
  onConsentChange: (enabled: boolean) => boolean;
  returnFocus?: HTMLElement | null;
  syncKey?: string;
  cloudConnected?: boolean;
  activeSymbol?: string;
  onPushCloud?: () => Promise<boolean>;
  onPullCloud?: (key: string) => Promise<{ ok: boolean; error?: string }>;
}

type McpClientKind = "cursor" | "claude" | "chatgpt";

export function WorkbenchHelp({
  section,
  signedIn,
  signInUrl,
  analyticsConsent,
  diagnostics,
  onClose,
  onConsentChange,
  returnFocus,
  syncKey = "kcq_local_preview",
  cloudConnected = false,
  activeSymbol = "600519",
  onPushCloud,
  onPullCloud,
}: WorkbenchHelpProps) {
  const [message, setMessage] = useState("");
  const [includeDiagnostics, setIncludeDiagnostics] = useState(false);
  const [consentError, setConsentError] = useState("");

  // Cloud sync dialog state
  const [syncInput, setSyncInput] = useState("");
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncNotice, setSyncNotice] = useState("");
  const [syncError, setSyncError] = useState("");

  // MCP dialog state
  const [mcpClient, setMcpClient] = useState<McpClientKind>("cursor");
  const [mcpBusy, setMcpBusy] = useState(false);
  const [mcpProbeOutput, setMcpProbeOutput] = useState("");

  const origin =
    typeof window !== "undefined" ? window.location.origin : `https://${brand.domains.landing}`;
  const mcpEndpoint = `${origin}/mcp`;
  const effectiveSymbol = activeSymbol.trim() || "600519";
  const shareSuperchartUrl = `${origin}/app?symbol=${encodeURIComponent(effectiveSymbol)}&period=D&indicators=BOLL,MACD,RSI`;

  const mcpSnippet =
    mcpClient === "cursor"
      ? JSON.stringify(
          {
            mcpServers: {
              "kcq-superchart": {
                url: mcpEndpoint,
              },
            },
          },
          null,
          2,
        )
      : mcpClient === "claude"
        ? JSON.stringify(
            {
              mcpServers: {
                "kcq-superchart": {
                  command: "npx",
                  args: ["-y", "mcp-remote", mcpEndpoint],
                },
              },
            },
            null,
            2,
          )
        : `Streamable HTTP MCP URL:\n${mcpEndpoint}\n\n对话指令示例：\n“请调用 KCQ 查询 ${effectiveSymbol} 的日线 RSI、MACD 与布林带关键位，返回带指标的超级图表链接，并设置突破提醒（同步码 ${syncKey}）。”`;

  const dialogMeta: Record<HelpSection, { title: string; desc: string }> = {
    guide: {
      title: "开始研究",
      desc: "从一张图开始，再让 Agent 帮你验证问题。",
    },
    sync: {
      title: "云端跨端同步",
      desc: "自动备份各品种画线与工作区状态；换电脑或手机时输入同步码即可无感接力。",
    },
    mcp: {
      title: "接入外部 AI (MCP)",
      desc: "通过标准 Streamable HTTP MCP 协议，让 Cursor、Claude 或 ChatGPT 直接读取行情并操控图表。",
    },
    roadmap: {
      title: "超级图表实验室与演进路线",
      desc: `对标专业看盘终端的核心能力已在 ${brand.name} 原生侧栏、画图栏与策略测试器上线，深水区引擎排期同步推进。`,
    },
    feedback: {
      title: "反馈与建议",
      desc: "描述发生了什么，以及你期待的结果。",
    },
  };

  const currentMeta = section ? dialogMeta[section] : dialogMeta.guide;

  async function handlePushSync() {
    if (!onPushCloud) return;
    setSyncBusy(true);
    setSyncError("");
    setSyncNotice("");
    try {
      const ok = await onPushCloud();
      setSyncNotice(ok ? "已将当前图表画线与工作区状态备份至云端。" : "已保存至本机缓存。");
    } finally {
      setSyncBusy(false);
    }
  }

  async function handlePullSync() {
    if (!onPullCloud) return;
    const target = syncInput.trim();
    if (!target) {
      setSyncError("请输入另一台设备的云同步码。");
      return;
    }
    setSyncBusy(true);
    setSyncError("");
    setSyncNotice("");
    try {
      const res = await onPullCloud(target);
      if (!res.ok) {
        setSyncError(res.error ?? "同步码格式无效。");
        return;
      }
      setSyncNotice("已绑定同步码并恢复云端画线与工作区存档。");
      setSyncInput("");
    } finally {
      setSyncBusy(false);
    }
  }

  async function runMcpProbe() {
    setMcpBusy(true);
    setMcpProbeOutput("");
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
            arguments: { symbol: effectiveSymbol, period: "D", limit: 40 },
          },
        }),
      });
      if (!resp.ok) {
        setMcpProbeOutput("当前处于本地静态预览环境；线上环境直接返回实时 OHLCV 与指标快照 JSON。");
        return;
      }
      const json = (await resp.json()) as {
        result?: {
          structuredContent?: Record<string, unknown>;
          content?: Array<{ text?: string }>;
        };
      };
      const sc = json.result?.structuredContent;
      setMcpProbeOutput(
        sc
          ? JSON.stringify(
              {
                symbol: sc.symbol,
                indicators: sc.indicators,
                superchartUrl: sc.superchartUrl,
              },
              null,
              2,
            )
          : (json.result?.content?.[0]?.text ?? "MCP 响应成功"),
      );
    } catch {
      setMcpProbeOutput("当前处于离线预览环境；部署后可直接实测线上 /mcp 接口。");
    } finally {
      setMcpBusy(false);
    }
  }

  return (
    <UiLabelsProvider labels={{ common: { close: "关闭" } }}>
      <Dialog
        open={section !== null}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent
          className="kcq-help"
          finalFocus={returnFocus ? { current: returnFocus } : true}
        >
          <DialogHeader>
            <DialogTitle>{currentMeta.title}</DialogTitle>
            <DialogDescription>{currentMeta.desc}</DialogDescription>
          </DialogHeader>

          {section === "feedback" ? (
            <div className="kcq-help-body">
              <Textarea
                id="kcq-feedback"
                label="遇到了什么问题，或希望改进什么？"
                size="sm"
                rows={5}
                maxLength={2000}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="操作步骤、实际结果、期待的结果"
              />
              <Checkbox
                className="kcq-help-option"
                checked={includeDiagnostics}
                onCheckedChange={setIncludeDiagnostics}
              >
                附上基础诊断（图表版本、主题、屏幕尺寸类别）
              </Checkbox>
              {includeDiagnostics && (
                <pre className="kcq-diagnostics">
                  Chart: {diagnostics.chartRevision}
                  {"\n"}Theme: {diagnostics.theme}
                  {"\n"}Viewport: {diagnostics.viewport}
                </pre>
              )}
              <p>
                将打开 GitHub 公开 Issue 草稿，由你检查并提交。请勿填写 API Key、账户或交易隐私。
              </p>
              {message.trim() ? (
                <ButtonLink
                  href={buildFeedbackUrl(message, includeDiagnostics ? diagnostics : undefined)}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                  className="kcq-help-primary"
                >
                  前往 GitHub 检查并提交
                </ButtonLink>
              ) : (
                <Button disabled size="sm">
                  前往 GitHub 检查并提交
                </Button>
              )}
            </div>
          ) : section === "sync" ? (
            <div className="kcq-help-body">
              <div className="kcq-dialog-row">
                <span className="kcq-code-pill">{syncKey}</span>
                <CopyButton
                  value={syncKey}
                  label="复制同步码"
                  copiedLabel="已复制"
                  showToast={false}
                  size="sm"
                  variant="outline"
                />
                {onPushCloud && (
                  <Button size="sm" disabled={syncBusy} onClick={() => void handlePushSync()}>
                    {syncBusy ? "同步中…" : "立即备份到云端"}
                  </Button>
                )}
              </div>
              <p className="kcq-help-note">
                状态：{cloudConnected ? "已连接云端实时存储" : "本地自动保存模式"}。
                {signedIn
                  ? "当前已绑定登录账户专属云空间。"
                  : "未登录时可凭上方同步码在手机或另一台电脑恢复画线。"}
              </p>
              {!signedIn && onPullCloud && (
                <div className="kcq-help-body">
                  <Input
                    id="kcq-sync-code-input"
                    label="输入其他设备的同步码接力看盘"
                    size="sm"
                    value={syncInput}
                    onChange={(event) => setSyncInput(event.target.value)}
                    placeholder="例如 kcq_8a9f12c4e0"
                  />
                  <div className="kcq-dialog-row">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={syncBusy}
                      onClick={() => void handlePullSync()}
                    >
                      拉取并恢复存档
                    </Button>
                  </div>
                </div>
              )}
              {syncError && <p role="alert">{syncError}</p>}
              {syncNotice && <p role="status">{syncNotice}</p>}
            </div>
          ) : section === "mcp" ? (
            <div className="kcq-help-body">
              <fieldset className="kcq-dialog-row m-0 border-0 p-0" aria-label="客户端配置类型">
                <Button
                  size="sm"
                  variant={mcpClient === "cursor" ? "default" : "outline"}
                  onClick={() => setMcpClient("cursor")}
                >
                  Cursor
                </Button>
                <Button
                  size="sm"
                  variant={mcpClient === "claude" ? "default" : "outline"}
                  onClick={() => setMcpClient("claude")}
                >
                  Claude Desktop
                </Button>
                <Button
                  size="sm"
                  variant={mcpClient === "chatgpt" ? "default" : "outline"}
                  onClick={() => setMcpClient("chatgpt")}
                >
                  ChatGPT / 提示词
                </Button>
              </fieldset>

              <pre className="kcq-code-block">{mcpSnippet}</pre>

              <div className="kcq-dialog-row">
                <CopyButton
                  value={mcpSnippet}
                  label="复制接入配置"
                  copiedLabel="已复制配置"
                  showToast={false}
                  size="sm"
                />
                <CopyButton
                  value={shareSuperchartUrl}
                  label={`复制 ${effectiveSymbol} 带指标链接`}
                  copiedLabel="已复制链接"
                  showToast={false}
                  size="sm"
                  variant="outline"
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={mcpBusy}
                  onClick={() => void runMcpProbe()}
                >
                  {mcpBusy ? "请求中…" : `实测 ${effectiveSymbol} 快照`}
                </Button>
              </div>

              <ul className="kcq-mcp-tools">
                <li>
                  <strong>kcq_search_symbols</strong> — 跨市场检索 A 股、加密货币与美股代码
                </li>
                <li>
                  <strong>kcq_get_market_snapshot</strong> — 读取实时 K 线与 MA / BOLL / RSI / MACD
                </li>
                <li>
                  <strong>kcq_open_superchart</strong> — 生成带指标与关键支撑阻力线的图表链接
                </li>
                <li>
                  <strong>kcq_create_cloud_alert</strong> — 对话式创建 24h 云端价格与画线提醒
                </li>
              </ul>

              {mcpProbeOutput && <pre className="kcq-code-block">{mcpProbeOutput}</pre>}
            </div>
          ) : section === "roadmap" ? (
            <div className="kcq-help-body">
              <ul className="kcq-roadmap-list">
                {SUPERCHARTS_ROADMAP.map((item) => (
                  <li key={item.issue} className="kcq-roadmap-card">
                    <div className="kcq-roadmap-head">
                      <span className="kcq-roadmap-tag">{item.tag}</span>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="kcq-roadmap-issue"
                      >
                        Core #{item.issue} ↗
                      </a>
                    </div>
                    <strong>{item.title}</strong>
                    <p>{item.summary}</p>
                  </li>
                ))}
              </ul>
              <p className="kcq-help-note">
                以上模块在 KCQ Core 合入后将自动在当前工作台顶栏与布局菜单中点亮。也欢迎点击对应
                Issue 投票或补充场景需求。
              </p>
            </div>
          ) : (
            <div className="kcq-help-body">
              <ol className="kcq-guide-steps">
                <li>
                  <strong>选择商品</strong>
                  <p>空图可直接选 A 股、BTC 或美股；也可以在顶部工具栏搜索自己的商品。</p>
                </li>
                <li>
                  <strong>打开右侧 Agent</strong>
                  <p>点击右侧展开按钮，选择趋势或指标提问模板，再编辑问题。已有对话可新建会话。</p>
                </li>
                <li>
                  <strong>检查后发送</strong>
                  <p>
                    先开启 Agent 的只读模式，确认问题后再发送。托管 AI 需要登录，按实际用量扣减 AI
                    余额；选择模板不会发起付费请求。
                  </p>
                </li>
              </ol>
              {!signedIn && (
                <ButtonLink href={signInUrl} size="sm" className="kcq-help-primary">
                  登录后使用托管 Agent
                </ButtonLink>
              )}
              <p>布局、自选和研究记录默认保存在当前浏览器，也可在左上角菜单开启跨设备同步。</p>
              <a
                href="/zh/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="kcq-help-link"
              >
                阅读使用文档
              </a>
              <Checkbox
                className="kcq-help-option"
                checked={analyticsConsent}
                onCheckedChange={(enabled) =>
                  setConsentError(
                    onConsentChange(enabled) ? "" : "无法保存偏好，匿名统计保持关闭。",
                  )
                }
              >
                允许匿名使用统计，帮助改进 KCQ
              </Checkbox>
              <p className="kcq-help-note">
                默认关闭。仅记录打开图表、研究成功或失败等步骤，不发送问题正文、商品、自选或账户信息。遵循浏览器的“请勿追踪”设置，可随时关闭。
              </p>
              {consentError && <p role="alert">{consentError}</p>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </UiLabelsProvider>
  );
}
