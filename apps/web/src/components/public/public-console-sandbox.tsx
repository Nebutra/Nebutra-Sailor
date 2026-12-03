"use client";

import {
  ArrowRight,
  BarChart,
  Check,
  CheckCircle,
  ChevronUpDown,
  CreditCard,
  Gauge,
  Key,
  Plus,
  ShieldCheck,
  Users,
} from "@nebutra/icons";
import {
  Badge,
  Button,
  CopyButton,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToggleGroup,
  ToggleGroupItem,
} from "@nebutra/ui/primitives";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { BrandLogo, webBrandLabels } from "@/components/brand/brand-assets";
import { LocaleSwitcher } from "@/components/navigation/locale-switcher";
import { ThemeToggle } from "@/components/navigation/theme-toggle";
import type { GrowthSummary } from "@/lib/warehouse/gold";

export type ConsoleView = "overview" | "analytics" | "team" | "billing" | "security";

type WorkspaceId = "acme-studio" | "northstar-labs";
type EventCategory = "all" | "auth" | "billing" | "api";
type MemberFilter = "all" | "admins" | "mfa";
type BillingCycle = "monthly" | "yearly";

interface WorkspaceDataset {
  id: WorkspaceId;
  name: string;
  slug: string;
  initials: string;
  planKey: "planPro" | "planBusiness";
  seatsUsed: number;
  seatsTotal: number;
  requests30d: string;
  p95Latency: string;
  mrrMonthly: number;
  mrrYearly: number;
  totalEvents: number;
  activeUsers: number;
  conversions: number;
  revenue30d: number;
  bars: number[];
  regions: Array<{ key: "regionUs" | "regionEu" | "regionAp"; pct: number; widthClass: string }>;
  endpoints: Array<{ method: string; path: string; calls: string; p95: string; ok: string }>;
  keys: Array<{ id: string; name: string; masked: string; scope: string; lastUsed: string }>;
  invoices: Array<{ id: string; period: string; amount: string }>;
}

