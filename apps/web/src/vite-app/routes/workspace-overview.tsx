import { useAuthContext } from "@nebutra/auth/react/context";
import { ArrowRight, Buildings, CreditCard, Shield, Sparkles, User } from "@nebutra/icons";
import { EmptyState, Metric, MetricStrip, PageHeader } from "@nebutra/ui/layout";
import { Badge, Button, Card, Skeleton, Table } from "@nebutra/ui/primitives";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useFormatter, useTranslations } from "next-intl";
import { queryKeys } from "@/lib/query-keys";
import {
  getBillingOrders,
  getBillingSelfService,
  getCreditBalance,
  resolveOrderDisplayState,
} from "@/vite-app/billing/billing-api";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import {
  isLocalPreview,
  readPreviewCapabilities,
  summarizeCapabilities,
} from "@/vite-app/preview-capabilities";
import { useOrgRoleLabel } from "@/vite-app/settings/role";
import { signedInSessionsQueryOptions } from "@/vite-app/settings/security-panel";
import { useWorkspaceShell } from "@/vite-app/workspace-context";

const PRODUCT = "app";

function formatPlanTier(tier: string | undefined, t: ReturnType<typeof useAppCopy>): string {
  const normalized = tier?.toUpperCase();
  if (normalized === "PRO") return t("metrics.planPro");
  if (normalized === "ENTERPRISE") return t("metrics.planEnterprise");
  return t("metrics.planFree");
}

function orderStatusBadgeVariant(
  state: string,
): "green-subtle" | "amber-subtle" | "gray-subtle" | "red-subtle" {
  if (state === "PAID") return "green-subtle";
  if (state === "PENDING" || state === "CREDITING") return "amber-subtle";
  if (state === "EXPIRED") return "red-subtle";
  return "gray-subtle";
}

