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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  TooltipProvider,
  UiLabelsProvider,
} from "@nebutra/ui/primitives/canonical";
import { useState } from "react";
import { buildFeedbackUrl, type FeedbackDiagnostics, type HelpSection } from "./workbench-support";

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

type McpFormatTab = "json" | "cli";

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

  // MCP universal protocol format state
  const [mcpTab, setMcpTab] = useState<McpFormatTab>("json");
  const [mcpBusy, setMcpBusy] = useState(false);
  const [mcpProbeOutput, setMcpProbeOutput] = useState("");

  const origin =
    typeof window !== "undefined" ? window.location.origin : `https://${brand.domains.landing}`;
  const mcpEndpoint = `${origin}/mcp`;
  const effectiveSymbol = activeSymbol.trim() || "600519";

  const mcpJsonSnippet = JSON.stringify(
    {
      mcpServers: {
        kcq: {
          type: "http",
          url: mcpEndpoint,
        },
      },
    },
    null,
    2,
  );

  const mcpCliSnippet = `# 原生 HTTP 注册（支持远程 MCP 的 CLI Harness）\nmcp add --transport http kcq ${mcpEndpoint}\n\n# 或通过标准 stdio 桥接器接入任意桌面端\nnpx -y mcp-remote ${mcpEndpoint}`;

  const activeSnippet = mcpTab === "json" ? mcpJsonSnippet : mcpCliSnippet;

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
      desc: "标准 Streamable HTTP MCP 服务端，粘贴地址或通用配置即可接入任意 AI Harness 与开发工具。",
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
      <TooltipProvider>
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
                <div className="kcq-copy-field">
                  <code className="kcq-copy-field__value">{syncKey}</code>
                  <CopyButton
                    value={syncKey}
                    label="复制同步码"
                    copiedLabel="已复制"
                    showToast={false}
                    size="sm"
                  />
                </div>
                {onPushCloud && (
                  <div className="kcq-dialog-row">
                    <Button size="sm" disabled={syncBusy} onClick={() => void handlePushSync()}>
                      {syncBusy ? "同步中…" : "立即备份到云端"}
                    </Button>
                  </div>
                )}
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
                <div className="kcq-copy-field">
                  <code className="kcq-copy-field__value">{mcpEndpoint}</code>
                  <CopyButton
                    value={mcpEndpoint}
                    iconType="link"
                    label="复制地址"
                    copiedLabel="已复制"
                    showToast={false}
                    size="sm"
                  />
                </div>

                <section className="kcq-snippet-card" aria-label="MCP 接入配置">
                  <Tabs
                    value={mcpTab}
                    onValueChange={(val) => setMcpTab(val as McpFormatTab)}
                    size="sm"
                  >
                    <div className="kcq-snippet-card__head">
                      <TabsList>
                        <TabsTrigger value="json">mcp.json</TabsTrigger>
                        <TabsTrigger value="cli">CLI / stdio</TabsTrigger>
                      </TabsList>
                      <CopyButton
                        value={activeSnippet}
                        label="复制"
                        copiedLabel="已复制"
                        showToast={false}
                        size="sm"
                      />
                    </div>
                    <TabsContent value="json">
                      <pre className="kcq-snippet-card__pre">
                        <code>{mcpJsonSnippet}</code>
                      </pre>
                    </TabsContent>
                    <TabsContent value="cli">
                      <pre className="kcq-snippet-card__pre">
                        <code>{mcpCliSnippet}</code>
                      </pre>
                    </TabsContent>
                  </Tabs>
                </section>

                <div className="kcq-mcp-footer">
                  <div className="kcq-mcp-tools-inline">
                    工具：<code>kcq_search_symbols</code> · <code>kcq_get_market_snapshot</code> ·{" "}
                    <code>kcq_open_superchart</code> · <code>kcq_create_cloud_alert</code>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={mcpBusy}
                    onClick={() => void runMcpProbe()}
                  >
                    {mcpBusy ? "请求中…" : `实测 ${effectiveSymbol} 快照`}
                  </Button>
                </div>

                {mcpProbeOutput && <pre className="kcq-snippet-card__pre">{mcpProbeOutput}</pre>}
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
                    <p>
                      点击右侧展开按钮，选择趋势或指标提问模板，再编辑问题。已有对话可新建会话。
                    </p>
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
      </TooltipProvider>
    </UiLabelsProvider>
  );
}
