"use client";

import { BrandMark } from "@nebutra/brand";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  CreditCard,
  FileText,
  GridSquare,
  Inbox,
  Key,
  Menu,
  Plus,
  RotateCounterClockwise,
  SettingsGear,
  ShieldCheck,
  SidebarLeft,
  SidebarRight,
  Sparkles,
  Users,
} from "@nebutra/icons";
import { SidebarLogoPlate, SidebarSearchButton, SidebarWorkspacePlate } from "@nebutra/ui/patterns";
import {
  Badge,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CopyButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { MarketLocalePicker } from "@/components/ui/market-locale-picker";
import { Link } from "@/i18n/navigation";

type Surface = "workspace" | "inbox" | "matrix";
type RunId = "renewal" | "dpa" | "latency";
type InspectorTab = "artifact" | "sources";
type InboxDecision = "pending" | "approved" | "dismissed";
type InboxFilter = "pending" | "resolved";
type SettingsTab = "members" | "billing" | "keys";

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
  metaALabelKey: string;
  metaAValue: string;
  metaBLabelKey: string;
  metaBValueKey: string;
  metaCLabelKey: string;
  metaCValueKey?: string;
  metaCStaticValue?: string;
  actionsTitleKey: string;
  actionKeys: string[];
  followUpKeys: string[];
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
    metaALabelKey: "runs.renewal.metaALabel",
    metaAValue: "Northstar Labs",
    metaBLabelKey: "runs.renewal.metaBLabel",
    metaBValueKey: "runs.renewal.metaBValue",
    metaCLabelKey: "runs.renewal.metaCLabel",
    metaCValueKey: "runs.renewal.metaCValue",
    actionsTitleKey: "runs.renewal.actionsTitle",
    actionKeys: ["runs.renewal.a1", "runs.renewal.a2", "runs.renewal.a3"],
    followUpKeys: ["runs.renewal.q1", "runs.renewal.q2"],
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
    metaALabelKey: "runs.dpa.metaALabel",
    metaAValue: "Kestrel Systems",
    metaBLabelKey: "runs.dpa.metaBLabel",
    metaBValueKey: "runs.dpa.metaBValue",
    metaCLabelKey: "runs.dpa.metaCLabel",
    metaCValueKey: "runs.dpa.metaCValue",
    actionsTitleKey: "runs.dpa.actionsTitle",
    actionKeys: ["runs.dpa.a1", "runs.dpa.a2", "runs.dpa.a3"],
    followUpKeys: ["runs.dpa.q1", "runs.dpa.q2"],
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
    metaALabelKey: "runs.latency.metaALabel",
    metaAValue: "ap-east-1",
    metaBLabelKey: "runs.latency.metaBLabel",
    metaBValueKey: "runs.latency.metaBValue",
    metaCLabelKey: "runs.latency.metaCLabel",
    metaCStaticValue: "POST /v1/checkout",
    actionsTitleKey: "runs.latency.actionsTitle",
    actionKeys: ["runs.latency.a1", "runs.latency.a2", "runs.latency.a3"],
    followUpKeys: ["runs.latency.q1", "runs.latency.q2"],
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
  triggerKey: string;
  targetKey: string;
  beforeKey: string;
  afterKey: string;
  policyKey: string;
}

const INBOX_ITEMS: InboxItem[] = [
  {
    id: "refund",
    agentKey: "inbox.items.refund.agent",
    titleKey: "inbox.items.refund.title",
    metaKey: "inbox.items.refund.meta",
    timeKey: "inbox.items.refund.time",
    triggerKey: "inbox.items.refund.trigger",
    targetKey: "inbox.items.refund.target",
    beforeKey: "inbox.items.refund.before",
    afterKey: "inbox.items.refund.after",
    policyKey: "inbox.items.refund.policy",
  },
  {
    id: "clause",
    agentKey: "inbox.items.clause.agent",
    titleKey: "inbox.items.clause.title",
    metaKey: "inbox.items.clause.meta",
    timeKey: "inbox.items.clause.time",
    triggerKey: "inbox.items.clause.trigger",
    targetKey: "inbox.items.clause.target",
    beforeKey: "inbox.items.clause.before",
    afterKey: "inbox.items.clause.after",
    policyKey: "inbox.items.clause.policy",
  },
  {
    id: "webhook",
    agentKey: "inbox.items.webhook.agent",
    titleKey: "inbox.items.webhook.title",
    metaKey: "inbox.items.webhook.meta",
    timeKey: "inbox.items.webhook.time",
    triggerKey: "inbox.items.webhook.trigger",
    targetKey: "inbox.items.webhook.target",
    beforeKey: "inbox.items.webhook.before",
    afterKey: "inbox.items.webhook.after",
    policyKey: "inbox.items.webhook.policy",
  },
  {
    id: "pr",
    agentKey: "inbox.items.pr.agent",
    titleKey: "inbox.items.pr.title",
    metaKey: "inbox.items.pr.meta",
    timeKey: "inbox.items.pr.time",
    triggerKey: "inbox.items.pr.trigger",
    targetKey: "inbox.items.pr.target",
    beforeKey: "inbox.items.pr.before",
    afterKey: "inbox.items.pr.after",
    policyKey: "inbox.items.pr.policy",
  },
];

