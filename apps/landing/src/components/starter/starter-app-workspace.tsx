"use client";

import { BrandMark } from "@nebutra/brand";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronUpDown,
  Command,
  Cross,
  FileText,
  GridSquare,
  Inbox,
  Plus,
  SettingsGear,
  ShieldCheck,
  SidebarLeft,
  SidebarRight,
  Sparkles,
} from "@nebutra/icons";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Button,
  CopyButton,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { MarketLocalePicker } from "@/components/ui/market-locale-picker";
import { Link } from "@/i18n/navigation";

type Surface = "workspace" | "inbox" | "matrix" | "settings";
type RunId = "renewal" | "dpa" | "latency";
type InspectorTab = "artifact" | "sources";
type InboxDecision = "pending" | "approved" | "dismissed";

interface CustomTurn {
  id: string;
  prompt: string;
  contextTags: string[];
  answer: string;
}

interface SourceExcerpt {
  index: number;
  file: string;
  location: string;
  quote: string;
}

interface RunSpec {
  id: RunId;
  titleKey: string;
  promptKey: string;
  contextTags: string[];
  duration: string;
  steps: Array<{ tool: string; latency: string }>;
  summaryKey: string;
  findingKeys: string[];
  artifactTitleKey: string;
  artifactBodyKey: string;
  sources: Array<{ index: number; file: string; location: string; quoteKey: string }>;
}

const RUNS: Record<RunId, RunSpec> = {
  renewal: {
    id: "renewal",
    titleKey: "runs.renewal.title",
    promptKey: "runs.renewal.prompt",
    contextTags: ["@Vault", "@Billing"],
    duration: "1.4s",
    steps: [
      { tool: "vault.search('enterprise_msa_2026')", latency: "320 ms" },
      { tool: "billing.seat_delta('northstar')", latency: "180 ms" },
      { tool: "citations.verify(3)", latency: "90 ms" },
    ],
    summaryKey: "runs.renewal.summary",
    findingKeys: ["runs.renewal.f1", "runs.renewal.f2", "runs.renewal.f3"],
    artifactTitleKey: "runs.renewal.artifactTitle",
    artifactBodyKey: "runs.renewal.artifactBody",
    sources: [
      {
        index: 1,
        file: "Northstar_MSA_2026.pdf",
        location: "§8.2 · p.14",
        quoteKey: "runs.renewal.s1",
      },
      {
        index: 2,
        file: "Northstar_OrderForm.pdf",
        location: "§3.1 · p.2",
        quoteKey: "runs.renewal.s2",
      },
      {
        index: 3,
        file: "Usage_Telemetry_Q4.csv",
        location: "row 118",
        quoteKey: "runs.renewal.s3",
      },
    ],
  },
  dpa: {
    id: "dpa",
    titleKey: "runs.dpa.title",
    promptKey: "runs.dpa.prompt",
    contextTags: ["@Vault"],
    duration: "1.9s",
    steps: [
      { tool: "vault.diff('eu_dpa_v3', 'kestrel_redline')", latency: "610 ms" },
      { tool: "policy.check('gdpr_art28')", latency: "240 ms" },
      { tool: "citations.verify(2)", latency: "110 ms" },
    ],
    summaryKey: "runs.dpa.summary",
    findingKeys: ["runs.dpa.f1", "runs.dpa.f2"],
    artifactTitleKey: "runs.dpa.artifactTitle",
    artifactBodyKey: "runs.dpa.artifactBody",
    sources: [
      {
        index: 1,
        file: "Kestrel_DPA_Redline.docx",
        location: "§5.4 · p.7",
        quoteKey: "runs.dpa.s1",
      },
      {
        index: 2,
        file: "Standard_SCC_Annex.pdf",
        location: "Annex II · p.3",
        quoteKey: "runs.dpa.s2",
      },
    ],
  },
  latency: {
    id: "latency",
    titleKey: "runs.latency.title",
    promptKey: "runs.latency.prompt",
    contextTags: ["@Logs", "@Billing"],
    duration: "1.1s",
    steps: [
      { tool: "traces.query('p95 > 400ms', '24h')", latency: "410 ms" },
      { tool: "git.blame('checkout/route.ts')", latency: "190 ms" },
      { tool: "citations.verify(2)", latency: "85 ms" },
    ],
    summaryKey: "runs.latency.summary",
    findingKeys: ["runs.latency.f1", "runs.latency.f2"],
    artifactTitleKey: "runs.latency.artifactTitle",
    artifactBodyKey: "runs.latency.artifactBody",
    sources: [
      {
        index: 1,
        file: "edge-gateway-ap-east.log",
        location: "14:22:09 UTC",
        quoteKey: "runs.latency.s1",
      },
      {
        index: 2,
        file: "apps/api/checkout.ts",
        location: "L84–L102",
        quoteKey: "runs.latency.s2",
      },
    ],
  },
};