const WORKSPACES: Record<WorkspaceId, WorkspaceDataset> = {
  "acme-studio": {
    id: "acme-studio",
    name: "Acme Studio",
    slug: "acme-studio",
    initials: "AS",
    planKey: "planPro",
    seatsUsed: 24,
    seatsTotal: 30,
    requests30d: "1.42M",
    p95Latency: "48 ms",
    mrrMonthly: 288,
    mrrYearly: 240,
    totalEvents: 428_640,
    activeUsers: 1_842,
    conversions: 314,
    revenue30d: 14_820,
    bars: [42, 48, 45, 56, 62, 58, 70, 68, 76, 74, 82, 88, 84, 94],
    regions: [
      { key: "regionUs", pct: 48, widthClass: "w-1/2" },
      { key: "regionAp", pct: 34, widthClass: "w-1/3" },
      { key: "regionEu", pct: 18, widthClass: "w-1/5" },
    ],
    endpoints: [
      { method: "POST", path: "/v1/ai/completions", calls: "612.4k", p95: "64 ms", ok: "99.98%" },
      { method: "GET", path: "/v1/workspaces/members", calls: "428.1k", p95: "29 ms", ok: "99.99%" },
      { method: "POST", path: "/v1/billing/meter", calls: "241.8k", p95: "41 ms", ok: "100%" },
      { method: "POST", path: "/v1/webhooks/dispatch", calls: "139.2k", p95: "52 ms", ok: "99.96%" },
    ],
    keys: [
      {
        id: "prod-gw",
        name: "Production Gateway",
        masked: "sk_live_acme_9f2a••••7c14",
        scope: "read:events · write:webhooks",
        lastUsed: "2m",
      },
      {
        id: "billing-sync",
        name: "Billing Worker",
        masked: "sk_live_acme_4b81••••2e09",
        scope: "admin:billing · read:seats",
        lastUsed: "18m",
      },
    ],
    invoices: [
      { id: "INV-2026-11", period: "2026-11-01", amount: "$288.00" },
      { id: "INV-2026-10", period: "2026-10-01", amount: "$288.00" },
      { id: "INV-2026-09", period: "2026-09-01", amount: "$240.00" },
    ],
  },
  "northstar-labs": {
    id: "northstar-labs",
    name: "Northstar Labs",
    slug: "northstar-labs",
    initials: "NL",
    planKey: "planBusiness",
    seatsUsed: 68,
    seatsTotal: 80,
    requests30d: "4.86M",
    p95Latency: "39 ms",
    mrrMonthly: 1_240,
    mrrYearly: 1_030,
    totalEvents: 1_940_220,
    activeUsers: 6_410,
    conversions: 892,
    revenue30d: 48_650,
    bars: [58, 64, 60, 72, 75, 79, 82, 80, 86, 91, 89, 95, 92, 98],
    regions: [
      { key: "regionUs", pct: 54, widthClass: "w-3/5" },
      { key: "regionEu", pct: 28, widthClass: "w-1/3" },
      { key: "regionAp", pct: 18, widthClass: "w-1/5" },
    ],
    endpoints: [
      { method: "POST", path: "/v1/ai/completions", calls: "2.18M", p95: "51 ms", ok: "99.99%" },
      { method: "POST", path: "/v1/auth/sso/verify", calls: "1.12M", p95: "24 ms", ok: "100%" },
      { method: "POST", path: "/v1/audit/stream", calls: "942.0k", p95: "31 ms", ok: "99.99%" },
      { method: "POST", path: "/v1/billing/meter", calls: "618.4k", p95: "37 ms", ok: "100%" },
    ],
    keys: [
      {
        id: "enterprise-edge",
        name: "Enterprise Edge",
        masked: "sk_live_nstar_7d3c••••9a81",
        scope: "admin:org · read:audit",
        lastUsed: "1m",
      },
      {
        id: "ci-deployer",
        name: "Release Pipeline",
        masked: "sk_live_nstar_1a04••••5f62",
        scope: "write:deployments",
        lastUsed: "34m",
      },
    ],
    invoices: [
      { id: "INV-2026-11", period: "2026-11-01", amount: "$1,240.00" },
      { id: "INV-2026-10", period: "2026-10-01", amount: "$1,240.00" },
      { id: "INV-2026-09", period: "2026-09-01", amount: "$1,120.00" },
    ],
  },
};

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Interactive 2026 Recessed SaaS Console Sandbox.
 *
 * Powers both the public root console (`/`) and the compact embeddable demo
 * route (`/demo/embed`). Allows prospective users to switch tenants, inspect
 * live/sample analytics, filter activity, test team invites, inspect dual-rail
 * billing, and copy API keys before signing in.
 */
