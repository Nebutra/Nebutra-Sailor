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
import antigravityLogoUrl from "./assets/harnesses/antigravity.svg";
import claudeCodeLogoUrl from "./assets/harnesses/claude-code.svg";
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

type McpHarnessKind = "claude-code" | "chatgpt" | "antigravity" | "grok-build";

/** ChatGPT (unified OpenAI super-app consolidating Codex) official blossom mark. */
function ChatGPTMark() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      className="kcq-client-logo"
    >
      <path d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z" />
    </svg>
  );
}

/** Grok Build (rebranded from Cursor following xAI acquisition) retains the classic cube mark. */
function GrokBuildMark() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      className="kcq-client-logo"
    >
      <path d="M22.106 5.68L12.5.135a.998.998 0 00-.998 0L1.893 5.68a.84.84 0 00-.419.726v11.186c0 .3.16.577.42.727l9.607 5.547a.999.999 0 00.998 0l9.608-5.547a.84.84 0 00.42-.727V6.407a.84.84 0 00-.42-.726zm-.603 1.176L12.228 22.92c-.063.108-.228.064-.228-.061V12.34a.59.59 0 00-.295-.51l-9.11-5.26c-.107-.062-.063-.228.062-.228h18.55c.264 0 .428.286.296.514z" />
    </svg>
  );
}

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
  const [mcpClient, setMcpClient] = useState<McpHarnessKind>("claude-code");
  const [mcpBusy, setMcpBusy] = useState(false);
  const [mcpProbeOutput, setMcpProbeOutput] = useState("");

  const origin =
    typeof window !== "undefined" ? window.location.origin : `https://${brand.domains.landing}`;
  const mcpEndpoint = `${origin}/mcp`;
  const effectiveSymbol = activeSymbol.trim() || "600519";
  const shareSuperchartUrl = `${origin}/app?symbol=${encodeURIComponent(effectiveSymbol)}&period=D&indicators=BOLL,MACD,RSI`;

  const mcpSnippet =
    mcpClient === "claude-code"
      ? `claude mcp add --transport http kcq-superchart ${mcpEndpoint}`
      : mcpClient === "chatgpt"
        ? `# ChatGPT Connectors (Streamable HTTP MCP)\n${mcpEndpoint}\n\n# CLI 快捷注册\ncodex mcp add kcq-superchart --url ${mcpEndpoint}`
        : mcpClient === "antigravity"
          ? JSON.stringify(
              {
                mcpServers: {
                  "kcq-superchart": {
                    serverUrl: mcpEndpoint,
                  },
                },
              },
              null,
              2,
            )
          : JSON.stringify(
              {
                mcpServers: {
                  "kcq-superchart": {
                    url: mcpEndpoint,
                  },
                },
              },
              null,
              2,
            );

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
      desc: "通过标准 Streamable HTTP MCP 协议，让 Claude Code、ChatGPT、Antigravity 或 Grok Build 直接读取行情并操控图表。",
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
              <fieldset className="kcq-dialog-row" aria-label="Agent Harness 选择">
                <Button
                  size="sm"
                  variant={mcpClient === "claude-code" ? "default" : "outline"}
                  onClick={() => setMcpClient("claude-code")}
                >
                  <img
                    className="kcq-client-logo"
                    src={claudeCodeLogoUrl}
                    width={15}
                    height={15}
                    alt=""
                    aria-hidden="true"
                  />
                  <span>Claude Code</span>
                </Button>
                <Button
                  size="sm"
                  variant={mcpClient === "chatgpt" ? "default" : "outline"}
                  onClick={() => setMcpClient("chatgpt")}
                >
                  <ChatGPTMark />
                  <span>ChatGPT</span>
                </Button>
                <Button
                  size="sm"
                  variant={mcpClient === "antigravity" ? "default" : "outline"}
                  onClick={() => setMcpClient("antigravity")}
                >
                  <img
                    className="kcq-client-logo"
                    src={antigravityLogoUrl}
                    width={15}
                    height={15}
                    alt=""
                    aria-hidden="true"
                  />
                  <span>Antigravity</span>
                </Button>
                <Button
                  size="sm"
                  variant={mcpClient === "grok-build" ? "default" : "outline"}
                  onClick={() => setMcpClient("grok-build")}
                >
                  <GrokBuildMark />
                  <span>Grok Build</span>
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
                  <strong>kcq_search_symbols</strong>
                  <span>跨市场代码检索</span>
                </li>
                <li>
                  <strong>kcq_get_market_snapshot</strong>
                  <span>K 线与指标快照</span>
                </li>
                <li>
                  <strong>kcq_open_superchart</strong>
                  <span>生成看盘深链</span>
                </li>
                <li>
                  <strong>kcq_create_cloud_alert</strong>
                  <span>24h 云端价格盯盘</span>
                </li>
              </ul>

              {mcpProbeOutput && <pre className="kcq-code-block">{mcpProbeOutput}</pre>}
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
