"use client";

import { BrandMark } from "@nebutra/brand";
import { CheckCircle, CreditCard, Gauge, ShieldCheck, Users } from "@nebutra/icons";
import { Badge, Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import { useTranslations } from "next-intl";

type PreviewTab = "overview" | "members" | "billing";

/**
 * Interactive workspace frame rendered inside the starter hero.
 *
 * Uses semantic `@nebutra/tokens` surfaces, hairlines and radii throughout so
 * the preview tracks the project's active design language and color mode.
 * Replace with a real screenshot or embed once your product is live.
 */
export function StarterProductPreview({ brandName }: { brandName: string }) {
  const t = useTranslations("site.preview");

  const stats = [
    {
      id: "seats",
      label: t("overview.stats.seats.label"),
      value: "24",
      delta: t("overview.stats.seats.delta"),
    },
    {
      id: "uptime",
      label: t("overview.stats.uptime.label"),
      value: "99.98%",
      delta: t("overview.stats.uptime.delta"),
    },
    {
      id: "events",
      label: t("overview.stats.events.label"),
      value: "42.8k",
      delta: t("overview.stats.events.delta"),
    },
  ] as const;

  const activity = [
    {
      id: "deploy",
      title: t("overview.activity.deploy.title"),
      meta: t("overview.activity.deploy.meta"),
      status: t("overview.activity.deploy.status"),
      tone: "green-subtle" as const,
      time: t("overview.activity.deploy.time"),
    },
    {
      id: "sso",
      title: t("overview.activity.sso.title"),
      meta: t("overview.activity.sso.meta"),
      status: t("overview.activity.sso.status"),
      tone: "blue-subtle" as const,
      time: t("overview.activity.sso.time"),
    },
    {
      id: "invoice",
      title: t("overview.activity.invoice.title"),
      meta: t("overview.activity.invoice.meta"),
      status: t("overview.activity.invoice.status"),
      tone: "gray-subtle" as const,
      time: t("overview.activity.invoice.time"),
    },
    {
      id: "webhook",
      title: t("overview.activity.webhook.title"),
      meta: t("overview.activity.webhook.meta"),
      status: t("overview.activity.webhook.status"),
      tone: "green-subtle" as const,
      time: t("overview.activity.webhook.time"),
    },
  ];

  const members = [
    {
      id: "aria",
      initials: "AC",
      name: t("members.rows.aria.name"),
      email: "aria@acme.example",
      role: t("members.roles.owner"),
      mfa: true,
    },
    {
      id: "marcus",
      initials: "MV",
      name: t("members.rows.marcus.name"),
      email: "marcus@acme.example",
      role: t("members.roles.admin"),
      mfa: true,
    },
    {
      id: "sora",
      initials: "ST",
      name: t("members.rows.sora.name"),
      email: "sora@acme.example",
      role: t("members.roles.member"),
      mfa: true,
    },
    {
      id: "elena",
      initials: "ER",
      name: t("members.rows.elena.name"),
      email: "elena@acme.example",
      role: t("members.roles.member"),
      mfa: false,
    },
  ];

  const navItems: Array<{ id: PreviewTab; label: string; icon: typeof Gauge }> = [
    { id: "overview", label: t("tabs.overview"), icon: Gauge },
    { id: "members", label: t("tabs.members"), icon: Users },
    { id: "billing", label: t("tabs.billing"), icon: CreditCard },
  ];

  return (
    <div className="hero-visual mx-auto mt-10 max-w-content md:mt-12">
      <div className="rounded-[var(--radius-xl)] border border-border bg-muted/40 p-1.5 shadow-ambient-sm">
        <Tabs
          defaultValue="overview"
          className="grid grid-cols-1 gap-1.5 md:grid-cols-[12.5rem_1fr]"
        >
          {/* Recessed navigation rail */}
          <aside className="flex flex-col justify-between gap-4 p-2.5">
            <div>
              <div className="flex items-center justify-between gap-2 px-1.5 pb-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-card text-foreground">
                    <BrandMark size={14} />
                  </span>
                  <span className="truncate text-sm font-medium text-foreground">{brandName}</span>
                </div>
                <Badge variant="outline" size="sm">
                  {t("environment")}
                </Badge>
              </div>

              <TabsList
                variant="secondary"
                aria-label={t("navAria")}
                className="flex w-full gap-1 bg-transparent p-0 md:flex-col md:items-stretch"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <TabsTrigger
                      key={item.id}
                      value={item.id}
                      className="flex-1 justify-start gap-2 rounded-[var(--radius-md)] px-2.5 text-sm md:flex-none"
                    >
                      <Icon size={15} aria-hidden="true" className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            <div className="hidden items-center gap-2 rounded-[var(--radius-md)] border border-border/70 bg-card/70 px-2.5 py-2 text-xs text-muted-foreground md:flex">
              <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />
              <span className="truncate">{t("statusHealthy")}</span>
            </div>
          </aside>

          {/* Elevated workspace surface */}
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card">
            <TabsContent value="overview" className="m-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                <div>
                  <p className="text-sm font-medium text-foreground">{t("overview.heading")}</p>
                  <p className="text-xs text-muted-foreground">{t("overview.subheading")}</p>
                </div>
                <Badge variant="green-subtle" size="sm">
                  {t("overview.liveBadge")}
                </Badge>
              </div>

              <div className="grid grid-cols-1 divide-y divide-border border-b border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {stats.map((stat) => (
                  <div key={stat.id} className="px-5 py-4">
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="font-heading text-2xl tracking-tight text-foreground tabular-nums">
                        {stat.value}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {stat.delta}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <ul className="divide-y divide-border">
                {activity.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{item.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <Badge variant={item.tone} size="sm">
                        {item.status}
                      </Badge>
                      <span className="hidden w-14 text-end text-xs text-muted-foreground tabular-nums sm:inline">
                        {item.time}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="members" className="m-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                <div>
                  <p className="text-sm font-medium text-foreground">{t("members.heading")}</p>
                  <p className="text-xs text-muted-foreground">{t("members.subheading")}</p>
                </div>
                <Badge variant="outline" size="sm">
                  {t("members.countBadge")}
                </Badge>
              </div>

              <ul className="divide-y divide-border">
                {members.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-medium text-foreground">
                        {member.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{member.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      {member.mfa ? (
                        <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
                          <ShieldCheck size={14} aria-hidden="true" className="text-foreground" />
                          {t("members.mfaVerified")}
                        </span>
                      ) : null}
                      <Badge variant="outline" size="sm">
                        {member.role}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="billing" className="m-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                <div>
                  <p className="text-sm font-medium text-foreground">{t("billing.heading")}</p>
                  <p className="text-xs text-muted-foreground">{t("billing.subheading")}</p>
                </div>
                <Badge variant="green-subtle" size="sm">
                  {t("billing.statusActive")}
                </Badge>
              </div>

              <div className="space-y-5 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-4 rounded-[var(--radius-md)] border border-border bg-muted/30 p-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">{t("billing.planName")}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t("billing.renewalNote")}
                    </p>
                  </div>
                  <p className="font-heading text-2xl tracking-tight text-foreground tabular-nums">
                    {t("billing.amount")}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{t("billing.seatsLabel")}</span>
                    <span className="text-muted-foreground tabular-nums">24 / 30</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-4/5 rounded-full bg-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-border px-3.5 py-3">
                    <div>
                      <p className="text-xs font-medium text-foreground">
                        {t("billing.primaryMethod")}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">•••• 4242</p>
                    </div>
                    <CheckCircle size={16} aria-hidden="true" className="text-foreground" />
                  </div>
                  <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-border px-3.5 py-3">
                    <div>
                      <p className="text-xs font-medium text-foreground">
                        {t("billing.localMethod")}
                      </p>
                      <p className="text-xs text-muted-foreground">{t("billing.localMethodSub")}</p>
                    </div>
                    <Badge variant="outline" size="sm">
                      {t("billing.readyBadge")}
                    </Badge>
                  </div>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
