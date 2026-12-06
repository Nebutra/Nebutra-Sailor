"use client";

import { BrandMark } from "@nebutra/brand";
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  FileText,
  GridSquare,
  Inbox,
  RotateCounterClockwise,
  ShieldCheck,
  Sparkles,
} from "@nebutra/icons";
import { SidebarLogoPlate, SidebarSearchButton } from "@nebutra/ui/patterns";
import {
  Badge,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  CopyButton,
  Input,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { StarterLink } from "./starter-link";

type PreviewSurface = "workspace" | "inbox" | "matrix";
type RunId = "renewal" | "dpa" | "latency";
type InspectorTab = "artifact" | "sources";
type InboxDecision = "pending" | "approved" | "dismissed";

const OWNER_INITIALS = "AC";
const CONTEXT_CHIPS = ["@Vault", "@Billing", "@Logs"] as const;

interface PreviewRunConfig {
  id: RunId;
  titleKey: string;
  promptKey: string;
  summaryKey: string;
  findingKeys: readonly string[];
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
  actionKeys: readonly string[];
  followUpKeys: readonly string[];
  contextTags: readonly string[];
  duration: string;
  steps: ReadonlyArray<{ tool: string; latency: string }>;
  sources: ReadonlyArray<{ file: string; location: string; quoteKey: string }>;
}

const PREVIEW_RUNS: Record<RunId, PreviewRunConfig> = {
  renewal: {
    id: "renewal",
    titleKey: "runs.renewal.title",
    promptKey: "runs.renewal.prompt",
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
    contextTags: ["@Vault", "@Billing"],
    duration: "1.4s",
    steps: [
      { tool: "vault.read('Northstar_MSA_2026.pdf')", latency: "410ms" },
      { tool: "billing.usage('northstar', '2026-Q4')", latency: "320ms" },
      { tool: "draft.memo('renewal-brief')", latency: "670ms" },
    ],
    sources: [
      { file: "Northstar_MSA_2026.pdf", location: "§8.2 · p.14", quoteKey: "runs.renewal.s1" },
      { file: "Northstar_OrderForm.pdf", location: "§3.1 · p.2", quoteKey: "runs.renewal.s2" },
      { file: "Usage_Telemetry_Q4.csv", location: "row 118", quoteKey: "runs.renewal.s3" },
    ],
  },
  dpa: {
    id: "dpa",
    titleKey: "runs.dpa.title",
    promptKey: "runs.dpa.prompt",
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
    contextTags: ["@Vault"],
    duration: "1.1s",
    steps: [
      { tool: "vault.read('Kestrel_DPA_v3.docx')", latency: "380ms" },
      { tool: "policy.diff('gdpr-art28-baseline')", latency: "720ms" },
    ],
    sources: [
      { file: "Kestrel_DPA_v3.docx", location: "§5.4 · p.7", quoteKey: "runs.dpa.s1" },
      { file: "Standard_SCC_Annex_II.pdf", location: "§2.1 · p.3", quoteKey: "runs.dpa.s2" },
    ],
  },
  latency: {
    id: "latency",
    titleKey: "runs.latency.title",
    promptKey: "runs.latency.prompt",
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
    contextTags: ["@Logs"],
    duration: "0.9s",
    steps: [
      { tool: "logs.query('ap-east-1', 'p95 > 400ms')", latency: "490ms" },
      { tool: "repo.blame('apps/api/checkout.ts')", latency: "410ms" },
    ],
    sources: [
      { file: "edge-gateway-ap-east.log", location: "14:22:09 UTC", quoteKey: "runs.latency.s1" },
      { file: "apps/api/checkout.ts", location: "L84–L102", quoteKey: "runs.latency.s2" },
    ],
  },
};

const PREVIEW_INBOX = [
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
] as const;

const PREVIEW_MATRIX = [
  {
    id: "northstar",
    runId: "renewal" as RunId,
    doc: "Northstar_MSA_2026.pdf",
    value: "$148,000",
    noticeKey: "matrix.rows.northstar.notice",
    capKey: "matrix.rows.northstar.cap",
    riskKey: "matrix.rows.northstar.risk",
    riskTone: "amber-subtle" as const,
    citePage: "§8.2 · p.14",
    citeQuoteKey: "matrix.rows.northstar.quote",
  },
  {
    id: "helios",
    runId: "renewal" as RunId,
    doc: "Helios_Order_Form.pdf",
    value: "$64,800",
    noticeKey: "matrix.rows.helios.notice",
    capKey: "matrix.rows.helios.cap",
    riskKey: "matrix.rows.helios.risk",
    riskTone: "green-subtle" as const,
    citePage: "§4.1 · p.3",
    citeQuoteKey: "matrix.rows.helios.quote",
  },
  {
    id: "kestrel",
    runId: "dpa" as RunId,
    doc: "Kestrel_DPA_v3.docx",
    value: "$92,400",
    noticeKey: "matrix.rows.kestrel.notice",
    capKey: "matrix.rows.kestrel.cap",
    riskKey: "matrix.rows.kestrel.risk",
    riskTone: "red-subtle" as const,
    citePage: "§5.4 · p.7",
    citeQuoteKey: "matrix.rows.kestrel.quote",
  },
  {
    id: "vanguard",
    runId: "renewal" as RunId,
    doc: "Vanguard_Renewal.pdf",
    value: "$210,000",
    noticeKey: "matrix.rows.vanguard.notice",
    capKey: "matrix.rows.vanguard.cap",
    riskKey: "matrix.rows.vanguard.risk",
    riskTone: "green-subtle" as const,
    citePage: "§2.4 · p.2",
    citeQuoteKey: "matrix.rows.vanguard.quote",
  },
  {
    id: "meridian",
    runId: "dpa" as RunId,
    doc: "Meridian_Cloud_DPA.pdf",
    value: "$184,000",
    noticeKey: "matrix.rows.meridian.notice",
    capKey: "matrix.rows.meridian.cap",
    riskKey: "matrix.rows.meridian.risk",
    riskTone: "green-subtle" as const,
    citePage: "§9.1 · p.11",
    citeQuoteKey: "matrix.rows.meridian.quote",
  },
  {
    id: "solstice",
    runId: "renewal" as RunId,
    doc: "Solstice_Order_2026.pdf",
    value: "$312,000",
    noticeKey: "matrix.rows.solstice.notice",
    capKey: "matrix.rows.solstice.cap",
    riskKey: "matrix.rows.solstice.risk",
    riskTone: "amber-subtle" as const,
    citePage: "§11.3 · p.19",
    citeQuoteKey: "matrix.rows.solstice.quote",
  },
] as const;

interface PreviewTurn {
  id: string;
  prompt: string;
  answer: string;
  contextTags: string[];
}

/**
 * Full-width interactive AI-native workspace stage rendered inside the starter hero.
 *
 * Aligns 1:1 with the `max-w-wide` (1400px) site frame and presents a commanding
 * widescreen workbench (`md:h-[38rem]`) mirroring `/app` (`Workspace`, `Inbox`, `Matrix`).
 */
export function StarterProductPreview({ brandName }: { brandName: string }) {
  const t = useTranslations("site.appDemo") as unknown as (
    key: string,
    values?: Record<string, string | number>,
  ) => string;

  const composerRef = useRef<HTMLInputElement>(null);
  const [surface, setSurface] = useState<PreviewSurface>("workspace");
  const [activeRunId, setActiveRunId] = useState<RunId>("renewal");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("artifact");
  const [highlightedSource, setHighlightedSource] = useState<number | null>(null);
  const [traceOpen, setTraceOpen] = useState(false);
  const [selectedContexts, setSelectedContexts] = useState<string[]>(["@Vault", "@Billing"]);
  const [composerValue, setComposerValue] = useState("");
  const [turnsByRun, setTurnsByRun] = useState<Partial<Record<RunId, PreviewTurn[]>>>({});
  const [decisions, setDecisions] = useState<Record<string, InboxDecision>>({});
  const [inboxFilter, setInboxFilter] = useState<"pending" | "resolved">("pending");
  const [selectedInboxId, setSelectedInboxId] = useState<string>("refund");
  const [showRiskColumn, setShowRiskColumn] = useState(true);
  const [selectedMatrixId, setSelectedMatrixId] = useState<string>("northstar");

  const activeRun = PREVIEW_RUNS[activeRunId];
  const customTurns = turnsByRun[activeRunId] ?? [];
  const sources = activeRun.sources.map((src, idx) => ({
    index: idx + 1,
    file: src.file,
    location: src.location,
    quote: t(src.quoteKey),
  }));

  const pendingCount = PREVIEW_INBOX.filter(
    (item) => (decisions[item.id] ?? "pending") === "pending",
  ).length;
  const resolvedCount = PREVIEW_INBOX.length - pendingCount;
  const visibleInbox = PREVIEW_INBOX.filter((item) => {
    const status = decisions[item.id] ?? "pending";
    return inboxFilter === "pending" ? status === "pending" : status !== "pending";
  });
  const selectedInboxItem =
    visibleInbox.find((item) => item.id === selectedInboxId) ?? visibleInbox[0] ?? null;
  const selectedMatrixRow =
    PREVIEW_MATRIX.find((row) => row.id === selectedMatrixId) ?? PREVIEW_MATRIX[0];

  const navItems: Array<{
    id: PreviewSurface;
    label: string;
    icon: typeof Sparkles;
    badge?: number;
  }> = [
    { id: "workspace", label: t("nav.workspace"), icon: Sparkles },
    { id: "inbox", label: t("nav.inbox"), icon: Inbox, badge: pendingCount },
    { id: "matrix", label: t("nav.matrix"), icon: GridSquare },
  ];

  const handleSelectRun = (id: RunId) => {
    setActiveRunId(id);
    setSurface("workspace");
    setInspectorTab("artifact");
    setHighlightedSource(null);
    setTraceOpen(false);
  };

  const focusCitation = (index: number) => {
    setHighlightedSource(index);
    setInspectorTab("sources");
  };

  const toggleContext = (tag: string) => {
    setSelectedContexts((prev) =>
      prev.includes(tag)
        ? prev.length > 1
          ? prev.filter((item) => item !== tag)
          : prev
        : [...prev, tag],
    );
  };

  const submitPrompt = (override?: string) => {
    const prompt = (override ?? composerValue).trim();
    if (!prompt) return;
    const nextTurn: PreviewTurn = {
      id: `${Date.now()}`,
      prompt,
      answer: t("workspace.generatedReply", { prompt }),
      contextTags: [...selectedContexts],
    };
    setTurnsByRun((prev) => ({
      ...prev,
      [activeRunId]: [...(prev[activeRunId] ?? []), nextTurn],
    }));
    if (!override) setComposerValue("");
  };

  const decideInbox = (id: string, next: InboxDecision) => {
    setDecisions((prev) => {
      const updated = { ...prev, [id]: next };
      const nextPending = PREVIEW_INBOX.find(
        (item) => item.id !== id && (updated[item.id] ?? "pending") === "pending",
      );
      if (nextPending) setSelectedInboxId(nextPending.id);
      return updated;
    });
  };

  return (
    <div className="hero-visual mx-auto mt-10 max-w-wide text-start md:mt-14">
      <div className="rounded-[var(--radius-3xl)] border border-border/80 bg-muted/65 p-2 shadow-ambient-md">
        <div className="grid grid-cols-1 gap-2 md:h-[42rem] md:grid-cols-[14rem_minmax(0,1fr)]">
          {/* Left Recessed Navigation Rail */}
          <aside className="flex min-h-0 flex-col justify-between gap-3 p-2">
            <div className="flex min-h-0 flex-1 flex-col gap-2.5">
              {/* Clean brand identity header — zero noisy plan pill */}
              <div className="flex items-center gap-2.5 px-1.5 py-0.5">
                <SidebarLogoPlate logo={<BrandMark size={14} />} name={brandName} size="sm" />
                <span className="truncate text-sm font-medium text-foreground">{brandName}</span>
              </div>

              {/* Search affordance (desktop rail) */}
              <div className="hidden md:block">
                <SidebarSearchButton
                  label={t("searchPlaceholder")}
                  onClick={() => {
                    setSurface("workspace");
                    composerRef.current?.focus();
                  }}
                />
              </div>

              {/* 3 AI-native core surfaces */}
              <div
                role="tablist"
                aria-label={t("navAria")}
                className="flex gap-1 md:flex-col md:gap-0.5"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = surface === item.id;
                  return (
                    <Button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      variant="ghost"
                      onClick={() => setSurface(item.id)}
                      className={cn(
                        "h-8 flex-1 justify-center rounded-[var(--radius-md)] px-2 text-xs font-medium transition-colors duration-micro md:w-full md:flex-none md:justify-between md:px-2.5 md:text-sm",
                        active
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-1.5 md:gap-2">
                        <Icon size={14} aria-hidden="true" className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 ? (
                        <span className="hidden font-mono text-xs text-muted-foreground tabular-nums md:inline">
                          {item.badge}
                        </span>
                      ) : null}
                    </Button>
                  );
                })}
              </div>

              {/* Clickable recent threads */}
              <div className="hidden min-h-0 flex-1 overflow-y-auto border-t border-border/70 pt-2.5 md:block">
                <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                  {t("recentRuns")}
                </p>
                <div className="space-y-0.5">
                  {(Object.keys(PREVIEW_RUNS) as RunId[]).map((id) => {
                    const selected = surface === "workspace" && activeRunId === id;
                    return (
                      <Button
                        key={id}
                        type="button"
                        variant="ghost"
                        onClick={() => handleSelectRun(id)}
                        className={cn(
                          "h-8 w-full justify-start rounded-[var(--radius-md)] px-2 text-xs font-normal transition-colors duration-micro",
                          selected
                            ? "bg-muted/90 text-foreground"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        <span className="truncate">{t(PREVIEW_RUNS[id].titleKey)}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quiet bottom member row + direct jump into full /app */}
            <div className="hidden items-center justify-between gap-2 border-t border-border/70 pt-2.5 md:flex">
              <span className="flex min-w-0 items-center gap-2 ps-1">
                <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-medium text-foreground">
                  {OWNER_INITIALS}
                </span>
                <span className="truncate text-xs font-medium text-foreground">
                  {t("settings.members.aria.name")}
                </span>
              </span>
              <Button
                asChild
                variant="ghost"
                size="tiny"
                className="h-7 shrink-0 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <StarterLink href="app:/welcome">
                  <ArrowRight size={13} aria-hidden="true" />
                </StarterLink>
              </Button>
            </div>
          </aside>

          {/* Elevated Inset Workspace Sheet */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border/80 bg-card shadow-xs">
            {/* SURFACE 1: WORKSPACE */}
            {surface === "workspace" ? (
              <>
                <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
                  <span className="truncate font-heading text-sm text-foreground">
                    {t(activeRun.titleKey)}
                  </span>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="h-7 shrink-0 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <StarterLink href="app:/welcome">
                      <span>{t("workspace.openFullApp")}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </StarterLink>
                  </Button>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.92fr)]">
                  {/* Center Thread + Composer */}
                  <div className="flex min-h-0 flex-col">
                    <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
                      {/* Soft right-aligned user prompt bubble */}
                      <div className="ms-auto max-w-lg rounded-2xl bg-muted/65 px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted-foreground">
                          {activeRun.contextTags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-foreground">
                          {t(activeRun.promptKey)}
                        </p>
                      </div>

                      {/* Borderless collapsible execution trace */}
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

                      {/* Grounded synthesis + clickable citations */}
                      <div className="space-y-3">
                        <p className="text-sm leading-relaxed text-foreground">
                          {t(activeRun.summaryKey)}
                        </p>
                        <ul className="space-y-2 text-sm leading-relaxed text-foreground/90">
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
                                      className="ms-1.5 inline-flex h-4 min-w-4 rounded-[var(--radius-xs)] bg-muted px-1 font-mono text-xs text-muted-foreground tabular-nums hover:bg-muted-foreground/20 hover:text-foreground"
                                    >
                                      {citeNum}
                                    </Button>
                                  ) : null}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        {/* Deliverable quick action bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border/80 bg-muted/25 px-3.5 py-2.5">
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setInspectorTab("artifact")}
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

                      {/* Interactive appended turns */}
                      {customTurns.map((turn) => (
                        <div key={turn.id} className="space-y-2.5 pt-1">
                          <div className="ms-auto max-w-lg rounded-2xl bg-muted/65 px-4 py-2.5">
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

                    {/* Follow-up suggestion + Live Interactive Composer */}
                    <div className="shrink-0 space-y-2 px-5 pt-1 pb-4">
                      {customTurns.length === 0 && activeRun.followUpKeys[0] ? (
                        <div className="hidden items-center gap-1.5 sm:flex">
                          <Button
                            type="button"
                            variant="outline"
                            size="tiny"
                            onClick={() => submitPrompt(t(activeRun.followUpKeys[0] ?? ""))}
                            className="h-7 max-w-full rounded-full border-border/80 bg-muted/25 px-3 text-xs font-normal text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                          >
                            <span className="truncate">{t(activeRun.followUpKeys[0])}</span>
                          </Button>
                        </div>
                      ) : null}

                      <form
                        className="rounded-[var(--radius-xl)] border border-border bg-background px-3 py-2 shadow-xs transition-[border-color] duration-micro focus-within:border-foreground/30"
                        onSubmit={(event) => {
                          event.preventDefault();
                          submitPrompt();
                        }}
                      >
                        <Input
                          ref={composerRef}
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

                  {/* Right Split Pane: Structured Deliverable Document & Sources */}
                  <div className="hidden min-h-0 flex-col border-s border-border bg-muted/20 lg:flex">
                    <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
                      <div className="inline-flex items-center rounded-[var(--radius-md)] bg-muted/80 p-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="tiny"
                          onClick={() => setInspectorTab("artifact")}
                          className={cn(
                            "h-6 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium",
                            inspectorTab === "artifact"
                              ? "bg-background text-foreground shadow-2xs hover:bg-background"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t("workspace.tabArtifact")}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="tiny"
                          onClick={() => setInspectorTab("sources")}
                          className={cn(
                            "h-6 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium tabular-nums",
                            inspectorTab === "sources"
                              ? "bg-background text-foreground shadow-2xs hover:bg-background"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t("workspace.tabSources")} ({sources.length})
                        </Button>
                      </div>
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
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto p-5">
                      {inspectorTab === "artifact" ? (
                        <div className="space-y-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-heading text-base font-medium text-foreground">
                                {t(activeRun.artifactTitleKey)}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {brandName} · v1
                              </p>
                            </div>
                            <Badge variant="green-subtle" size="sm" className="shrink-0">
                              {t("workspace.verifiedLabel")}
                            </Badge>
                          </div>

                          {/* Structured 3-cell Executive Key Metrics */}
                          <dl className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border/80 bg-card text-xs">
                            <div className="px-3 py-2.5">
                              <dt className="truncate text-muted-foreground">
                                {t(activeRun.metaALabelKey)}
                              </dt>
                              <dd className="mt-1 truncate font-medium text-foreground">
                                {activeRun.metaAValue}
                              </dd>
                            </div>
                            <div className="px-3 py-2.5">
                              <dt className="truncate text-muted-foreground">
                                {t(activeRun.metaBLabelKey)}
                              </dt>
                              <dd className="mt-1 truncate font-mono font-medium text-foreground tabular-nums">
                                {t(activeRun.metaBValueKey)}
                              </dd>
                            </div>
                            <div className="px-3 py-2.5">
                              <dt className="truncate text-muted-foreground">
                                {t(activeRun.metaCLabelKey)}
                              </dt>
                              <dd className="mt-1 truncate font-medium text-foreground">
                                {activeRun.metaCValueKey
                                  ? t(activeRun.metaCValueKey)
                                  : activeRun.metaCStaticValue}
                              </dd>
                            </div>
                          </dl>

                          {/* Clean Typographic Recommendations List — zero nested box */}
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
                                  <span className="leading-relaxed text-foreground/90">
                                    {t(aKey)}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Direct Citation Drawer Trigger */}
                          <div className="border-t border-border/70 pt-3">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setInspectorTab("sources")}
                              className="h-7 gap-1.5 px-0 text-xs text-muted-foreground hover:bg-transparent hover:text-foreground"
                            >
                              <span>
                                {t("workspace.viewSourcesLink", { count: sources.length })}
                              </span>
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
                                    : "border-border/80 bg-card/80",
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="flex min-w-0 items-center gap-2">
                                    <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-[var(--radius-xs)] bg-muted px-1 font-mono text-xs text-foreground tabular-nums">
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
                  </div>
                </div>
              </>
            ) : null}

            {/* SURFACE 2: INBOX */}
            {surface === "inbox" ? (
              <>
                <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
                  <div className="flex items-center gap-2.5">
                    <span className="font-heading text-sm text-foreground">{t("nav.inbox")}</span>
                    <div className="inline-flex items-center rounded-[var(--radius-md)] bg-muted/80 p-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="tiny"
                        onClick={() => setInboxFilter("pending")}
                        className={cn(
                          "h-6 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium tabular-nums",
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
                          "h-6 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium tabular-nums",
                          inboxFilter === "resolved"
                            ? "bg-background text-foreground shadow-2xs hover:bg-background"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {t("inbox.filterResolved")} ({resolvedCount})
                      </Button>
                    </div>
                  </div>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="h-7 shrink-0 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <StarterLink href="app:/welcome">
                      <span>{t("workspace.openFullApp")}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </StarterLink>
                  </Button>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[17rem_minmax(0,1fr)]">
                  <div className="min-h-0 overflow-y-auto border-b border-border md:border-e md:border-b-0">
                    {visibleInbox.length === 0 ? (
                      <div className="flex flex-col items-start gap-2.5 p-5 text-xs text-muted-foreground">
                        <p>{t("inbox.emptyFiltered")}</p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1.5 text-xs"
                          onClick={() => {
                            setDecisions({});
                            setInboxFilter("pending");
                            setSelectedInboxId("refund");
                          }}
                        >
                          <RotateCounterClockwise size={12} aria-hidden="true" />
                          <span>{t("inbox.resetDemo")}</span>
                        </Button>
                      </div>
                    ) : (
                      <ul className="divide-y divide-border">
                        {visibleInbox.map((item) => {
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

                  <div className="min-h-0 overflow-y-auto p-6">
                    {selectedInboxItem ? (
                      <div className="mx-auto max-w-2xl space-y-5">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">
                            {t(selectedInboxItem.agentKey)}
                          </p>
                          <h3 className="mt-1 font-heading text-xl tracking-tight text-foreground">
                            {t(selectedInboxItem.titleKey)}
                          </h3>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {t(selectedInboxItem.metaKey)}
                          </p>
                        </div>

                        <dl className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-muted/20 text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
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
                            disabled={
                              (decisions[selectedInboxItem.id] ?? "pending") === "dismissed"
                            }
                            onClick={() => decideInbox(selectedInboxItem.id, "dismissed")}
                          >
                            {t("inbox.dismissAction")}
                          </Button>
                        </div>

                        {/* Execution safeguards strip */}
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
              </>
            ) : null}

            {/* SURFACE 3: MATRIX */}
            {surface === "matrix" && selectedMatrixRow ? (
              <>
                <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
                  <div className="flex items-center gap-2.5">
                    <span className="font-heading text-sm text-foreground">{t("nav.matrix")}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {t("matrix.meta", {
                        rows: PREVIEW_MATRIX.length,
                        cols: showRiskColumn ? 4 : 3,
                      })}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant={showRiskColumn ? "outline" : "ink"}
                    size="sm"
                    className="h-7 gap-1.5 px-2.5 text-xs"
                    onClick={() => setShowRiskColumn((prev) => !prev)}
                  >
                    {showRiskColumn ? (
                      <Check size={12} aria-hidden="true" />
                    ) : (
                      <Sparkles size={12} aria-hidden="true" />
                    )}
                    <span>{showRiskColumn ? t("matrix.columnAdded") : t("matrix.addColumn")}</span>
                  </Button>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_21rem]">
                  <div className="min-h-0 overflow-auto">
                    <table className="w-full border-collapse text-start text-sm">
                      <thead className="sticky top-0 z-10 border-b border-border bg-muted/50 text-xs text-muted-foreground">
                        <tr className="divide-x divide-border/60">
                          <th className="w-10 px-3 py-2.5 text-center font-mono font-normal">
                            {"#"}
                          </th>
                          <th className="px-4 py-2.5 text-start font-medium">
                            {t("matrix.colDocument")}
                          </th>
                          <th className="px-4 py-2.5 text-end font-medium">
                            {t("matrix.colValue")}
                          </th>
                          <th className="px-4 py-2.5 text-start font-medium">
                            {t("matrix.colCap")}
                          </th>
                          {showRiskColumn ? (
                            <th className="px-4 py-2.5 text-start font-medium">
                              {t("matrix.colRisk")}
                            </th>
                          ) : null}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {PREVIEW_MATRIX.map((row, idx) => {
                          const selected = row.id === selectedMatrixRow.id;
                          return (
                            <tr
                              key={row.id}
                              onClick={() => setSelectedMatrixId(row.id)}
                              className={cn(
                                "divide-x divide-border/60 cursor-pointer transition-colors duration-micro",
                                selected ? "bg-muted/60" : "hover:bg-muted/30",
                              )}
                            >
                              <td className="px-3 py-3 text-center font-mono text-xs text-muted-foreground tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                                {row.doc}
                              </td>
                              <td className="px-4 py-3 text-end font-mono text-xs text-foreground tabular-nums">
                                {row.value}
                              </td>
                              <td className="px-4 py-3 text-xs text-muted-foreground">
                                {t(row.capKey)}
                              </td>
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

                  {/* Docked Source Verification Inspector — zero empty vertical chasm */}
                  <div className="flex min-h-0 flex-col justify-between gap-4 border-t border-border bg-muted/20 p-5 xl:border-s xl:border-t-0">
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
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