interface InboxItem {
  id: string;
  agentKey: string;
  titleKey: string;
  metaKey: string;
  timeKey: string;
  beforeKey: string;
  afterKey: string;
  policyKey: string;
  severity: "amber-subtle" | "blue-subtle" | "green-subtle";
}

const INBOX_ITEMS: InboxItem[] = [
  {
    id: "refund",
    agentKey: "inbox.items.refund.agent",
    titleKey: "inbox.items.refund.title",
    metaKey: "inbox.items.refund.meta",
    timeKey: "inbox.items.refund.time",
    beforeKey: "inbox.items.refund.before",
    afterKey: "inbox.items.refund.after",
    policyKey: "inbox.items.refund.policy",
    severity: "amber-subtle",
  },
  {
    id: "clause",
    agentKey: "inbox.items.clause.agent",
    titleKey: "inbox.items.clause.title",
    metaKey: "inbox.items.clause.meta",
    timeKey: "inbox.items.clause.time",
    beforeKey: "inbox.items.clause.before",
    afterKey: "inbox.items.clause.after",
    policyKey: "inbox.items.clause.policy",
    severity: "amber-subtle",
  },
  {
    id: "webhook",
    agentKey: "inbox.items.webhook.agent",
    titleKey: "inbox.items.webhook.title",
    metaKey: "inbox.items.webhook.meta",
    timeKey: "inbox.items.webhook.time",
    beforeKey: "inbox.items.webhook.before",
    afterKey: "inbox.items.webhook.after",
    policyKey: "inbox.items.webhook.policy",
    severity: "blue-subtle",
  },
  {
    id: "pr",
    agentKey: "inbox.items.pr.agent",
    titleKey: "inbox.items.pr.title",
    metaKey: "inbox.items.pr.meta",
    timeKey: "inbox.items.pr.time",
    beforeKey: "inbox.items.pr.before",
    afterKey: "inbox.items.pr.after",
    policyKey: "inbox.items.pr.policy",
    severity: "green-subtle",
  },
];

interface MatrixRow {
  id: string;
  doc: string;
  value: string;
  noticeKey: string;
  capKey: string;
  riskKey: string;
  riskTone: "green-subtle" | "amber-subtle" | "red-subtle";
  citePage: string;
  citeQuoteKey: string;
}

const MATRIX_ROWS: MatrixRow[] = [
  {
    id: "northstar",
    doc: "Northstar_MSA_2026.pdf",
    value: "$148,000",
    noticeKey: "matrix.rows.northstar.notice",
    capKey: "matrix.rows.northstar.cap",
    riskKey: "matrix.rows.northstar.risk",
    riskTone: "amber-subtle",
    citePage: "§8.2 · p.14",
    citeQuoteKey: "matrix.rows.northstar.quote",
  },
  {
    id: "helios",
    doc: "Helios_Order_Form.pdf",
    value: "$64,800",
    noticeKey: "matrix.rows.helios.notice",
    capKey: "matrix.rows.helios.cap",
    riskKey: "matrix.rows.helios.risk",
    riskTone: "green-subtle",
    citePage: "§4.1 · p.3",
    citeQuoteKey: "matrix.rows.helios.quote",
  },
  {
    id: "kestrel",
    doc: "Kestrel_DPA_v3.docx",
    value: "$92,400",
    noticeKey: "matrix.rows.kestrel.notice",
    capKey: "matrix.rows.kestrel.cap",
    riskKey: "matrix.rows.kestrel.risk",
    riskTone: "red-subtle",
    citePage: "§5.4 · p.7",
    citeQuoteKey: "matrix.rows.kestrel.quote",
  },
  {
    id: "vanguard",
    doc: "Vanguard_Renewal.pdf",
    value: "$210,000",
    noticeKey: "matrix.rows.vanguard.notice",
    capKey: "matrix.rows.vanguard.cap",
    riskKey: "matrix.rows.vanguard.risk",
    riskTone: "green-subtle",
    citePage: "§2.3 · p.5",
    citeQuoteKey: "matrix.rows.vanguard.quote",
  },
];

const CONTEXT_CHIPS = ["@Vault", "@Billing", "@Logs"] as const;

/**
 * 2026 AI-Native SaaS App Shell for the starter / Acme demonstration site.
 *
 * Follows the single-layer recessed viewport pattern: a collapsible left rail
 * owns identity, command search, 3 core AI-native surfaces (Workspace split
 * pane, async HITL Inbox, Matrix extraction grid) and tucked-away Settings —
 * with zero redundant top marketing chrome.
 */