interface MatrixRow {
  id: string;
  runId: RunId;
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
    runId: "renewal",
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
    runId: "renewal",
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
    runId: "dpa",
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
    runId: "renewal",
    doc: "Vanguard_Renewal.pdf",
    value: "$210,000",
    noticeKey: "matrix.rows.vanguard.notice",
    capKey: "matrix.rows.vanguard.cap",
    riskKey: "matrix.rows.vanguard.risk",
    riskTone: "green-subtle",
    citePage: "§2.3 · p.5",
    citeQuoteKey: "matrix.rows.vanguard.quote",
  },
  {
    id: "meridian",
    runId: "dpa",
    doc: "Meridian_Cloud_DPA.pdf",
    value: "$184,000",
    noticeKey: "matrix.rows.meridian.notice",
    capKey: "matrix.rows.meridian.cap",
    riskKey: "matrix.rows.meridian.risk",
    riskTone: "green-subtle",
    citePage: "§6.1 · p.9",
    citeQuoteKey: "matrix.rows.meridian.quote",
  },
  {
    id: "solstice",
    runId: "renewal",
    doc: "Solstice_Order_2026.pdf",
    value: "$312,000",
    noticeKey: "matrix.rows.solstice.notice",
    capKey: "matrix.rows.solstice.cap",
    riskKey: "matrix.rows.solstice.risk",
    riskTone: "amber-subtle",
    citePage: "§9.3 · p.18",
    citeQuoteKey: "matrix.rows.solstice.quote",
  },
];

const CONTEXT_CHIPS = ["@Vault", "@Billing", "@Logs"] as const;
const DEMO_SECRET_MASK = "sk_live_acme_9f2a••••7c14";

const MEMBER_ROWS = [
  { key: "aria", initials: "AC", email: "aria@acme.example" },
  { key: "marcus", initials: "MV", email: "marcus@acme.example" },
  { key: "sora", initials: "ST", email: "sora@acme.example" },
] as const;

/**
 * 2026 AI-Native SaaS App Shell for the starter / Acme demonstration site.
 *
 * Recessed single-layer viewport with 0-width sidebar collapse (no icon totem
 * pole), canonical `SidebarWorkspacePlate` + `CommandDialog` (`⌘K`), de-boxed
 * Workspace thread + deliverable split pane (and mobile Sheet), Linear-style
 * Inbox triage, 6-contract hairline Matrix grid, and a focused Settings Dialog.
 */