export function PublicConsoleSandbox({
  initialView = "overview",
  embedded = false,
  warehouseSummary,
}: {
  initialView?: ConsoleView;
  embedded?: boolean;
  warehouseSummary?: GrowthSummary;
}) {
  const t = useTranslations("copy.publicConsole");
  const [workspaceId, setWorkspaceId] = useState<WorkspaceId>("acme-studio");
  const [view, setView] = useState<ConsoleView>(initialView);
  const [eventFilter, setEventFilter] = useState<EventCategory>("all");
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("all");
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [simulatedInvite, setSimulatedInvite] = useState(false);

  const ws = WORKSPACES[workspaceId];
  const hasLiveWarehouse = Boolean(
    warehouseSummary &&
      (warehouseSummary.totalEvents > 0 ||
        warehouseSummary.activeUsers > 0 ||
        warehouseSummary.revenue > 0),
  );

  const analyticsMetrics = useMemo(() => {
    if (hasLiveWarehouse && warehouseSummary && workspaceId === "acme-studio") {
      return {
        totalEvents: warehouseSummary.totalEvents,
        activeUsers: warehouseSummary.activeUsers,
        conversions: warehouseSummary.conversions,
        revenue30d: Math.round(warehouseSummary.revenue * 30),
        isLive: true,
      };
    }
    return {
      totalEvents: ws.totalEvents,
      activeUsers: ws.activeUsers,
      conversions: ws.conversions,
      revenue30d: ws.revenue30d,
      isLive: false,
    };
  }, [hasLiveWarehouse, warehouseSummary, workspaceId, ws]);

  const events = useMemo(
    () => [
      {
        id: "deploy",
        category: "api" as const,
        title: t("overview.events.deploy.title"),
        meta: t("overview.events.deploy.meta"),
        status: t("overview.events.deploy.status"),
        tone: "green-subtle" as const,
        time: t("overview.events.deploy.time"),
      },
      {
        id: "sso",
        category: "auth" as const,
        title: t("overview.events.sso.title"),
        meta: t("overview.events.sso.meta"),
        status: t("overview.events.sso.status"),
        tone: "blue-subtle" as const,
        time: t("overview.events.sso.time"),
      },
      {
        id: "invoice",
        category: "billing" as const,
        title: t("overview.events.invoice.title"),
        meta: t("overview.events.invoice.meta"),
        status: t("overview.events.invoice.status"),
        tone: "gray-subtle" as const,
        time: t("overview.events.invoice.time"),
      },
      {
        id: "webhook",
        category: "api" as const,
        title: t("overview.events.webhook.title"),
        meta: t("overview.events.webhook.meta"),
        status: t("overview.events.webhook.status"),
        tone: "green-subtle" as const,
        time: t("overview.events.webhook.time"),
      },
      {
        id: "key",
        category: "auth" as const,
        title: t("overview.events.key.title"),
        meta: t("overview.events.key.meta"),
        status: t("overview.events.key.status"),
        tone: "blue-subtle" as const,
        time: t("overview.events.key.time"),
      },
    ],
    [t],
  );

  const visibleEvents = useMemo(
    () => (eventFilter === "all" ? events : events.filter((e) => e.category === eventFilter)),
    [events, eventFilter],
  );

  const members = useMemo(() => {
    const base = [
      {
        id: "aria",
        initials: "AC",
        name: t("team.members.aria"),
        handle: `aria@${ws.slug}.example`,
        role: t("team.roles.owner"),
        isAdmin: true,
        mfa: true,
        pending: false,
      },
      {
        id: "marcus",
        initials: "MV",
        name: t("team.members.marcus"),
        handle: `marcus@${ws.slug}.example`,
        role: t("team.roles.admin"),
        isAdmin: true,
        mfa: true,
        pending: false,
      },
      {
        id: "sora",
        initials: "ST",
        name: t("team.members.sora"),
        handle: `sora@${ws.slug}.example`,
        role: t("team.roles.developer"),
        isAdmin: false,
        mfa: true,
        pending: false,
      },
      {
        id: "elena",
        initials: "ER",
        name: t("team.members.elena"),
        handle: `elena@${ws.slug}.example`,
        role: t("team.roles.viewer"),
        isAdmin: false,
        mfa: false,
        pending: false,
      },
    ];
    if (simulatedInvite) {
      base.unshift({
        id: "david",
        initials: "DP",
        name: t("team.members.david"),
        handle: `david@${ws.slug}.example`,
        role: t("team.roles.developer"),
        isAdmin: false,
        mfa: false,
        pending: true,
      });
    }
    if (memberFilter === "admins") return base.filter((m) => m.isAdmin);
    if (memberFilter === "mfa") return base.filter((m) => m.mfa);
    return base;
  }, [memberFilter, simulatedInvite, t, ws.slug]);

  const auditRows = useMemo(
    () => [
      {
        id: "passkey",
        action: t("security.auditRows.passkey.action"),
        target: t("security.auditRows.passkey.target"),
        time: t("security.auditRows.passkey.time"),
      },
      {
        id: "role",
        action: t("security.auditRows.role.action"),
        target: t("security.auditRows.role.target"),
        time: t("security.auditRows.role.time"),
      },
      {
        id: "webhook",
        action: t("security.auditRows.webhook.action"),
        target: t("security.auditRows.webhook.target"),
        time: t("security.auditRows.webhook.time"),
      },
      {
        id: "export",
        action: t("security.auditRows.export.action"),
        target: t("security.auditRows.export.target"),
        time: t("security.auditRows.export.time"),
      },
    ],
    [t],
  );

  const navItems: Array<{ id: ConsoleView; label: string; icon: typeof Gauge }> = [
    { id: "overview", label: t("tabs.overview"), icon: Gauge },
    { id: "analytics", label: t("tabs.analytics"), icon: BarChart },
    { id: "team", label: t("tabs.team"), icon: Users },
    { id: "billing", label: t("tabs.billing"), icon: CreditCard },
    { id: "security", label: t("tabs.security"), icon: Key },
  ];

  const seatPct = Math.min(100, Math.round((ws.seatsUsed / ws.seatsTotal) * 100));
  const displayedMrr = billingCycle === "yearly" ? ws.mrrYearly : ws.mrrMonthly;

  return (
    <div className="flex min-h-dvh flex-col bg-muted/40 text-foreground">
      {!embedded ? (
        <header className="sticky top-0 z-[var(--layer-nav)] border-b border-border bg-background/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/"
                aria-label={webBrandLabels.homeLink}
                className="inline-flex shrink-0 items-center rounded-[var(--radius-sm)]"
              >
                <BrandLogo variant="horizontal" className="h-6 w-32" />
              </Link>
              <Badge variant="green-subtle" size="sm" className="hidden sm:inline-flex">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                {t("sandboxBadge")}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <LocaleSwitcher />
              <ThemeToggle compact />
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/sign-in">{t("signIn")}</Link>
              </Button>
              <Button asChild variant="ink" size="sm">
                <Link href="/workspace">
                  {t("openWorkspace")}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </header>
      ) : null}

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-3 sm:p-5"
      >
        <Tabs
          value={view}
          onValueChange={(next) => setView(next as ConsoleView)}
          className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]"
        >
          {/* Recessed workspace navigation rail */}
          <aside className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    aria-label={t("switchWorkspace")}
                    className="h-11 w-full justify-between rounded-[var(--radius-lg)] bg-card px-3 text-start shadow-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-primary text-xs font-medium text-primary-foreground">
                        {ws.initials}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {ws.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {t(ws.planKey)}
                        </span>
                      </span>
                    </span>
                    <ChevronUpDown
                      size={15}
                      aria-hidden="true"
                      className="shrink-0 text-muted-foreground"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                    {t("workspacesLabel")}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {Object.values(WORKSPACES).map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => {
                        setWorkspaceId(item.id);
                        setSimulatedInvite(false);
                      }}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-muted text-xs font-medium text-foreground">
                          {item.initials}
                        </span>
                        <span className="truncate">{item.name}</span>
                      </span>
                      <Check
                        size={14}
                        aria-hidden="true"
                        className={item.id === workspaceId ? "opacity-100" : "opacity-0"}
                      />
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <TabsList
                variant="secondary"
                aria-label={t("navAria")}
                className="flex w-full gap-1 bg-transparent p-0 lg:flex-col lg:items-stretch"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <TabsTrigger
                      key={item.id}
                      value={item.id}
                      icon={<Icon size={15} aria-hidden="true" />}
                      className="h-9 justify-start rounded-[var(--radius-md)] px-3 text-sm lg:w-full"
                    >
                      {item.label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            {!embedded ? (
              <div className="hidden rounded-[var(--radius-lg)] border border-border bg-card p-4 lg:block">
                <p className="text-sm font-medium text-foreground">{t("ctaCard.title")}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t("ctaCard.body")}
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3 w-full">
                  <Link href="/sign-in">
                    {t("ctaCard.action")}
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ) : null}
          </aside>

          {/* Elevated recessed workspace sheet */}
          <div className="min-w-0 overflow-hidden rounded-[var(--radius-xl)] border border-border bg-card shadow-ambient-sm">
            {embedded ? (
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
                <BrandLogo variant="horizontal" className="h-5 w-28" />
                <Badge variant="outline" size="sm">
                  {analyticsMetrics.isLive ? t("liveDataBadge") : t("sampleDataBadge")}
                </Badge>
              </div>
            ) : null}

            {/* OVERVIEW */}
            <TabsContent value="overview" className="m-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div>
                  <h1 className="font-heading text-lg tracking-tight text-foreground">
                    {t("overview.title")}
                  </h1>
                  <p className="text-xs text-muted-foreground">{t("overview.subtitle")}</p>
                </div>
                <Badge variant="outline" size="sm">
                  {ws.name} · {t(ws.planKey)}
                </Badge>
              </div>

              <div className="grid grid-cols-2 divide-x divide-y divide-border border-b border-border xl:grid-cols-4 xl:divide-y-0">
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("overview.stats.members")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {ws.seatsUsed}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("overview.stats.deltaSeats")}
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("overview.stats.requests")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {ws.requests30d}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("overview.stats.deltaRequests")}
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("overview.stats.latency")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {ws.p95Latency}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("overview.stats.deltaLatency")}
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("overview.stats.mrr")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {formatUsd(ws.mrrMonthly)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("overview.stats.deltaMrr")}
                  </p>
                </div>
              </div>

              {/* 14-day request bar visualization */}
              <div className="border-b border-border px-6 py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-sm text-foreground">{t("overview.chartTitle")}</h2>
                    <p className="text-xs text-muted-foreground">{t("overview.chartSubtitle")}</p>
                  </div>
                  <Badge variant="gray-subtle" size="sm">
                    {t("sampleDataBadge")}
                  </Badge>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-5 flex h-28 items-end gap-1.5 rounded-[var(--radius-md)] border border-border bg-muted/30 p-3"
                >
                  {ws.bars.map((pct, index) => (
                    <div key={index} className="flex h-full flex-1 items-end">
                      <div
                        className="w-full rounded-t-[var(--radius-sm)] bg-primary/80 transition-colors duration-micro hover:bg-primary"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{t("overview.chartStart")}</span>
                  <span>{t("overview.chartEnd")}</span>
                </div>
              </div>

              {/* Filterable activity stream */}
              <div className="px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm text-foreground">{t("overview.feedTitle")}</h2>
                  <ToggleGroup
                    type="single"
                    value={eventFilter}
                    onValueChange={(next) => {
                      if (next === "all" || next === "auth" || next === "billing" || next === "api") {
                        setEventFilter(next);
                      }
                    }}
                    className="rounded-full"
                    aria-label={t("overview.feedTitle")}
                  >
                    {(["all", "auth", "billing", "api"] as const).map((cat) => (
                      <ToggleGroupItem
                        key={cat}
                        value={cat}
                        className="rounded-full px-3 text-xs"
                      >
                        {t(`overview.filters.${cat}`)}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>

                <ul className="mt-4 divide-y divide-border rounded-[var(--radius-lg)] border border-border">
                  {visibleEvents.map((event) => (
                    <li
                      key={event.id}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{event.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{event.meta}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <Badge variant={event.tone} size="sm">
                          {event.status}
                        </Badge>
                        <span className="hidden w-16 text-end text-xs text-muted-foreground tabular-nums sm:inline">
                          {event.time}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </TabsContent>

            {/* ANALYTICS */}
            <TabsContent value="analytics" className="m-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div>
                  <h1 className="font-heading text-lg tracking-tight text-foreground">
                    {t("analytics.title")}
                  </h1>
                  <p className="text-xs text-muted-foreground">{t("analytics.subtitle")}</p>
                </div>
                <Badge variant={analyticsMetrics.isLive ? "green-subtle" : "outline"} size="sm">
                  {analyticsMetrics.isLive ? t("liveDataBadge") : t("sampleDataBadge")}
                </Badge>
              </div>

              <div className="grid grid-cols-2 divide-x divide-y divide-border border-b border-border xl:grid-cols-4 xl:divide-y-0">
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("analytics.totalEvents")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {analyticsMetrics.totalEvents.toLocaleString()}
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("analytics.activeUsers")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {analyticsMetrics.activeUsers.toLocaleString()}
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("analytics.conversions")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {analyticsMetrics.conversions.toLocaleString()}
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="text-xs text-muted-foreground">{t("analytics.projectedRevenue")}</p>
                  <p className="mt-1.5 font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {formatUsd(analyticsMetrics.revenue30d)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <div className="p-6">
                  <h2 className="text-sm text-foreground">{t("analytics.regionsTitle")}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("analytics.regionsSubtitle")}
                  </p>
                  <div className="mt-5 space-y-4">
                    {ws.regions.map((region) => (
                      <div key={region.key}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">
                            {t(`analytics.${region.key}`)}
                          </span>
                          <span className="text-muted-foreground tabular-nums">{region.pct}%</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full bg-primary ${region.widthClass}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6">
                  <h2 className="text-sm text-foreground">{t("analytics.endpointsTitle")}</h2>
                  <div className="mt-4 overflow-hidden rounded-[var(--radius-lg)] border border-border">
                    <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_4rem_4rem] border-b border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      <span>{t("analytics.colEndpoint")}</span>
                      <span className="text-end">{t("analytics.colCalls")}</span>
                      <span className="text-end">{t("analytics.colLatency")}</span>
                      <span className="text-end">{t("analytics.colSuccess")}</span>
                    </div>
                    <ul className="divide-y divide-border text-xs">
                      {ws.endpoints.map((ep) => (
                        <li
                          key={ep.path}
                          className="grid grid-cols-[minmax(0,1fr)_4.5rem_4rem_4rem] items-center gap-2 px-3 py-2.5"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Badge variant="outline" size="sm" className="font-mono">
                              {ep.method}
                            </Badge>
                            <span className="truncate font-mono text-foreground">{ep.path}</span>
                          </span>
                          <span className="text-end text-foreground tabular-nums">{ep.calls}</span>
                          <span className="text-end text-muted-foreground tabular-nums">
                            {ep.p95}
                          </span>
                          <span className="text-end text-foreground tabular-nums">{ep.ok}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* TEAM */}
            <TabsContent value="team" className="m-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div>
                  <h1 className="font-heading text-lg tracking-tight text-foreground">
                    {t("team.title")}
                  </h1>
                  <p className="text-xs text-muted-foreground">{t("team.subtitle")}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={simulatedInvite ? "outline" : "ink"}
                  onClick={() => setSimulatedInvite((prev) => !prev)}
                >
                  {simulatedInvite ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Plus size={14} aria-hidden="true" />
                  )}
                  {simulatedInvite ? t("team.invitedButton") : t("team.inviteButton")}
                </Button>
              </div>

              <div className="p-6">
                <ToggleGroup
                  type="single"
                  value={memberFilter}
                  onValueChange={(next) => {
                    if (next === "all" || next === "admins" || next === "mfa") {
                      setMemberFilter(next);
                    }
                  }}
                  className="rounded-full"
                  aria-label={t("team.title")}
                >
                  <ToggleGroupItem value="all" className="rounded-full px-3 text-xs">
                    {t("team.filterAll")}
                  </ToggleGroupItem>
                  <ToggleGroupItem value="admins" className="rounded-full px-3 text-xs">
                    {t("team.filterAdmins")}
                  </ToggleGroupItem>
                  <ToggleGroupItem value="mfa" className="rounded-full px-3 text-xs">
                    {t("team.filterMfa")}
                  </ToggleGroupItem>
                </ToggleGroup>

                <ul className="mt-4 divide-y divide-border rounded-[var(--radius-lg)] border border-border">
                  {members.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-4 px-4 py-3.5 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-medium text-foreground">
                          {member.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{member.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{member.handle}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        {member.pending ? (
                          <Badge variant="amber-subtle" size="sm">
                            {t("team.pendingInvite")}
                          </Badge>
                        ) : member.mfa ? (
                          <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
                            <ShieldCheck size={14} aria-hidden="true" className="text-foreground" />
                            {t("team.mfaOn")}
                          </span>
                        ) : null}
                        <Badge variant="outline" size="sm">
                          {member.role}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </TabsContent>

            {/* BILLING */}
            <TabsContent value="billing" className="m-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div>
                  <h1 className="font-heading text-lg tracking-tight text-foreground">
                    {t("billing.title")}
                  </h1>
                  <p className="text-xs text-muted-foreground">{t("billing.subtitle")}</p>
                </div>
                <ToggleGroup
                  type="single"
                  value={billingCycle}
                  onValueChange={(next) => {
                    if (next === "monthly" || next === "yearly") setBillingCycle(next);
                  }}
                  className="rounded-full"
                  aria-label={t("billing.title")}
                >
                  <ToggleGroupItem value="monthly" className="rounded-full px-3 text-xs">
                    {t("billing.monthly")}
                  </ToggleGroupItem>
                  <ToggleGroupItem value="yearly" className="rounded-full px-3 text-xs">
                    {t("billing.yearly")}
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>

              <div className="space-y-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-border bg-muted/30 p-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-base font-medium text-foreground">
                        {ws.name} · {t(ws.planKey)}
                      </p>
                      <Badge variant="green-subtle" size="sm">
                        {t("billing.activeBadge")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {billingCycle === "yearly"
                        ? t("billing.renewalYearly")
                        : t("billing.renewalMonthly")}
                    </p>
                  </div>
                  <p className="font-heading text-3xl tracking-tight text-foreground tabular-nums">
                    {formatUsd(displayedMrr)}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{t("billing.seatsLabel")}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {ws.seatsUsed} / {ws.seatsTotal}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-flow"
                      style={{ width: `${seatPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-[var(--radius-lg)] border border-border px-4 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {t("billing.primaryRail")}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">•••• 4242</p>
                    </div>
                    <Badge variant="outline" size="sm">
                      <CheckCircle size={12} aria-hidden="true" />
                      {t("billing.defaultBadge")}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-[var(--radius-lg)] border border-border px-4 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {t("billing.localRail")}
                      </p>
                      <p className="text-xs text-muted-foreground">{t("billing.localRailDesc")}</p>
                    </div>
                    <Badge variant="green-subtle" size="sm">
                      {t("billing.readyBadge")}
                    </Badge>
                  </div>
                </div>

                <div>
                  <h2 className="text-sm text-foreground">{t("billing.invoicesTitle")}</h2>
                  <ul className="mt-3 divide-y divide-border rounded-[var(--radius-lg)] border border-border text-sm">
                    {ws.invoices.map((inv) => (
                      <li
                        key={inv.id}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs text-foreground">{inv.id}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {inv.period}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-foreground tabular-nums">
                            {inv.amount}
                          </span>
                          <Badge variant="green-subtle" size="sm">
                            {t("billing.paidBadge")}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </TabsContent>

            {/* SECURITY: API KEYS & AUDIT */}
            <TabsContent value="security" className="m-0">
              <div className="border-b border-border px-6 py-4">
                <h1 className="font-heading text-lg tracking-tight text-foreground">
                  {t("security.title")}
                </h1>
                <p className="text-xs text-muted-foreground">{t("security.subtitle")}</p>
              </div>

              <div className="space-y-6 p-6">
                <div>
                  <h2 className="text-sm text-foreground">{t("security.keysTitle")}</h2>
                  <ul className="mt-3 divide-y divide-border rounded-[var(--radius-lg)] border border-border">
                    {ws.keys.map((keyItem) => (
                      <li
                        key={keyItem.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">{keyItem.name}</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                            {keyItem.masked} · {keyItem.scope}
                          </p>
                        </div>
                        <CopyButton
                          value={keyItem.masked}
                          label={t("security.copyLabel")}
                          copiedLabel={t("security.copiedLabel")}
                          variant="outline"
                          size="sm"
                          showToast={false}
                        />
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h2 className="text-sm text-foreground">{t("security.auditTitle")}</h2>
                  <ul className="mt-3 divide-y divide-border rounded-[var(--radius-lg)] border border-border">
                    {auditRows.map((row) => (
                      <li
                        key={row.id}
                        className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{row.action}</p>
                          <p className="truncate text-xs text-muted-foreground">{row.target}</p>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                          {row.time}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </main>
    </div>
  );
}