export function StarterAppWorkspace({ brandName }: { brandName: string }) {
  const t = useTranslations("site.appDemo") as unknown as (
    key: string,
    values?: Record<string, string | number>,
  ) => string;

  const [surface, setSurface] = useState<Surface>("workspace");
  const [wsTier, setWsTier] = useState<"core" | "enterprise">("core");
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [activeRunId, setActiveRunId] = useState<RunId>("renewal");
  const [freshThread, setFreshThread] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("artifact");
  const [highlightedSource, setHighlightedSource] = useState<number | null>(null);
  const [composerValue, setComposerValue] = useState("");
  const [selectedContexts, setSelectedContexts] = useState<string[]>(["@Vault", "@Billing"]);
  const [customTurns, setCustomTurns] = useState<CustomTurn[]>([]);

  const [selectedInboxId, setSelectedInboxId] = useState<string>(INBOX_ITEMS[0]?.id ?? "refund");
  const [decisions, setDecisions] = useState<Record<string, InboxDecision>>({});

  const [showRiskColumn, setShowRiskColumn] = useState(false);
  const [selectedMatrixRowId, setSelectedMatrixRowId] = useState<string>(
    MATRIX_ROWS[0]?.id ?? "northstar",
  );

  const activeRun = RUNS[activeRunId];
  const pendingCount = useMemo(
    () => INBOX_ITEMS.filter((item) => (decisions[item.id] ?? "pending") === "pending").length,
    [decisions],
  );

  const sources: SourceExcerpt[] = useMemo(
    () =>
      activeRun.sources.map((s) => ({
        index: s.index,
        file: s.file,
        location: s.location,
        quote: t(s.quoteKey),
      })),
    [activeRun, t],
  );

  const selectedInboxItem =
    INBOX_ITEMS.find((item) => item.id === selectedInboxId) ?? INBOX_ITEMS[0];
  const selectedMatrixRow =
    MATRIX_ROWS.find((row) => row.id === selectedMatrixRowId) ?? MATRIX_ROWS[0];

  const handleSelectRun = (id: RunId) => {
    setActiveRunId(id);
    setFreshThread(false);
    setCustomTurns([]);
    setHighlightedSource(null);
    setSurface("workspace");
  };

  const handleNewRun = () => {
    setFreshThread(true);
    setCustomTurns([]);
    setHighlightedSource(null);
    setSurface("workspace");
  };

  const toggleContext = (tag: string) => {
    setSelectedContexts((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const submitPrompt = (rawText?: string) => {
    const text = (rawText ?? composerValue).trim();
    if (!text) return;
    setFreshThread(false);
    setCustomTurns((prev) => [
      ...prev,
      {
        id: `turn-${Date.now()}`,
        prompt: text,
        contextTags: selectedContexts.length > 0 ? [...selectedContexts] : ["@Vault"],
        answer: t("workspace.generatedReply", { prompt: text }),
      },
    ]);
    setComposerValue("");
  };

  const focusCitation = (index: number) => {
    setInspectorOpen(true);
    setInspectorTab("sources");
    setHighlightedSource(index);
  };

  const decideInbox = (id: string, decision: InboxDecision) => {
    setDecisions((prev) => ({ ...prev, [id]: decision }));
    const nextPending = INBOX_ITEMS.find(
      (item) => item.id !== id && (decisions[item.id] ?? "pending") === "pending",
    );
    if (nextPending) setSelectedInboxId(nextPending.id);
  };

  const railNav: Array<{ id: Surface; label: string; icon: typeof Sparkles; badge?: number }> = [
    { id: "workspace", label: t("nav.workspace"), icon: Sparkles },
    { id: "inbox", label: t("nav.inbox"), icon: Inbox, badge: pendingCount },
    { id: "matrix", label: t("nav.matrix"), icon: GridSquare },
  ];

  const workspaceLabel =
    wsTier === "core" ? `${brandName} ${t("wsCore")}` : `${brandName} ${t("wsEnterprise")}`;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-muted/35 text-foreground lg:flex-row lg:gap-2 lg:p-2">
      {/* Compact mobile top bar (<lg only) */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 lg:hidden">
        <Link
          href="/"
          className="inline-flex min-w-0 items-center gap-2 text-foreground"
          aria-label={brandName}
        >
          <BrandMark size={18} />
          <span className="truncate text-sm font-medium">{brandName}</span>
        </Link>
        <div className="flex items-center gap-1">
          {railNav.map((item) => {
            const Icon = item.icon;
            const active = surface === item.id;
            return (
              <Button
                key={item.id}
                type="button"
                variant={active ? "secondary" : "ghost"}
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-xs"
                onClick={() => setSurface(item.id)}
              >
                <Icon size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{item.label}</span>
              </Button>
            );
          })}
          <Button
            type="button"
            variant={surface === "settings" ? "secondary" : "ghost"}
            size="icon"
            className="size-8"
            aria-label={t("nav.settings")}
            onClick={() => setSurface("settings")}
          >
            <SettingsGear size={15} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Left Recessed Navigation Rail (desktop) */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col justify-between py-1 transition-[width] duration-flow lg:flex",
          railCollapsed ? "w-14 items-center px-1" : "w-60 px-1",
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          {/* Rail Top: Workspace Switcher + Command Jump + Collapse */}
          <div
            className={cn(
              "flex items-center gap-1",
              railCollapsed ? "flex-col" : "justify-between",
            )}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={t("switchWorkspace")}
                  className={cn(
                    "h-9 gap-2 rounded-[var(--radius-md)] px-2 text-start",
                    railCollapsed ? "size-9 justify-center px-0" : "min-w-0 flex-1 justify-between",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-card text-foreground">
                      <BrandMark size={13} />
                    </span>
                    {!railCollapsed ? (
                      <span className="truncate text-sm font-medium text-foreground">
                        {workspaceLabel}
                      </span>
                    ) : null}
                  </span>
                  {!railCollapsed ? (
                    <ChevronUpDown
                      size={13}
                      aria-hidden="true"
                      className="shrink-0 text-muted-foreground"
                    />
                  ) : null}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                  {t("workspacesLabel")}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setWsTier("core")}
                  className="flex items-center justify-between"
                >
                  <span>
                    {brandName} {t("wsCore")}
                  </span>
                  <Check
                    size={14}
                    aria-hidden="true"
                    className={wsTier === "core" ? "opacity-100" : "opacity-0"}
                  />
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setWsTier("enterprise")}
                  className="flex items-center justify-between"
                >
                  <span>
                    {brandName} {t("wsEnterprise")}
                  </span>
                  <Check
                    size={14}
                    aria-hidden="true"
                    className={wsTier === "enterprise" ? "opacity-100" : "opacity-0"}
                  />
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link href="/" />} className="flex items-center gap-2">
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>{t("backToSite")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className={cn("flex items-center gap-0.5", railCollapsed ? "flex-col" : "")}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-foreground"
                    aria-label={t("quickJump")}
                  >
                    <Command size={14} aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-60">
                  <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                    {t("quickJump")}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleNewRun}>{t("newRun")}</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSurface("inbox")}>
                    {t("nav.inbox")} ({pendingCount})
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSurface("matrix")}>
                    {t("nav.matrix")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {(Object.keys(RUNS) as RunId[]).map((id) => (
                    <DropdownMenuItem key={id} onClick={() => handleSelectRun(id)}>
                      <span className="truncate">{t(RUNS[id].titleKey)}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                aria-label={t("toggleSidebar")}
                onClick={() => setRailCollapsed((prev) => !prev)}
              >
                <SidebarLeft size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Primary Action: New Run */}
          <Button
            type="button"
            variant="outline"
            size={railCollapsed ? "icon" : "sm"}
            onClick={handleNewRun}
            aria-label={t("newRun")}
            className={cn(
              "bg-card shadow-xs",
              railCollapsed ? "size-9" : "h-9 w-full justify-start gap-2 px-3 text-sm",
            )}
          >
            <Plus size={14} aria-hidden="true" />
            {!railCollapsed ? <span>{t("newRun")}</span> : null}
          </Button>

          {/* 3 Core AI-Native Work Surfaces */}
          <nav aria-label={t("navAria")} className="space-y-0.5">
            {railNav.map((item) => {
              const Icon = item.icon;
              const active = surface === item.id;
              return (
                <Button
                  key={item.id}
                  type="button"
                  variant="ghost"
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  onClick={() => setSurface(item.id)}
                  className={cn(
                    "h-9 font-medium transition-colors duration-micro",
                    railCollapsed ? "size-9 justify-center px-0" : "w-full justify-between px-2.5",
                    active
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon size={15} aria-hidden="true" className="shrink-0" />
                    {!railCollapsed ? <span className="truncate text-sm">{item.label}</span> : null}
                  </span>
                  {!railCollapsed && item.badge !== undefined && item.badge > 0 ? (
                    <Badge variant="outline" size="sm" className="tabular-nums">
                      {item.badge}
                    </Badge>
                  ) : null}
                </Button>
              );
            })}
          </nav>

          {/* Recent Agent Runs */}
          {!railCollapsed ? (
            <div className="mt-3 min-h-0 flex-1 overflow-y-auto border-t border-border/70 pt-3">
              <p className="px-2.5 pb-1.5 text-xs text-muted-foreground">{t("recentRuns")}</p>
              <div className="space-y-0.5">
                {(Object.keys(RUNS) as RunId[]).map((id) => {
                  const selected = surface === "workspace" && !freshThread && activeRunId === id;
                  return (
                    <Button
                      key={id}
                      type="button"
                      variant="ghost"
                      onClick={() => handleSelectRun(id)}
                      className={cn(
                        "h-8 w-full justify-start px-2.5 text-xs font-normal transition-colors duration-micro",
                        selected
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{t(RUNS[id].titleKey)}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1" />
          )}
        </div>

        {/* Bottom Rail Utility Footer — compact, zero clipped filler cards */}
        <div
          className={cn(
            "space-y-1 border-t border-border/70 pt-2",
            railCollapsed ? "flex flex-col items-center" : "",
          )}
        >
          <Button
            type="button"
            variant="ghost"
            aria-current={surface === "settings" ? "page" : undefined}
            aria-label={t("nav.settings")}
            onClick={() => setSurface("settings")}
            className={cn(
              "h-9 font-medium transition-colors duration-micro",
              railCollapsed ? "size-9 justify-center px-0" : "w-full justify-start gap-2.5 px-2.5",
              surface === "settings"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            <SettingsGear size={15} aria-hidden="true" className="shrink-0" />
            {!railCollapsed ? <span className="truncate text-sm">{t("nav.settings")}</span> : null}
          </Button>
          {!railCollapsed ? (
            <div className="flex items-center justify-between gap-1 px-1 pt-0.5">
              <MarketLocalePicker />
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs text-muted-foreground"
              >
                <Link href="/">{t("siteShort")}</Link>
              </Button>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Main Elevated Canvas */}
      <main
        id="main-content"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card lg:rounded-[var(--radius-xl)] lg:border lg:border-border lg:shadow-ambient-sm"
      >
        {/* Slim 44px Contextual Bar */}
        <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="truncate font-heading text-sm tracking-tight text-foreground">
              {surface === "workspace"
                ? freshThread
                  ? t("newRun")
                  : t(activeRun.titleKey)
                : surface === "inbox"
                  ? t("nav.inbox")
                  : surface === "matrix"
                    ? t("nav.matrix")
                    : t("nav.settings")}
            </h1>
            {surface === "workspace" && !freshThread ? (
              <Badge variant="outline" size="sm" className="hidden sm:inline-flex tabular-nums">
                {t("workspace.sourcesCount", { count: sources.length })}
              </Badge>
            ) : null}
            {surface === "inbox" ? (
              <Badge variant="outline" size="sm" className="tabular-nums">
                {t("inbox.pendingSummary", { count: pendingCount })}
              </Badge>
            ) : null}
            {surface === "matrix" ? (
              <Badge variant="outline" size="sm" className="tabular-nums">
                {t("matrix.meta", { rows: MATRIX_ROWS.length, cols: showRiskColumn ? 4 : 3 })}
              </Badge>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {surface === "workspace" && !freshThread ? (
              <Button
                type="button"
                variant={inspectorOpen ? "secondary" : "ghost"}
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => setInspectorOpen((prev) => !prev)}
              >
                <SidebarRight size={13} aria-hidden="true" />
                <span>{t("workspace.artifactToggle")}</span>
              </Button>
            ) : null}
            {surface === "matrix" ? (
              <Button
                type="button"
                variant={showRiskColumn ? "outline" : "ink"}
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => setShowRiskColumn((prev) => !prev)}
              >
                {showRiskColumn ? (
                  <Check size={13} aria-hidden="true" />
                ) : (
                  <Plus size={13} aria-hidden="true" />
                )}
                <span>{showRiskColumn ? t("matrix.columnAdded") : t("matrix.addColumn")}</span>
              </Button>
            ) : null}
          </div>
        </header>

        {/* SURFACE 1: WORKSPACE — Split-Pane Intent Thread + Artifact & Citation Inspector */}
        {surface === "workspace" ? (
          <div className="flex min-h-0 flex-1 overflow-hidden">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                {freshThread ? (
                  <div className="mx-auto flex h-full max-w-xl flex-col justify-center py-8">
                    <p className="font-heading text-2xl tracking-tight text-foreground">
                      {t("workspace.emptyTitle")}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t("workspace.emptySubtitle")}
                    </p>
                    <div className="mt-6 grid gap-2">
                      {(Object.keys(RUNS) as RunId[]).map((id) => (
                        <Button
                          key={id}
                          type="button"
                          variant="outline"
                          onClick={() => handleSelectRun(id)}
                          className="h-auto justify-between rounded-[var(--radius-lg)] px-4 py-3 text-start"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-foreground">
                              {t(RUNS[id].titleKey)}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                              {t(RUNS[id].promptKey)}
                            </span>
                          </span>
                          <ArrowUp
                            size={14}
                            aria-hidden="true"
                            className="shrink-0 rotate-45 text-muted-foreground"
                          />
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto max-w-2xl space-y-6 pb-8">
                    {/* User Prompt Turn */}
                    <div className="rounded-[var(--radius-lg)] border border-border bg-muted/30 px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeRun.contextTags.map((tag) => (
                          <Badge key={tag} variant="outline" size="sm" className="font-mono">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-foreground">
                        {t(activeRun.promptKey)}
                      </p>
                    </div>

                    {/* Collapsible Agent Execution Trace */}
                    <Accordion className="rounded-[var(--radius-lg)] border border-border px-3.5">
                      <AccordionItem value="trace" className="border-b-0">
                        <AccordionTrigger size="small" className="text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-2">
                            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                            <span>
                              {t("workspace.traceSummary", {
                                count: activeRun.steps.length,
                                duration: activeRun.duration,
                              })}
                            </span>
                          </span>
                        </AccordionTrigger>
                        <AccordionContent size="small">
                          <ul className="space-y-1.5 border-t border-border/70 pt-2.5 font-mono text-xs">
                            {activeRun.steps.map((step) => (
                              <li
                                key={step.tool}
                                className="flex items-center justify-between gap-3 text-muted-foreground"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <Check
                                    size={12}
                                    aria-hidden="true"
                                    className="shrink-0 text-foreground"
                                  />
                                  <span className="truncate text-foreground">{step.tool}</span>
                                </span>
                                <span className="shrink-0 tabular-nums">{step.latency}</span>
                              </li>
                            ))}
                          </ul>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>

                    {/* Grounded Agent Answer + Clickable Citations */}
                    <div className="space-y-4">
                      <p className="text-sm leading-relaxed text-foreground">
                        {t(activeRun.summaryKey)}
                      </p>
                      <ul className="space-y-2.5 text-sm leading-relaxed text-foreground/90">
                        {activeRun.findingKeys.map((key, idx) => {
                          const citeNum = idx + 1;
                          return (
                            <li key={key} className="flex items-start gap-2.5">
                              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-foreground/60" />
                              <span className="min-w-0 flex-1">
                                {t(key)}{" "}
                                {citeNum <= sources.length ? (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="tiny"
                                    onClick={() => focusCitation(citeNum)}
                                    className="ms-1 inline-flex h-5 min-w-5 px-1.5 font-mono text-xs tabular-nums"
                                  >
                                    {citeNum}
                                  </Button>
                                ) : null}
                              </span>
                            </li>
                          );
                        })}
                      </ul>

                      {/* Inline Actionable Artifact Card */}
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/25 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-card text-foreground">
                            <FileText size={15} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {t(activeRun.artifactTitleKey)}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {t("workspace.artifactReady")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => {
                              setInspectorOpen(true);
                              setInspectorTab("artifact");
                            }}
                          >
                            {t("workspace.openArtifact")}
                          </Button>
                          <Button
                            type="button"
                            variant="ink"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => setSurface("inbox")}
                          >
                            {t("workspace.reviewInInbox")}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Additional Interactive User Turns */}
                    {customTurns.map((turn) => (
                      <div key={turn.id} className="space-y-3 border-t border-border/70 pt-5">
                        <div className="rounded-[var(--radius-lg)] border border-border bg-muted/30 px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {turn.contextTags.map((tag) => (
                              <Badge key={tag} variant="outline" size="sm" className="font-mono">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                          <p className="mt-1.5 text-sm text-foreground">{turn.prompt}</p>
                        </div>
                        <p className="text-sm leading-relaxed text-foreground">{turn.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pinned Bottom Prompt Composer */}
              <div className="shrink-0 border-t border-border/70 bg-card px-4 py-3 sm:px-6">
                <form
                  className="mx-auto max-w-2xl rounded-[var(--radius-lg)] border border-border bg-muted/20 p-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    submitPrompt();
                  }}
                >
                  <Input
                    tone="bare"
                    value={composerValue}
                    onChange={(event) => setComposerValue(event.target.value)}
                    placeholder={t("workspace.composerPlaceholder")}
                    aria-label={t("workspace.composerPlaceholder")}
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex flex-wrap items-center gap-1">
                      {CONTEXT_CHIPS.map((tag) => {
                        const on = selectedContexts.includes(tag);
                        return (
                          <Button
                            key={tag}
                            type="button"
                            variant={on ? "secondary" : "ghost"}
                            size="tiny"
                            onClick={() => toggleContext(tag)}
                            className="h-6 rounded-full px-2 font-mono text-xs"
                          >
                            {tag}
                          </Button>
                        );
                      })}
                    </div>
                    <Button
                      type="submit"
                      variant="ink"
                      size="sm"
                      disabled={!composerValue.trim()}
                      aria-label={t("workspace.send")}
                      className="h-7 gap-1 rounded-full px-3 text-xs"
                    >
                      <span>{t("workspace.send")}</span>
                      <ArrowUp size={13} aria-hidden="true" />
                    </Button>
                  </div>
                </form>
              </div>
            </div>

            {/* Right Split Pane: Live Artifact & Source Verification */}
            {inspectorOpen && !freshThread ? (
              <aside className="hidden w-80 shrink-0 flex-col border-s border-border bg-muted/15 md:flex xl:w-96">
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant={inspectorTab === "artifact" ? "secondary" : "ghost"}
                      size="sm"
                      className="h-7 px-2.5 text-xs"
                      onClick={() => setInspectorTab("artifact")}
                    >
                      {t("workspace.tabArtifact")}
                    </Button>
                    <Button
                      type="button"
                      variant={inspectorTab === "sources" ? "secondary" : "ghost"}
                      size="sm"
                      className="h-7 px-2.5 text-xs tabular-nums"
                      onClick={() => setInspectorTab("sources")}
                    >
                      {t("workspace.tabSources")} ({sources.length})
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground"
                    aria-label={t("workspace.closeInspector")}
                    onClick={() => setInspectorOpen(false)}
                  >
                    <Cross size={13} aria-hidden="true" />
                  </Button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-16">
                  {inspectorTab === "artifact" ? (
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {t(activeRun.artifactTitleKey)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {workspaceLabel} · v1
                          </p>
                        </div>
                        <CopyButton
                          value={t(activeRun.artifactBodyKey)}
                          label={t("copy")}
                          copiedLabel={t("copied")}
                          variant="outline"
                          size="sm"
                          showToast={false}
                        />
                      </div>
                      <div className="rounded-[var(--radius-lg)] border border-border bg-card p-4 text-xs leading-relaxed whitespace-pre-line text-foreground/90">
                        {t(activeRun.artifactBodyKey)}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sources.map((src) => {
                        const active = highlightedSource === src.index;
                        return (
                          <div
                            key={src.index}
                            className={cn(
                              "rounded-[var(--radius-lg)] border p-3.5 transition-colors duration-micro",
                              active ? "border-primary bg-card" : "border-border bg-card/70",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex min-w-0 items-center gap-2">
                                <Badge
                                  variant="outline"
                                  size="sm"
                                  className="font-mono tabular-nums"
                                >
                                  {src.index}
                                </Badge>
                                <span className="truncate font-mono text-xs font-medium text-foreground">
                                  {src.file}
                                </span>
                              </span>
                              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                                {src.location}
                              </span>
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                              {src.quote}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </aside>
            ) : null}
          </div>
        ) : null}

        {/* SURFACE 2: INBOX — Asynchronous Agent Queue & HITL Diff Approval */}
        {surface === "inbox" && selectedInboxItem ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[19rem_minmax(0,1fr)]">
            <div className="min-h-0 overflow-y-auto border-b border-border md:border-e md:border-b-0">
              <ul className="divide-y divide-border">
                {INBOX_ITEMS.map((item) => {
                  const status = decisions[item.id] ?? "pending";
                  const selected = item.id === selectedInboxItem.id;
                  return (
                    <li key={item.id}>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setSelectedInboxId(item.id)}
                        className={cn(
                          "h-auto w-full flex-col items-start gap-1 rounded-none px-4 py-3.5 text-start transition-colors duration-micro",
                          selected ? "bg-muted/70" : "hover:bg-muted/40",
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground">{t(item.agentKey)}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {t(item.timeKey)}
                          </span>
                        </div>
                        <span className="line-clamp-1 w-full text-sm font-medium text-foreground">
                          {t(item.titleKey)}
                        </span>
                        <div className="mt-0.5 flex items-center gap-2">
                          <Badge
                            variant={
                              status === "approved"
                                ? "green-subtle"
                                : status === "dismissed"
                                  ? "gray-subtle"
                                  : item.severity
                            }
                            size="sm"
                          >
                            {t(`inbox.status.${status}`)}
                          </Badge>
                        </div>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="min-h-0 overflow-y-auto p-6 pb-20">
              <div className="mx-auto max-w-2xl space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">{t(selectedInboxItem.agentKey)}</p>
                    <h2 className="mt-1 font-heading text-xl tracking-tight text-foreground">
                      {t(selectedInboxItem.titleKey)}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t(selectedInboxItem.metaKey)}
                    </p>
                  </div>
                  <Badge variant="outline" size="sm">
                    <ShieldCheck size={12} aria-hidden="true" />
                    {t(selectedInboxItem.policyKey)}
                  </Badge>
                </div>

                {/* Staged Intent Before -> After Diff */}
                <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border">
                  <div className="border-b border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                    {t("inbox.diffHeader")}
                  </div>
                  <div className="divide-y divide-border font-mono text-xs">
                    <div className="bg-destructive/10 px-4 py-3 text-foreground">
                      <span className="me-2 text-destructive-strong">-</span>
                      {t(selectedInboxItem.beforeKey)}
                    </div>
                    <div className="bg-success/10 px-4 py-3 text-foreground">
                      <span className="me-2 text-success-strong">+</span>
                      {t(selectedInboxItem.afterKey)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    variant="ink"
                    size="sm"
                    disabled={(decisions[selectedInboxItem.id] ?? "pending") === "approved"}
                    onClick={() => decideInbox(selectedInboxItem.id, "approved")}
                  >
                    <Check size={14} aria-hidden="true" />
                    {(decisions[selectedInboxItem.id] ?? "pending") === "approved"
                      ? t("inbox.status.approved")
                      : t("inbox.approveAction")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={(decisions[selectedInboxItem.id] ?? "pending") === "dismissed"}
                    onClick={() => decideInbox(selectedInboxItem.id, "dismissed")}
                  >
                    {t("inbox.dismissAction")}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* SURFACE 3: MATRIX — Workflow-Native Extraction Grid */}
        {surface === "matrix" && selectedMatrixRow ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="sticky top-0 border-b border-border bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-medium">
                      {t("matrix.colDocument")}
                    </th>
                    <th className="px-4 py-2.5 text-start font-medium">{t("matrix.colValue")}</th>
                    <th className="px-4 py-2.5 text-start font-medium">{t("matrix.colNotice")}</th>
                    <th className="px-4 py-2.5 text-start font-medium">{t("matrix.colCap")}</th>
                    {showRiskColumn ? (
                      <th className="px-4 py-2.5 text-start font-medium">{t("matrix.colRisk")}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {MATRIX_ROWS.map((row) => {
                    const selected = row.id === selectedMatrixRow.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedMatrixRowId(row.id)}
                        className={cn(
                          "cursor-pointer transition-colors duration-micro",
                          selected ? "bg-muted/60" : "hover:bg-muted/30",
                        )}
                      >
                        <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                          {row.doc}
                        </td>
                        <td className="px-4 py-3 text-foreground tabular-nums">{row.value}</td>
                        <td className="px-4 py-3 text-muted-foreground">{t(row.noticeKey)}</td>
                        <td className="px-4 py-3 text-foreground">{t(row.capKey)}</td>
                        {showRiskColumn ? (
                          <td className="px-4 py-3">
                            <Badge variant={row.riskTone} size="sm">
                              {t(row.riskKey)}
                            </Badge>
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Grounded Source Verification Bar */}
            <div className="shrink-0 border-t border-border bg-muted/25 px-5 py-3.5 pb-16 lg:pb-14">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs">
                  <Badge variant="outline" size="sm" className="font-mono">
                    {selectedMatrixRow.citePage}
                  </Badge>
                  <span className="font-mono font-medium text-foreground">
                    {selectedMatrixRow.doc}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">{t("matrix.citationLabel")}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {t(selectedMatrixRow.citeQuoteKey)}
              </p>
            </div>
          </div>
        ) : null}

        {/* SURFACE 4: SETTINGS (Tucked away — Members, Billing, API Keys) */}
        {surface === "settings" ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-6 pb-20">
            <div className="mx-auto max-w-3xl">
              <Tabs defaultValue="members" variant="line">
                <TabsList aria-label={t("nav.settings")}>
                  <TabsTrigger value="members">{t("settings.tabs.members")}</TabsTrigger>
                  <TabsTrigger value="billing">{t("settings.tabs.billing")}</TabsTrigger>
                  <TabsTrigger value="keys">{t("settings.tabs.keys")}</TabsTrigger>
                </TabsList>

                <TabsContent value="members" className="pt-5">
                  <ul className="divide-y divide-border rounded-[var(--radius-lg)] border border-border text-sm">
                    {(["aria", "marcus", "sora"] as const).map((memberKey) => (
                      <li
                        key={memberKey}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {t(`settings.members.${memberKey}.name`)}
                          </p>
                          <p className="text-xs text-muted-foreground">{memberKey}@acme.example</p>
                        </div>
                        <Badge variant="outline" size="sm">
                          {t(`settings.members.${memberKey}.role`)}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </TabsContent>

                <TabsContent value="billing" className="space-y-4 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/25 p-4">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {workspaceLabel} · {wsTier === "core" ? t("planPro") : t("planBusiness")}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {t("settings.billingDesc")}
                      </p>
                    </div>
                    <p className="font-heading text-2xl tracking-tight text-foreground tabular-nums">
                      {wsTier === "core" ? "$288" : "$1,240"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border px-4 py-3 text-xs">
                    <span className="font-medium text-foreground">
                      {t("settings.paymentRails")}
                    </span>
                    <span className="text-muted-foreground">{t("settings.paymentRailsValue")}</span>
                  </div>
                </TabsContent>

                <TabsContent value="keys" className="pt-5">
                  <ul className="divide-y divide-border rounded-[var(--radius-lg)] border border-border">
                    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {t("settings.prodKey")}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {"sk_live_acme_9f2a••••7c14"}
                        </p>
                      </div>
                      <CopyButton
                        value="sk_live_acme_9f2a••••7c14"
                        label={t("copy")}
                        copiedLabel={t("copied")}
                        variant="outline"
                        size="sm"
                        showToast={false}
                      />
                    </li>
                  </ul>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