export function StarterAppWorkspace({ brandName }: { brandName: string }) {
  const t = useTranslations("site.appDemo") as unknown as (
    key: string,
    values?: Record<string, string | number>,
  ) => string;

  const [surface, setSurface] = useState<Surface>("workspace");
  const [wsTier, setWsTier] = useState<"core" | "enterprise">("core");
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("members");
  const [invitedExtra, setInvitedExtra] = useState(false);

  const [activeRunId, setActiveRunId] = useState<RunId>("renewal");
  const [freshThread, setFreshThread] = useState(false);
  const [traceOpen, setTraceOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("artifact");
  const [highlightedSource, setHighlightedSource] = useState<number | null>(null);
  const [composerValue, setComposerValue] = useState("");
  const [selectedContexts, setSelectedContexts] = useState<string[]>(["@Vault", "@Billing"]);
  const [customTurns, setCustomTurns] = useState<CustomTurn[]>([]);

  const [inboxFilter, setInboxFilter] = useState<InboxFilter>("pending");
  const [selectedInboxId, setSelectedInboxId] = useState<string>(INBOX_ITEMS[0]?.id ?? "refund");
  const [decisions, setDecisions] = useState<Record<string, InboxDecision>>({});

  const [showRiskColumn, setShowRiskColumn] = useState(false);
  const [selectedMatrixRowId, setSelectedMatrixRowId] = useState<string>(
    MATRIX_ROWS[0]?.id ?? "northstar",
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeRun = RUNS[activeRunId];
  const pendingItems = useMemo(
    () => INBOX_ITEMS.filter((item) => (decisions[item.id] ?? "pending") === "pending"),
    [decisions],
  );
  const resolvedItems = useMemo(
    () => INBOX_ITEMS.filter((item) => (decisions[item.id] ?? "pending") !== "pending"),
    [decisions],
  );
  const visibleInboxItems = inboxFilter === "pending" ? pendingItems : resolvedItems;
  const pendingCount = pendingItems.length;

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
    visibleInboxItems.find((item) => item.id === selectedInboxId) ?? visibleInboxItems[0] ?? null;
  const selectedMatrixRow =
    MATRIX_ROWS.find((row) => row.id === selectedMatrixRowId) ?? MATRIX_ROWS[0];

  const workspaceLabel = `${brandName} ${wsTier === "core" ? t("wsCore") : t("wsEnterprise")}`;
  const planBadge = wsTier === "core" ? t("planPro") : t("planBusiness");

  const handleSelectRun = (id: RunId) => {
    setActiveRunId(id);
    setFreshThread(false);
    setTraceOpen(false);
    setCustomTurns([]);
    setHighlightedSource(null);
    setSurface("workspace");
    setMobileNavOpen(false);
  };

  const handleNewRun = () => {
    setFreshThread(true);
    setTraceOpen(false);
    setCustomTurns([]);
    setHighlightedSource(null);
    setSurface("workspace");
    setMobileNavOpen(false);
  };

  const openSettings = (tab: SettingsTab = "members") => {
    setSettingsTab(tab);
    setSettingsOpen(true);
    setMobileNavOpen(false);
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
    setInspectorTab("sources");
    setHighlightedSource(index);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileInspectorOpen(true);
    } else {
      setInspectorOpen(true);
    }
  };

  const openDeliverable = () => {
    setInspectorTab("artifact");
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileInspectorOpen(true);
    } else {
      setInspectorOpen(true);
    }
  };

  const decideInbox = (id: string, next: InboxDecision) => {
    setDecisions((prev) => {
      const updated = { ...prev, [id]: next };
      const nextPending = INBOX_ITEMS.find(
        (item) => item.id !== id && (updated[item.id] ?? "pending") === "pending",
      );
      if (nextPending) {
        setSelectedInboxId(nextPending.id);
      }
      return updated;
    });
  };

  const railNav: Array<{
    id: Surface;
    label: string;
    icon: typeof Sparkles;
    badge?: number;
  }> = [
    { id: "workspace", label: t("nav.workspace"), icon: Sparkles },
    { id: "inbox", label: t("nav.inbox"), icon: Inbox, badge: pendingCount },
    { id: "matrix", label: t("nav.matrix"), icon: GridSquare },
  ];

  const renderInspectorBody = (inSheet = false) => (
    <>
      <div
        className={cn(
          "flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border ps-3",
          inSheet ? "pe-11" : "pe-3",
        )}
      >
        <div className="inline-flex items-center rounded-[var(--radius-md)] bg-muted/80 p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="tiny"
            className={cn(
              "h-6 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium",
              inspectorTab === "artifact"
                ? "bg-background text-foreground shadow-2xs hover:bg-background"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setInspectorTab("artifact")}
          >
            {t("workspace.tabArtifact")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="tiny"
            className={cn(
              "h-6 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium tabular-nums",
              inspectorTab === "sources"
                ? "bg-background text-foreground shadow-2xs hover:bg-background"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setInspectorTab("sources")}
          >
            {t("workspace.tabSources")} ({sources.length})
          </Button>
        </div>
        <div className="flex items-center gap-1">
          {inspectorTab === "artifact" ? (
            <CopyButton
              value={t(activeRun.artifactBodyKey)}
              label={t("copy")}
              copiedLabel={t("copied")}
              variant="ghost"
              size="sm"
              showToast={false}
            />
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden size-7 text-muted-foreground hover:text-foreground md:inline-flex"
            aria-label={t("workspace.closeInspector")}
            onClick={() => setInspectorOpen(false)}
          >
            <SidebarRight size={14} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5 lg:pb-16">
        {inspectorTab === "artifact" ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-medium text-foreground">
                  {t(activeRun.artifactTitleKey)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{workspaceLabel} · v1</p>
              </div>
              <Badge variant="green-subtle" size="sm" className="shrink-0">
                {t("workspace.verifiedLabel")}
              </Badge>
            </div>

            <dl className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border/80 bg-card text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-3 py-2.5">
                <dt className="truncate text-muted-foreground">{t(activeRun.metaALabelKey)}</dt>
                <dd className="mt-1 truncate font-medium text-foreground">
                  {activeRun.metaAValue}
                </dd>
              </div>
              <div className="px-3 py-2.5">
                <dt className="truncate text-muted-foreground">{t(activeRun.metaBLabelKey)}</dt>
                <dd className="mt-1 truncate font-mono font-medium text-foreground tabular-nums">
                  {t(activeRun.metaBValueKey)}
                </dd>
              </div>
              <div className="px-3 py-2.5">
                <dt className="truncate text-muted-foreground">{t(activeRun.metaCLabelKey)}</dt>
                <dd className="mt-1 truncate font-medium text-foreground">
                  {activeRun.metaCValueKey
                    ? t(activeRun.metaCValueKey)
                    : activeRun.metaCStaticValue}
                </dd>
              </div>
            </dl>

            <div className="space-y-3 border-t border-border/70 pt-4">
              <p className="text-xs font-medium text-muted-foreground">
                {t(activeRun.actionsTitleKey)}
              </p>
              <ol className="space-y-3">
                {activeRun.actionKeys.map((aKey, idx) => (
                  <li key={aKey} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                      {`0${idx + 1}`}
                    </span>
                    <span className="leading-relaxed text-foreground/90">{t(aKey)}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border-t border-border/70 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setInspectorTab("sources")}
                className="h-7 gap-1.5 px-0 text-xs text-muted-foreground hover:bg-transparent hover:text-foreground"
              >
                <span>{t("workspace.viewSourcesLink", { count: sources.length })}</span>
                <ArrowRight size={12} aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sources.map((src) => {
              const active = highlightedSource === src.index;
              return (
                <div
                  key={src.index}
                  className={cn(
                    "rounded-[var(--radius-md)] border p-3 transition-colors duration-micro",
                    active
                      ? "border-foreground/40 bg-card shadow-2xs"
                      : "border-border/80 bg-card/70",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-[var(--radius-xs)] bg-muted px-1 font-mono text-xs tabular-nums text-foreground">
                        {src.index}
                      </span>
                      <span className="truncate font-mono text-xs font-medium text-foreground">
                        {src.file}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">
                      {src.location}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {src.quote}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );

  const renderRailContent = (inSheet = false) => (
    <div className="flex h-full w-full flex-col justify-between gap-3">
      <div className="flex min-h-0 flex-1 flex-col gap-2.5">
        {/* Row 1: Canonical Workspace Plate + single quiet collapse icon */}
        <div className={cn("flex items-center gap-1", inSheet ? "pe-9" : "")}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarWorkspacePlate
                name={workspaceLabel}
                logo={<BrandMark size={13} />}
                aria-label={t("switchWorkspace")}
                className="min-w-0 flex-1"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={6} className="w-60">
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                {t("workspacesLabel")}
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => setWsTier("core")}
                className="flex items-center justify-between gap-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <SidebarLogoPlate name={`${brandName} ${t("wsCore")}`} size="sm" />
                  <span className="truncate">
                    {brandName} {t("wsCore")}
                  </span>
                </span>
                <Check
                  size={14}
                  aria-hidden="true"
                  className={wsTier === "core" ? "opacity-100" : "opacity-0"}
                />
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setWsTier("enterprise")}
                className="flex items-center justify-between gap-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <SidebarLogoPlate name={`${brandName} ${t("wsEnterprise")}`} size="sm" />
                  <span className="truncate">
                    {brandName} {t("wsEnterprise")}
                  </span>
                </span>
                <Check
                  size={14}
                  aria-hidden="true"
                  className={wsTier === "enterprise" ? "opacity-100" : "opacity-0"}
                />
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => openSettings("members")}
                className="flex items-center gap-2"
              >
                <SettingsGear size={14} aria-hidden="true" />
                <span>{t("workspaceSettings")}</span>
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/" />} className="flex items-center gap-2">
                <ArrowLeft size={14} aria-hidden="true" />
                <span>{t("backToSite")}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {!inSheet ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label={t("collapseSidebar")}
                  onClick={() => setRailCollapsed(true)}
                >
                  <SidebarLeft size={14} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{t("collapseSidebar")}</TooltipContent>
            </Tooltip>
          ) : null}
        </div>

        {/* Row 2: Real ⌘K Command Bar Trigger */}
        <SidebarSearchButton
          label={t("searchPlaceholder")}
          onClick={() => {
            setMobileNavOpen(false);
            setCommandOpen(true);
          }}
        />

        {/* Row 3: 3 Calm Core AI Surfaces */}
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
                onClick={() => {
                  setSurface(item.id);
                  setMobileNavOpen(false);
                }}
                className={cn(
                  "h-8 w-full justify-between rounded-[var(--radius-md)] px-2.5 text-sm font-medium transition-colors duration-micro",
                  active
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon size={15} aria-hidden="true" className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 ? (
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </Button>
            );
          })}
        </nav>

        {/* Row 4: Recent Threads + Inline New Thread Action */}
        <div className="mt-1 min-h-0 flex-1 overflow-y-auto pt-2">
          <div className="flex items-center justify-between px-2.5 pb-1">
            <span className="text-xs font-medium text-muted-foreground">{t("recentRuns")}</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-muted-foreground hover:text-foreground"
                  aria-label={t("newRun")}
                  onClick={handleNewRun}
                >
                  <Plus size={13} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">{t("newRun")}</TooltipContent>
            </Tooltip>
          </div>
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
                    "h-8 w-full justify-start rounded-[var(--radius-md)] px-2.5 text-xs font-normal transition-colors duration-micro",
                    selected
                      ? "bg-muted/80 text-foreground"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                  )}
                >
                  <span className="truncate">{t(RUNS[id].titleKey)}</span>
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Footer: Single Quiet Account/Settings Trigger + Locale */}
      <div className="flex items-center justify-between gap-1 pt-1">
        <Button
          type="button"
          variant="ghost"
          onClick={() => openSettings("members")}
          className="h-8 min-w-0 flex-1 justify-start gap-2 rounded-[var(--radius-md)] px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-medium text-foreground">
            {"AC"}
          </span>
          <span className="truncate font-medium text-foreground">
            {t("settings.members.aria.name")}
          </span>
        </Button>
        <MarketLocalePicker />
      </div>
    </div>
  );

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-dvh w-full overflow-hidden bg-muted/65 text-foreground lg:p-1.5">
        {/* Desktop Collapsible Rail — collapses cleanly to 0px (zero icon totem pole!) */}
        <aside
          aria-label={t("navAria")}
          aria-hidden={railCollapsed || undefined}
          className={cn(
            "hidden shrink-0 overflow-hidden transition-[width] duration-flow ease-out lg:block",
            railCollapsed ? "w-0" : "w-56",
          )}
        >
          <div className="h-full w-56 pe-1.5 ps-1 py-1">{renderRailContent(false)}</div>
        </aside>

        {/* Mobile Navigation Drawer (< lg) */}
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="left" className="w-72 p-3">
            <SheetHeader className="sr-only">
              <SheetTitle>{workspaceLabel}</SheetTitle>
            </SheetHeader>
            {renderRailContent(true)}
          </SheetContent>
        </Sheet>

        {/* Mobile Deliverable & Sources Drawer (< md) */}
        <Sheet open={mobileInspectorOpen} onOpenChange={setMobileInspectorOpen}>
          <SheetContent side="right" className="flex w-full max-w-md flex-col p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>{t("workspace.tabArtifact")}</SheetTitle>
            </SheetHeader>
            {renderInspectorBody(true)}
          </SheetContent>
        </Sheet>

        {/* Main Elevated Canvas */}
        <main
          id="main-content"
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card lg:rounded-[var(--radius-xl)] lg:border lg:border-border lg:shadow-ambient-sm"
        >
          {/* Single 44px Contextual Bar (shared across mobile & desktop) */}
          <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-1.5">
              {/* Mobile hamburger */}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 shrink-0 text-muted-foreground hover:text-foreground lg:hidden"
                aria-label={t("openMenu")}
                onClick={() => setMobileNavOpen(true)}
              >
                <Menu size={15} aria-hidden="true" />
              </Button>

              {/* Desktop expand + new thread controls when rail is collapsed */}
              {railCollapsed ? (
                <div className="hidden items-center gap-0.5 pe-1 lg:flex">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        aria-label={t("expandSidebar")}
                        onClick={() => setRailCollapsed(false)}
                      >
                        <SidebarLeft size={14} aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">{t("expandSidebar")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        aria-label={t("newRun")}
                        onClick={handleNewRun}
                      >
                        <Plus size={14} aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">{t("newRun")}</TooltipContent>
                  </Tooltip>
                </div>
              ) : null}

              <h1 className="truncate font-heading text-sm tracking-tight text-foreground">
                {surface === "workspace"
                  ? freshThread
                    ? t("newRun")
                    : t(activeRun.titleKey)
                  : surface === "inbox"
                    ? t("nav.inbox")
                    : t("nav.matrix")}
              </h1>

              {surface === "inbox" ? (
                <div className="ms-2 inline-flex items-center rounded-[var(--radius-md)] bg-muted/80 p-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="tiny"
                    onClick={() => setInboxFilter("pending")}
                    className={cn(
                      "h-6 rounded-[var(--radius-sm)] px-2 text-xs font-medium tabular-nums",
                      inboxFilter === "pending"
                        ? "bg-background text-foreground shadow-2xs hover:bg-background"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t("inbox.filterPending")} ({pendingCount})
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="tiny"
                    onClick={() => setInboxFilter("resolved")}
                    className={cn(
                      "h-6 rounded-[var(--radius-sm)] px-2 text-xs font-medium tabular-nums",
                      inboxFilter === "resolved"
                        ? "bg-background text-foreground shadow-2xs hover:bg-background"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t("inbox.filterResolved")} ({resolvedItems.length})
                  </Button>
                </div>
              ) : null}

              {surface === "matrix" ? (
                <span className="ms-1.5 hidden text-xs text-muted-foreground tabular-nums sm:inline">
                  {t("matrix.meta", { rows: MATRIX_ROWS.length, cols: showRiskColumn ? 4 : 3 })}
                </span>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {/* Show Deliverable toggle on mobile (< md) OR on desktop when inspector is hidden */}
              {surface === "workspace" && !freshThread ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-7 gap-1.5 px-2.5 text-xs tabular-nums",
                    inspectorOpen ? "md:hidden" : "",
                  )}
                  onClick={openDeliverable}
                >
                  <SidebarRight size={13} aria-hidden="true" />
                  <span>{t("workspace.artifactToggle")}</span>
                  <span className="text-muted-foreground">· {sources.length}</span>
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
                    <Sparkles size={13} aria-hidden="true" />
                  )}
                  <span>{showRiskColumn ? t("matrix.columnAdded") : t("matrix.addColumn")}</span>
                </Button>
              ) : null}
            </div>
          </header>

          {/* SURFACE 1: WORKSPACE — De-Boxed Intent Thread + Grounded Deliverable Split Pane */}
          {surface === "workspace" ? (
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                  {freshThread ? (
                    <div className="mx-auto flex h-full max-w-xl flex-col justify-center py-8">
                      <p className="font-heading text-2xl tracking-tight text-foreground text-balance">
                        {t("workspace.emptyTitle")}
                      </p>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {t("workspace.emptySubtitle")}
                      </p>
                      <div className="mt-6 divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border">
                        {(Object.keys(RUNS) as RunId[]).map((id) => (
                          <Button
                            key={id}
                            type="button"
                            variant="ghost"
                            onClick={() => handleSelectRun(id)}
                            className="h-auto w-full justify-between rounded-none px-4 py-3 text-start"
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
                    <div className="mx-auto max-w-2xl space-y-5 pb-6">
                      {/* User Prompt Bubble — soft right-aligned surface, zero full-width border box */}
                      <div className="ms-auto max-w-xl rounded-2xl bg-muted/65 px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-muted-foreground">
                          {activeRun.contextTags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-foreground">
                          {t(activeRun.promptKey)}
                        </p>
                      </div>

                      {/* Quiet Borderless Execution Trace Disclosure */}
                      <Collapsible open={traceOpen} onOpenChange={setTraceOpen}>
                        <CollapsibleTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="tiny"
                            className="h-6 gap-1.5 px-1.5 text-xs font-normal text-muted-foreground hover:text-foreground"
                          >
                            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                            <span>
                              {t("workspace.traceSummary", {
                                count: activeRun.steps.length,
                                duration: activeRun.duration,
                              })}
                            </span>
                            <ChevronRight
                              size={12}
                              aria-hidden="true"
                              className={cn(
                                "transition-transform duration-micro",
                                traceOpen ? "rotate-90" : "",
                              )}
                            />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <ul className="ms-2 mt-2 space-y-1.5 border-s border-border ps-3 font-mono text-xs">
                            {activeRun.steps.map((step) => (
                              <li
                                key={step.tool}
                                className="flex items-center justify-between gap-3 text-muted-foreground"
                              >
                                <span className="truncate text-foreground/85">{step.tool}</span>
                                <span className="shrink-0 tabular-nums">{step.latency}</span>
                              </li>
                            ))}
                          </ul>
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Grounded Agent Synthesis + Compact Inline Citations */}
                      <div className="space-y-3.5">
                        <p className="text-sm leading-relaxed text-foreground">
                          {t(activeRun.summaryKey)}
                        </p>
                        <ul className="space-y-2.5 text-sm leading-relaxed text-foreground/90">
                          {activeRun.findingKeys.map((key, idx) => {
                            const citeNum = idx + 1;
                            return (
                              <li key={key} className="flex items-start gap-2.5">
                                <span className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
                                <span className="min-w-0 flex-1">
                                  {t(key)}
                                  {citeNum <= sources.length ? (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="tiny"
                                      onClick={() => focusCitation(citeNum)}
                                      className="ms-1.5 inline-flex h-4 min-w-4 rounded-[var(--radius-xs)] bg-muted px-1 font-mono text-xs text-muted-foreground tabular-nums hover:bg-primary/15 hover:text-foreground"
                                    >
                                      {citeNum}
                                    </Button>
                                  ) : null}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        {/* Compact Deliverable Chip — no duplicate Inspect button when panel is open */}
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border/80 bg-muted/20 px-3.5 py-2.5">
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={openDeliverable}
                            className="h-auto min-w-0 flex-1 justify-start gap-2.5 px-0 py-0 text-start hover:bg-transparent"
                          >
                            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-card text-foreground">
                              <FileText size={14} aria-hidden="true" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-medium text-foreground">
                                {t(activeRun.artifactTitleKey)}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {t("workspace.artifactReady", { count: sources.length })}
                              </span>
                            </span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 shrink-0 px-2.5 text-xs"
                            onClick={() => setSurface("inbox")}
                          >
                            {t("workspace.reviewInInbox")}
                          </Button>
                        </div>
                      </div>

                      {/* Additional Interactive Turns */}
                      {customTurns.map((turn) => (
                        <div key={turn.id} className="space-y-3 pt-2">
                          <div className="ms-auto max-w-xl rounded-2xl bg-muted/65 px-4 py-2.5">
                            <div className="flex flex-wrap gap-1.5 font-mono text-xs text-muted-foreground">
                              {turn.contextTags.map((tag) => (
                                <span key={tag}>{tag}</span>
                              ))}
                            </div>
                            <p className="mt-1 text-sm text-foreground">{turn.prompt}</p>
                          </div>
                          <p className="text-sm leading-relaxed text-foreground">{turn.answer}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Floating Bottom Prompt Composer — contextual follow-ups + unified context chips */}
                <div className="shrink-0 px-4 pt-1 pb-3 sm:px-6">
                  {!freshThread && customTurns.length === 0 ? (
                    <div className="mx-auto mb-2 flex max-w-2xl flex-wrap items-center gap-1.5">
                      {activeRun.followUpKeys.map((qKey) => (
                        <Button
                          key={qKey}
                          type="button"
                          variant="outline"
                          size="tiny"
                          onClick={() => submitPrompt(t(qKey))}
                          className="h-7 max-w-full rounded-full border-border/80 bg-muted/25 px-3 text-xs font-normal text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        >
                          <span className="truncate">{t(qKey)}</span>
                        </Button>
                      ))}
                    </div>
                  ) : null}
                  <form
                    className="mx-auto max-w-2xl rounded-[var(--radius-xl)] border border-border bg-background px-3 py-2 shadow-xs transition-[border-color] duration-micro focus-within:border-foreground/30"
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
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {CONTEXT_CHIPS.map((tag) => {
                          const activeTag = selectedContexts.includes(tag);
                          return (
                            <Button
                              key={tag}
                              type="button"
                              variant="ghost"
                              size="tiny"
                              onClick={() => toggleContext(tag)}
                              className={cn(
                                "h-6 gap-1.5 rounded-[var(--radius-sm)] border px-2 font-mono text-xs transition-colors duration-micro",
                                activeTag
                                  ? "border-border bg-muted/85 text-foreground"
                                  : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                              )}
                            >
                              {activeTag ? (
                                <span
                                  className="size-1.5 rounded-full bg-primary"
                                  aria-hidden="true"
                                />
                              ) : null}
                              <span>{tag}</span>
                            </Button>
                          );
                        })}
                      </div>
                      <Button
                        type="submit"
                        variant={composerValue.trim() ? "ink" : "secondary"}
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

              {/* Desktop Right Split Pane */}
              {inspectorOpen && !freshThread ? (
                <aside className="hidden w-80 shrink-0 flex-col border-s border-border bg-muted/20 md:flex xl:w-[26rem]">
                  {renderInspectorBody(false)}
                </aside>
              ) : null}
            </div>
          ) : null}

          {/* SURFACE 2: INBOX — Calm Linear-Triage Queue & Grounded Staged Diff */}
          {surface === "inbox" ? (
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[18rem_minmax(0,1fr)]">
              <div className="min-h-0 overflow-y-auto border-b border-border md:border-e md:border-b-0">
                {visibleInboxItems.length === 0 ? (
                  <div className="flex flex-col items-start gap-2.5 p-5 text-xs text-muted-foreground">
                    <p>{t("inbox.emptyFiltered")}</p>
                    {Object.keys(decisions).length > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1.5 text-xs"
                        onClick={() => {
                          setDecisions({});
                          setInboxFilter("pending");
                          setSelectedInboxId(INBOX_ITEMS[0]?.id ?? "refund");
                        }}
                      >
                        <RotateCounterClockwise size={12} aria-hidden="true" />
                        <span>{t("inbox.resetDemo")}</span>
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {visibleInboxItems.map((item) => {
                      const status = decisions[item.id] ?? "pending";
                      const selected = selectedInboxItem?.id === item.id;
                      return (
                        <li key={item.id}>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setSelectedInboxId(item.id)}
                            className={cn(
                              "h-auto w-full flex-col items-start gap-1 rounded-none px-4 py-3 text-start transition-colors duration-micro",
                              selected ? "bg-muted/70" : "hover:bg-muted/35",
                            )}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                                {status === "pending" ? (
                                  <span
                                    className="size-1.5 shrink-0 rounded-full bg-primary"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Check
                                    size={12}
                                    aria-hidden="true"
                                    className="shrink-0 text-muted-foreground"
                                  />
                                )}
                                <span>{t(item.agentKey)}</span>
                              </span>
                              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                {t(item.timeKey)}
                              </span>
                            </div>
                            <span className="block w-full truncate text-sm font-medium text-foreground">
                              {t(item.titleKey)}
                            </span>
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="min-h-0 overflow-y-auto p-6 lg:pb-16">
                {selectedInboxItem ? (
                  <div className="mx-auto max-w-2xl space-y-5">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        {t(selectedInboxItem.agentKey)}
                      </p>
                      <h2 className="mt-1 font-heading text-xl tracking-tight text-foreground">
                        {t(selectedInboxItem.titleKey)}
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t(selectedInboxItem.metaKey)}
                      </p>
                    </div>

                    {/* Grounded Context Metadata Strip */}
                    <dl className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-muted/15 text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                      <div className="px-3.5 py-2.5">
                        <dt className="text-muted-foreground">{t("inbox.triggerLabel")}</dt>
                        <dd className="mt-0.5 truncate font-mono text-foreground">
                          {t(selectedInboxItem.triggerKey)}
                        </dd>
                      </div>
                      <div className="px-3.5 py-2.5">
                        <dt className="text-muted-foreground">{t("inbox.targetLabel")}</dt>
                        <dd className="mt-0.5 truncate font-mono text-foreground">
                          {t(selectedInboxItem.targetKey)}
                        </dd>
                      </div>
                      <div className="px-3.5 py-2.5">
                        <dt className="text-muted-foreground">{t("inbox.policyLabel")}</dt>
                        <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-foreground">
                          <ShieldCheck size={13} aria-hidden="true" className="shrink-0" />
                          <span className="truncate">{t(selectedInboxItem.policyKey)}</span>
                        </dd>
                      </div>
                    </dl>

                    {/* Staged Before -> After Diff */}
                    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border">
                      <div className="border-b border-border bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground">
                        {t("inbox.diffHeader")}
                      </div>
                      <div className="divide-y divide-border font-mono text-xs">
                        <div className="bg-destructive/10 px-4 py-3 text-foreground">
                          <span className="me-2 text-destructive-strong">{"-"}</span>
                          {t(selectedInboxItem.beforeKey)}
                        </div>
                        <div className="bg-success/10 px-4 py-3 text-foreground">
                          <span className="me-2 text-success-strong">{"+"}</span>
                          {t(selectedInboxItem.afterKey)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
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

                    {/* Execution Safeguards & Audit Guarantee */}
                    <div className="rounded-[var(--radius-lg)] border border-border/80 bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
                      <p className="font-medium text-foreground">{t("inbox.auditTitle")}</p>
                      <ul className="mt-1.5 space-y-1">
                        <li>{t("inbox.auditIdempotent")}</li>
                        <li>{t("inbox.auditRollback")}</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    {t("inbox.emptyFiltered")}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* SURFACE 3: MATRIX — 6-Contract Hairline Extraction Grid + Docked Source Inspector */}
          {surface === "matrix" && selectedMatrixRow ? (
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden xl:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="min-h-0 overflow-auto">
                <table className="w-full border-collapse text-start text-sm">
                  <thead className="sticky top-0 z-10 border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <tr className="divide-x divide-border/60">
                      <th className="w-10 px-3 py-2.5 text-center font-mono font-normal">{"#"}</th>
                      <th className="px-4 py-2.5 text-start font-medium">
                        {t("matrix.colDocument")}
                      </th>
                      <th className="px-4 py-2.5 text-end font-medium">{t("matrix.colValue")}</th>
                      <th className="px-4 py-2.5 text-start font-medium">
                        {t("matrix.colNotice")}
                      </th>
                      <th className="px-4 py-2.5 text-start font-medium">{t("matrix.colCap")}</th>
                      {showRiskColumn ? (
                        <th className="px-4 py-2.5 text-start font-medium">
                          {t("matrix.colRisk")}
                        </th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {MATRIX_ROWS.map((row, idx) => {
                      const selected = row.id === selectedMatrixRow.id;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedMatrixRowId(row.id)}
                          className={cn(
                            "divide-x divide-border/60 cursor-pointer transition-colors duration-micro",
                            selected ? "bg-muted/55" : "hover:bg-muted/25",
                          )}
                        >
                          <td className="px-3 py-3 text-center font-mono text-xs text-muted-foreground tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => setSelectedMatrixRowId(row.id)}
                              className="h-auto gap-2 px-0 py-0 font-mono text-xs font-medium text-foreground hover:bg-transparent"
                            >
                              <FileText
                                size={13}
                                aria-hidden="true"
                                className="shrink-0 text-muted-foreground"
                              />
                              <span>{row.doc}</span>
                            </Button>
                          </td>
                          <td className="px-4 py-3 text-end font-mono text-xs text-foreground tabular-nums">
                            {row.value}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {t(row.noticeKey)}
                          </td>
                          <td className="px-4 py-3 text-xs text-foreground">{t(row.capKey)}</td>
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

              {/* Docked Source Verification Inspector — eliminates empty vertical chasm */}
              <aside className="flex min-h-0 flex-col justify-between gap-4 overflow-y-auto border-t border-border bg-muted/20 p-5 xl:border-s xl:border-t-0 lg:pb-16">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {t("matrix.inspectorTitle")}
                    </span>
                    <Badge variant="outline" size="sm" className="font-mono">
                      {selectedMatrixRow.citePage}
                    </Badge>
                  </div>

                  <div>
                    <p className="font-mono text-xs font-medium text-foreground">
                      {selectedMatrixRow.doc}
                    </p>
                    <blockquote className="mt-2 border-s-2 border-foreground/25 ps-3 text-xs leading-relaxed text-muted-foreground">
                      {t(selectedMatrixRow.citeQuoteKey)}
                    </blockquote>
                  </div>

                  <dl className="divide-y divide-border/70 rounded-[var(--radius-lg)] border border-border/80 bg-card text-xs">
                    <div className="flex items-center justify-between gap-3 px-3 py-2">
                      <dt className="text-muted-foreground">{t("matrix.colValue")}</dt>
                      <dd className="font-mono font-medium text-foreground tabular-nums">
                        {selectedMatrixRow.value}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-3 py-2">
                      <dt className="text-muted-foreground">{t("matrix.colNotice")}</dt>
                      <dd className="text-foreground">{t(selectedMatrixRow.noticeKey)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-3 py-2">
                      <dt className="text-muted-foreground">{t("matrix.colCap")}</dt>
                      <dd className="text-foreground">{t(selectedMatrixRow.capKey)}</dd>
                    </div>
                  </dl>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-full justify-between text-xs"
                  onClick={() => handleSelectRun(selectedMatrixRow.runId)}
                >
                  <span>{t("matrix.openInWorkspace")}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Button>
              </aside>
            </div>
          ) : null}
        </main>

        {/* Real ⌘K Command Palette Dialog */}
        <CommandDialog open={commandOpen} onOpenChange={setCommandOpen} title={t("quickJump")}>
          <CommandInput placeholder={t("searchPlaceholder")} />
          <CommandList>
            <CommandEmpty>{t("searchEmpty")}</CommandEmpty>
            <CommandGroup heading={t("navAria")}>
              <CommandItem
                onSelect={() => {
                  handleNewRun();
                  setCommandOpen(false);
                }}
              >
                <Plus className="me-2 size-4" aria-hidden="true" />
                <span>{t("newRun")}</span>
              </CommandItem>
              {railNav.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.id}
                    onSelect={() => {
                      setSurface(item.id);
                      setCommandOpen(false);
                    }}
                  >
                    <Icon className="me-2 size-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </CommandItem>
                );
              })}
              <CommandItem
                onSelect={() => {
                  setCommandOpen(false);
                  openSettings("members");
                }}
              >
                <SettingsGear className="me-2 size-4" aria-hidden="true" />
                <span>{t("workspaceSettings")}</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading={t("recentRuns")}>
              {(Object.keys(RUNS) as RunId[]).map((id) => (
                <CommandItem
                  key={id}
                  onSelect={() => {
                    handleSelectRun(id);
                    setCommandOpen(false);
                  }}
                >
                  <FileText className="me-2 size-4" aria-hidden="true" />
                  <span>{t(RUNS[id].titleKey)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </CommandDialog>

        {/* Focused Workspace Settings Modal — zero 90%-blank full-page desert */}
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>{t("workspaceSettings")}</DialogTitle>
              <DialogDescription>
                {t("settings.subtitle", { workspace: workspaceLabel })}
              </DialogDescription>
            </DialogHeader>

            <Tabs
              value={settingsTab}
              onValueChange={(next) => {
                if (next === "members" || next === "billing" || next === "keys") {
                  setSettingsTab(next);
                }
              }}
              variant="line"
            >
              <TabsList aria-label={t("nav.settings")}>
                <TabsTrigger value="members" icon={<Users size={14} aria-hidden="true" />}>
                  {t("settings.tabs.members")}
                </TabsTrigger>
                <TabsTrigger value="billing" icon={<CreditCard size={14} aria-hidden="true" />}>
                  {t("settings.tabs.billing")}
                </TabsTrigger>
                <TabsTrigger value="keys" icon={<Key size={14} aria-hidden="true" />}>
                  {t("settings.tabs.keys")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="members" className="space-y-3 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{t("settings.billingDesc")}</span>
                  <Button
                    type="button"
                    variant={invitedExtra ? "outline" : "ink"}
                    size="sm"
                    className="h-7 gap-1.5 px-2.5 text-xs"
                    onClick={() => setInvitedExtra((prev) => !prev)}
                  >
                    {invitedExtra ? (
                      <Check size={13} aria-hidden="true" />
                    ) : (
                      <Plus size={13} aria-hidden="true" />
                    )}
                    <span>
                      {invitedExtra ? t("settings.invitedAction") : t("settings.inviteAction")}
                    </span>
                  </Button>
                </div>

                <ul className="divide-y divide-border rounded-[var(--radius-lg)] border border-border text-sm">
                  {MEMBER_ROWS.map((member) => (
                    <li
                      key={member.key}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-medium text-foreground">
                          {member.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {t(`settings.members.${member.key}.name`)}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                      <Badge variant="outline" size="sm">
                        {t(`settings.members.${member.key}.role`)}
                      </Badge>
                    </li>
                  ))}
                  {invitedExtra ? (
                    <li className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-medium text-foreground">
                          {"ER"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {t("settings.members.elena.name")}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {"elena@acme.example"}
                          </p>
                        </div>
                      </div>
                      <Badge variant="amber-subtle" size="sm">
                        {t("settings.members.elena.role")}
                      </Badge>
                    </li>
                  ) : null}
                </ul>
              </TabsContent>

              <TabsContent value="billing" className="space-y-3 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/25 p-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {workspaceLabel} · {planBadge}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t("settings.billingDesc")}
                    </p>
                  </div>
                  <p className="font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {wsTier === "core" ? "$288" : "$1,240"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-border px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-foreground">{t("settings.paymentRails")}</span>
                  <span className="text-muted-foreground">{t("settings.paymentRailsValue")}</span>
                </div>
              </TabsContent>

              <TabsContent value="keys" className="pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{t("settings.prodKey")}</p>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {DEMO_SECRET_MASK}
                    </p>
                  </div>
                  <CopyButton
                    value={DEMO_SECRET_MASK}
                    label={t("copy")}
                    copiedLabel={t("copied")}
                    variant="outline"
                    size="sm"
                    showToast={false}
                  />
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