export function WorkspaceOverview() {
  const { user, organization, membership } = useAuthContext();
  const { resolvingWorkspace } = useWorkspaceShell();
  const t = useAppCopy("overview");
  const tOrders = useTranslations("billing.orders");
  const tMethods = useTranslations("billing.checkout.methods");
  const format = useFormatter();
  const roleLabel = useOrgRoleLabel(membership?.role);

  const selfService = useQuery({
    queryKey: queryKeys.billingSelfService.detail(PRODUCT),
    queryFn: () => getBillingSelfService(PRODUCT),
    enabled: !resolvingWorkspace,
    retry: false,
  });

  const credits = useQuery({
    queryKey: ["billing", "credits", "balance", PRODUCT, organization?.id ?? "personal"] as const,
    queryFn: ({ signal }) => getCreditBalance(PRODUCT, signal),
    enabled: !resolvingWorkspace && Boolean(organization?.id),
    retry: false,
  });

  const orders = useQuery({
    queryKey: ["billing", "orders", "recent", organization?.id ?? "personal"] as const,
    queryFn: ({ signal }) => getBillingOrders(5, signal),
    enabled: !resolvingWorkspace,
    retry: false,
  });

  const sessions = useQuery({
    ...signedInSessionsQueryOptions(),
    retry: false,
  });

  const previewCaps = isLocalPreview() ? readPreviewCapabilities() : null;
  const capSummary = summarizeCapabilities(previewCaps);

  const greetingName = user?.name?.trim() || user?.email?.split("@")[0] || "";
  const title = greetingName ? t("greeting", { name: greetingName }) : t("title");

  const planTier = formatPlanTier(selfService.data?.plan?.tier, t);
  const planEndsAt = selfService.data?.plan?.endsAt
    ? format.dateTime(new Date(selfService.data.plan.endsAt), { dateStyle: "medium" })
    : null;

  const quickCards = [
    {
      key: "workspace",
      to: "/settings" as const,
      search: { tab: "workspace" as const },
      icon: Buildings,
      title: t("cards.workspaceTitle"),
      body: t("cards.workspaceBody"),
    },
    {
      key: "billing",
      to: "/billing" as const,
      search: undefined,
      icon: CreditCard,
      title: t("cards.billingTitle"),
      body: t("cards.billingBody"),
    },
    {
      key: "profile",
      to: "/settings" as const,
      search: { tab: "profile" as const },
      icon: User,
      title: t("cards.profileTitle"),
      body: t("cards.profileBody"),
    },
    {
      key: "security",
      to: "/settings" as const,
      search: { tab: "security" as const },
      icon: Shield,
      title: t("cards.securityTitle"),
      body: t("cards.securityBody"),
    },
  ];

  return (
    <section className="space-y-8" aria-label={t("title")}>
      <PageHeader
        title={title}
        description={t("description")}
        actions={
          <Button asChild size="sm" variant="ink">
            <Link to="/billing">
              {t("primaryAction")}
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      {/* Local preview capability banner — shown only during `pnpm dev` */}
      {previewCaps ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-neutral-2/60 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{t("previewBannerTitle")}</p>
              <p className="text-xs tabular-nums text-neutral-11">
                {t("previewBannerBody", capSummary)}
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0 whitespace-nowrap">
            <Link to="/welcome">
              {t("previewBannerCta")}
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : null}

      {/* Always-visible 4-cell KPI strip */}
      <MetricStrip columns={4}>
        <Metric
          label={t("metrics.workspaceLabel")}
          value={
            resolvingWorkspace ? (
              <Skeleton width={120} height={28} />
            ) : (
              <span className="block truncate text-xl font-semibold">
                {organization?.name ?? t("metrics.workspacePersonal")}
              </span>
            )
          }
          aside={
            roleLabel ? (
              <Badge variant="owner" size="sm" className="shrink-0 whitespace-nowrap">
                {roleLabel}
              </Badge>
            ) : null
          }
          footnote={organization?.slug ?? t("metrics.workspacePersonalHint")}
        />

        <Metric
          label={t("metrics.planLabel")}
          value={
            resolvingWorkspace || selfService.isPending ? (
              <Skeleton width={76} height={28} />
            ) : (
              planTier
            )
          }
          footnote={
            planEndsAt
              ? t("metrics.planActiveUntil", { date: planEndsAt })
              : t("metrics.planFreeHint")
          }
        />

        <Metric
          label={t("metrics.creditsLabel")}
          value={
            resolvingWorkspace || (Boolean(organization?.id) && credits.isPending) ? (
              <Skeleton width={84} height={28} />
            ) : credits.data ? (
              credits.data.formatted
            ) : (
              "—"
            )
          }
          unit={credits.data ? t("metrics.creditsUnit") : undefined}
          footnote={
            credits.isError || (!organization?.id && !resolvingWorkspace)
              ? t("metrics.creditsUnavailable")
              : t("metrics.creditsHint")
          }
        />

        <Metric
          label={t("metrics.sessionsLabel")}
          value={
            sessions.isPending ? (
              <Skeleton width={40} height={28} />
            ) : sessions.data ? (
              sessions.data.sessions.length
            ) : (
              "—"
            )
          }
          aside={
            <Link
              to="/settings"
              search={{ tab: "security" }}
              className="shrink-0 whitespace-nowrap text-xs font-medium text-neutral-11 transition-colors hover:text-foreground"
            >
              {t("metrics.sessionsManage")}
            </Link>
          }
          footnote={t("metrics.sessionsHint")}
        />
      </MetricStrip>

      {/* Workspace areas grid */}
      <div className="space-y-4">
        <div className="min-w-0">
          <p className="text-base font-medium text-foreground">{t("quickLinksTitle")}</p>
          <p className="mt-1 text-sm text-neutral-11">{t("quickLinksDescription")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickCards.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                to={item.to}
                search={item.search}
                className="group flex min-w-0 items-start gap-3.5 rounded-xl border border-border bg-card p-5 transition-colors hover:border-neutral-8 hover:bg-neutral-2/50"
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-neutral-2 text-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {item.title}
                    </span>
                    <ArrowRight
                      className="size-3.5 shrink-0 text-neutral-11 transition-colors group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-sm text-neutral-11">{item.body}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent billing orders panel (5-state: Skeleton / Populated / Empty / Error) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-base font-medium text-foreground">{t("recentOrdersTitle")}</p>
            <p className="mt-1 text-sm text-neutral-11">{t("recentOrdersDescription")}</p>
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0 whitespace-nowrap">
            <Link to="/billing">{t("recentOrdersViewAll")}</Link>
          </Button>
        </div>

        {resolvingWorkspace || orders.isPending ? (
          <Card padding="md" className="space-y-3">
            <Skeleton width="100%" height={36} />
            <Skeleton width="100%" height={36} />
            <Skeleton width="100%" height={36} />
          </Card>
        ) : orders.isError ? (
          <Card padding="md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{t("recentOrdersErrorTitle")}</p>
                <p className="mt-1 text-sm text-neutral-11">{t("recentOrdersErrorBody")}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void orders.refetch()}
              >
                {t("retry")}
              </Button>
            </div>
          </Card>
        ) : orders.data.length === 0 ? (
          <EmptyState
            preview="table"
            title={t("recentOrdersEmptyTitle")}
            description={t("recentOrdersEmptyBody")}
          />
        ) : (
          <Card className="overflow-hidden p-0">
            <Table bare>
              <Table.Header>
                <Table.Row>
                  <Table.Head>{tOrders("columns.date")}</Table.Head>
                  <Table.Head>{tOrders("columns.item")}</Table.Head>
                  <Table.Head>{tOrders("columns.method")}</Table.Head>
                  <Table.Head alignment="end">{tOrders("columns.amount")}</Table.Head>
                  <Table.Head>{tOrders("columns.status")}</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {orders.data.map((order) => {
                  const state = resolveOrderDisplayState(order);
                  const methodLabel = ["card", "alipay", "wechat"].includes(order.method)
                    ? tMethods(`${order.method}.title`)
                    : order.method;
                  return (
                    <Table.Row key={order.id}>
                      <Table.Cell className="whitespace-nowrap tabular-nums text-neutral-11">
                        {format.dateTime(new Date(order.createdAt), {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </Table.Cell>
                      <Table.Cell className="font-medium text-foreground">{order.name}</Table.Cell>
                      <Table.Cell className="text-neutral-11">{methodLabel}</Table.Cell>
                      <Table.Cell alignment="end" className="tabular-nums font-medium">
                        {format.number(order.amountMinor / 100, {
                          style: "currency",
                          currency: order.currency,
                        })}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge
                          variant={orderStatusBadgeVariant(state)}
                          size="sm"
                          className="shrink-0 whitespace-nowrap"
                        >
                          {tOrders(`status.${state}`)}
                        </Badge>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table>
          </Card>
        )}
      </div>
    </section>
  );
}
