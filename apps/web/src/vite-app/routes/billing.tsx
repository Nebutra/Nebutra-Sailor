import { brand } from "@nebutra/brand/metadata";
import {
  CheckCircle,
  CreditCard,
  Information,
  RefreshClockwise,
  ShieldOff,
  Sparkles,
} from "@nebutra/icons";
import {
  EmptyState,
  Metric,
  MetricStrip,
  PageHeader,
  SettingsSection,
  SettingsSectionFooter,
} from "@nebutra/ui/layout";
import { Badge, Button, Card, CopyButton, Skeleton, Table } from "@nebutra/ui/primitives";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createRoute } from "@tanstack/react-router";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import {
  type LiveMethod,
  methodsFor,
  type PaymentMethod,
  walletChannel,
} from "@/lib/billing/checkout";
import { queryKeys } from "@/lib/query-keys";
import {
  type BillingOrderRow,
  BillingRequestError,
  type BillingSelfService,
  getBillingOrders,
  getBillingSelfService,
  getCreditBalance,
  getOrder,
  readReturnedOrder,
  rememberPendingOrder,
  resolveOrderDisplayState,
  type SelfServiceOffer,
  startOrder,
  verifyOrder,
} from "@/vite-app/billing/billing-api";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { isLocalPreview } from "@/vite-app/preview-capabilities";
import { useWorkspaceShell } from "@/vite-app/workspace-context";
import { rootRoute } from "./__root";

const PRODUCT = "app";
const POLL_MS = 2_000;
const RETURN_POLL_FOR_MS = 90_000;

type PlanKey = "free" | "pro_monthly" | "enterprise";

function planKeyFromTier(tier: string | undefined): PlanKey {
  const upper = tier?.toUpperCase();
  if (upper === "PRO") return "pro_monthly";
  if (upper === "ENTERPRISE") return "enterprise";
  return "free";
}

function problemOf(error: unknown): "forbidden" | "unavailable" | "rejected" {
  if (error instanceof BillingRequestError) {
    if (error.status === 401 || error.status === 403) return "forbidden";
    if (error.status === 400) return "rejected";
  }
  return "unavailable";
}

function orderBadgeVariant(
  state: string,
): "green-subtle" | "amber-subtle" | "gray-subtle" | "red-subtle" {
  if (state === "PAID") return "green-subtle";
  if (state === "PENDING" || state === "CREDITING") return "amber-subtle";
  if (state === "EXPIRED") return "red-subtle";
  return "gray-subtle";
}

function BillingSkeleton() {
  const t = useAppCopy("routeStates");
  return (
    <section aria-busy="true" aria-label={t("loadingPage")} className="space-y-8">
      <div className="space-y-2.5">
        <Skeleton width={160} height={30} />
        <Skeleton width={380} height={16} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton width="100%" height={108} className="rounded-xl" />
        <Skeleton width="100%" height={108} className="rounded-xl" />
        <Skeleton width="100%" height={108} className="rounded-xl" />
      </div>
      <Skeleton width="100%" height={84} className="rounded-xl" />
      <Skeleton width="100%" height={192} className="rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton width="100%" height={204} className="rounded-xl" />
        <Skeleton width="100%" height={204} className="rounded-xl" />
        <Skeleton width="100%" height={204} className="rounded-xl" />
      </div>
    </section>
  );
}

function CheckoutReturnBanner({ orderId }: { orderId: string }) {
  const tCheckout = useTranslations("billing.checkout");
  const queryClient = useQueryClient();
  const [startedAt] = useState(() => Date.now());

  const verify = useQuery({
    queryKey: [...queryKeys.checkoutStatus.detail(orderId), "verify"],
    queryFn: () => verifyOrder(orderId),
    retry: false,
    refetchInterval: (query) => {
      const order = query.state.data;
      if (order && order.status !== "PENDING") return false;
      if (order?.status === "PENDING" && Date.now() - startedAt > RETURN_POLL_FOR_MS) return false;
      return POLL_MS;
    },
  });

  const order = verify.data;
  const paid = order?.status === "PAID" && order.fulfilled;

  useEffect(() => {
    if (!paid) return;
    rememberPendingOrder(null);
    void queryClient.invalidateQueries({ queryKey: queryKeys.billingSelfService.all });
    void queryClient.invalidateQueries({ queryKey: ["billing", "credits"] });
    void queryClient.invalidateQueries({ queryKey: ["billing", "orders"] });
  }, [paid, queryClient]);

  const state = paid
    ? "paid"
    : order?.status === "EXPIRED"
      ? "expired"
      : verify.isError
        ? "lost"
        : "confirming";
  const Icon = paid ? CheckCircle : ShieldOff;
  const tone = paid
    ? "border-success/30 bg-success/10 text-success-strong"
    : "border-warning/30 bg-warning/10 text-warning-strong";

  return (
    <div className={`rounded-xl border p-4 ${tone}`} role="status">
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{tCheckout(`${state}.title`)}</p>
          <p className="mt-1 text-sm opacity-90">
            {state === "paid"
              ? tCheckout("paid.body", { product: brand.name })
              : tCheckout(`${state}.body`)}
          </p>
        </div>
      </div>
    </div>
  );
}

function ReadinessBanner({
  data,
  isError,
  onRetry,
}: {
  data: BillingSelfService | undefined;
  isError: boolean;
  onRetry: () => void;
}) {
  const t = useAppCopy("billing.readiness");
  const tOrders = useAppCopy("billing.orders");
  const tMethods = useTranslations("billing.checkout.methods");

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-warning/30 bg-warning/10 p-4 text-warning-strong"
      >
        <div className="flex min-w-0 items-start gap-3">
          <ShieldOff className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-medium">{t("unavailableTitle")}</p>
            <p className="mt-1 text-sm opacity-90">{t("unavailableBody")}</p>
          </div>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          {tOrders("retry")}
        </Button>
      </div>
    );
  }

  const isReady = data.status === "ready";
  const isDisabled = data.status === "disabled";
  const tone = isReady
    ? "border-success/30 bg-success/10 text-success-strong"
    : isDisabled
      ? "border-border bg-neutral-2/70 text-foreground"
      : "border-warning/30 bg-warning/10 text-warning-strong";
  const Icon = isReady ? CheckCircle : isDisabled ? Information : ShieldOff;

  const methodNames = data.methods
    .map((m) => (tMethods.has(`${m.id}.title`) ? tMethods(`${m.id}.title`) : m.id))
    .join(" / ");
  const isTestMode = /test mode/i.test(data.description);

  const title = isReady ? t("readyTitle") : isDisabled ? t("disabledTitle") : t("degradedTitle");
  const description = isReady
    ? isTestMode
      ? t("readyBodyTest", { methods: methodNames })
      : t("readyBody", { methods: methodNames })
    : isDisabled
      ? t("disabledBody")
      : t("degradedBody");

  return (
    <div className={`rounded-xl border p-4 ${tone}`}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{title}</p>
          <p className="mt-1 text-sm opacity-90">{description}</p>
          {data.missing.length > 0 && isLocalPreview() ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium opacity-80">{t("missingKeysLabel")}:</span>
              {data.missing.map((envKey) => (
                <CopyButton
                  key={envKey}
                  value={envKey}
                  label={envKey}
                  copiedLabel={false}
                  iconPosition="trailing"
                  size="tiny"
                  variant="outline"
                  showToast={false}
                  className="font-mono shrink-0 whitespace-nowrap"
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ActivePlanPanel({
  data,
  isRefreshing,
  onRefresh,
}: {
  data: BillingSelfService | undefined;
  isRefreshing: boolean;
  onRefresh: () => void;
}) {
  const t = useAppCopy("billing.plan");
  const tp = useTranslations("copy.billingPlans");
  const format = useFormatter();

  const planKey = planKeyFromTier(data?.plan?.tier);
  const features = (tp.raw(`${planKey}.features`) as string[]) ?? [];
  const priceDisplay =
    planKey === "enterprise" ? tp("enterprise.price") : planKey === "pro_monthly" ? "$29" : "$0";
  const endsAtFormatted = data?.plan?.endsAt
    ? format.dateTime(new Date(data.plan.endsAt), { dateStyle: "medium" })
    : null;

  const provider = data?.provider ?? "manual";
  const isStripeReady = provider === "stripe" && data?.status === "ready";
  const providerNotice =
    provider === "creem"
      ? t("creemNotice")
      : provider === "chinapay"
        ? t("chinapayNotice")
        : t("unconfiguredNotice");

  return (
    <SettingsSection title={t("sectionTitle")} description={t("sectionDescription")}>
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-glass-sm">
        <div className="flex flex-wrap items-start justify-between gap-6 p-5 sm:p-6">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-neutral-2 text-foreground">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xl font-semibold tracking-tight text-foreground">
                  {tp(`${planKey}.name`)}
                </p>
                <Badge variant="gray-subtle" size="sm" className="shrink-0 whitespace-nowrap">
                  {t("activeBadge")}
                </Badge>
              </div>
              <p className="mt-1 max-w-2xl text-sm text-neutral-11">
                {tp(`${planKey}.description`)}
              </p>
              {endsAtFormatted ? (
                <p className="mt-1.5 text-xs tabular-nums text-neutral-11">
                  {t("renewsThrough", { date: endsAtFormatted })}
                </p>
              ) : null}
            </div>
          </div>

          <div className="text-end">
            <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
              {priceDisplay}
            </p>
            <p className="text-xs text-neutral-11">{tp(`${planKey}.cadence`)}</p>
          </div>
        </div>

        <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border bg-neutral-2/50 px-5 py-3.5 sm:px-6">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-2 text-sm text-neutral-11">
              <CheckCircle className="size-4 shrink-0 text-success-strong" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Provider-appropriate billing actions: only show Stripe portal when Stripe is active. */}
      {isStripeReady ? (
        <form action="/api/billing/portal" method="post">
          <SettingsSectionFooter hint={t("stripePortalHint")}>
            <Button
              type="submit"
              size="sm"
              variant="ink"
              prefix={<CreditCard className="size-4" aria-hidden="true" />}
              className="shrink-0 whitespace-nowrap"
            >
              {t("manageStripe")}
            </Button>
          </SettingsSectionFooter>
        </form>
      ) : (
        <SettingsSectionFooter hint={providerNotice}>
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={isRefreshing}
            disabled={isRefreshing}
            onClick={onRefresh}
            prefix={<RefreshClockwise className="size-3.5" aria-hidden="true" />}
            className="shrink-0 whitespace-nowrap"
          >
            {t("refreshBilling")}
          </Button>
        </SettingsSectionFooter>
      )}
    </SettingsSection>
  );
}

function OfferCard({ offer, methods }: { offer: SelfServiceOffer; methods: LiveMethod[] }) {
  const tCheckout = useTranslations("billing.checkout");
  const tOffer = useAppCopy("billing.offers");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [qr, setQr] = useState<{ orderId: string; image: string; method: PaymentMethod } | null>(
    null,
  );

  const money = (value: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);

  const start = useMutation({
    mutationFn: (method: PaymentMethod) =>
      startOrder({
        offerId: offer.id,
        method,
        channel: walletChannel(navigator.userAgent),
        origin: window.location.origin,
      }),
    onSuccess: async (order, method) => {
      if (order.kind === "redirect") {
        rememberPendingOrder(order.orderId);
        window.location.assign(order.url);
        return;
      }
      const QRCode = (await import("qrcode")).default;
      const image = await QRCode.toDataURL(order.url, { margin: 1, width: 220 });
      setQr({ orderId: order.orderId, image, method });
    },
  });

  const waiting = useQuery({
    queryKey: queryKeys.checkoutStatus.detail(qr?.orderId ?? ""),
    queryFn: () => getOrder(qr?.orderId ?? ""),
    enabled: qr !== null,
    refetchInterval: (query) => {
      const order = query.state.data;
      if (order?.status === "PAID" && order.fulfilled) return false;
      if (order?.status === "EXPIRED") return false;
      return POLL_MS;
    },
  });

  const paid = waiting.data?.status === "PAID" && waiting.data.fulfilled;

  useEffect(() => {
    if (!paid) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.billingSelfService.all });
    void queryClient.invalidateQueries({ queryKey: ["billing", "credits"] });
    void queryClient.invalidateQueries({ queryKey: ["billing", "orders"] });
  }, [paid, queryClient]);

  const priceFor = (method: LiveMethod) => {
    const value = offer.prices?.[method.currency];
    return value === undefined ? undefined : money(value, method.currency);
  };

  const preferredCurrencies: readonly ("USD" | "CNY")[] =
    methods.length > 0
      ? (Array.from(new Set(methods.map((m) => m.currency))) as ("USD" | "CNY")[])
      : locale === "zh-Hans"
        ? ["CNY", "USD"]
        : ["USD", "CNY"];

  const shownPrices = preferredCurrencies
    .flatMap((currency) => {
      const value = offer.prices?.[currency];
      return value === undefined ? [] : [money(value, currency)];
    })
    .join(" · ");

  const grantItems: string[] = [];
  if (offer.grants.days) {
    grantItems.push(tOffer("grantDays", { days: offer.grants.days }));
  }
  if (offer.grants.credits) {
    grantItems.push(
      tOffer("grantCredits", { credits: offer.grants.credits.toLocaleString(locale) }),
    );
  }
  if (offer.grants.monthlyCredits) {
    grantItems.push(
      tOffer("grantCredits", { credits: offer.grants.monthlyCredits.toLocaleString(locale) }),
    );
  }

  return (
    <article className="flex min-h-full flex-col rounded-xl border border-border bg-card p-5 shadow-glass-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-medium text-foreground">{offer.name}</p>
          {grantItems.length > 0 ? (
            <p className="mt-1 text-xs tabular-nums text-neutral-11">{grantItems.join(" · ")}</p>
          ) : null}
        </div>
        <Badge
          variant={offer.highlight ? "blue-subtle" : "gray-subtle"}
          size="sm"
          className="shrink-0 whitespace-nowrap"
        >
          {offer.highlight ??
            (offer.kind === "credits" ? tOffer("kindCredits") : tOffer("kindMembership"))}
        </Badge>
      </div>

      <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
        {shownPrices || tOffer("priceTbd")}
      </p>

      <div className="mt-6 flex flex-1 flex-col justify-end gap-2">
        {paid ? (
          <p
            className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success-strong"
            role="status"
          >
            <CheckCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{tCheckout("paid.title")}</span>
          </p>
        ) : qr ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-neutral-2/50 p-4">
            {/* biome-ignore lint/performance/noImgElement: generated data: URL QR code */}
            <img
              src={qr.image}
              alt={tCheckout("qr.alt")}
              width={200}
              height={200}
              className="rounded-md"
            />
            <p className="text-center text-xs text-neutral-11">
              {tCheckout(qr.method === "wechat" ? "qr.wechat" : "qr.alipay")}
            </p>
            {waiting.data?.status === "EXPIRED" ? (
              <p className="text-xs text-destructive-strong">{tCheckout("expired.body")}</p>
            ) : null}
            <Button type="button" size="sm" variant="ghost" onClick={() => setQr(null)}>
              {tCheckout("changeMethod")}
            </Button>
          </div>
        ) : methods.length === 0 ? (
          <div className="rounded-lg border border-border bg-neutral-2/60 px-3.5 py-2.5 text-xs text-neutral-11">
            <p className="font-medium text-foreground">{tOffer("setupNeeded")}</p>
            {isLocalPreview() ? <p className="mt-0.5">{tOffer("setupPreviewHint")}</p> : null}
          </div>
        ) : (
          methods.map((method, index) => {
            const price = priceFor(method);
            return (
              <Button
                key={method.id}
                type="button"
                variant={index === 0 ? "ink" : "outline"}
                size="sm"
                loading={start.isPending && start.variables === method.id}
                disabled={start.isPending}
                onClick={() => start.mutate(method.id)}
                className="w-full justify-center whitespace-nowrap"
              >
                {tCheckout(`methods.${method.id}.title`)}
                {" · "}
                {price ? tCheckout("pay", { amount: price }) : tCheckout("payNoAmount")}
              </Button>
            );
          })
        )}

        {start.isError ? (
          <p className="text-xs text-destructive-strong" role="alert">
            {tCheckout(`problems.${problemOf(start.error)}`)}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function OrderHistorySection({
  orders,
  isPending,
  isError,
  onRetry,
}: {
  orders: BillingOrderRow[] | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const t = useAppCopy("billing.orders");
  const tShared = useTranslations("billing.orders");
  const tMethods = useTranslations("billing.checkout.methods");
  const format = useFormatter();

  return (
    <SettingsSection title={t("sectionTitle")} description={t("sectionDescription")}>
      {isPending ? (
        <Card padding="md" className="space-y-3">
          <Skeleton width="100%" height={36} />
          <Skeleton width="100%" height={36} />
          <Skeleton width="100%" height={36} />
        </Card>
      ) : isError ? (
        <Card padding="md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{t("errorTitle")}</p>
              <p className="mt-1 text-sm text-neutral-11">{t("errorBody")}</p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              {t("retry")}
            </Button>
          </div>
        </Card>
      ) : !orders || orders.length === 0 ? (
        <EmptyState preview="table" title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <Card className="overflow-hidden p-0">
          <Table bare>
            <Table.Header>
              <Table.Row>
                <Table.Head>{tShared("columns.date")}</Table.Head>
                <Table.Head>{tShared("columns.item")}</Table.Head>
                <Table.Head>{tShared("columns.method")}</Table.Head>
                <Table.Head alignment="end">{tShared("columns.amount")}</Table.Head>
                <Table.Head>{tShared("columns.status")}</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {orders.map((order) => {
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
                        variant={orderBadgeVariant(state)}
                        size="sm"
                        className="shrink-0 whitespace-nowrap"
                      >
                        {tShared(`status.${state}`)}
                      </Badge>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table>
        </Card>
      )}
    </SettingsSection>
  );
}

function BillingRoute() {
  const t = useAppCopy("billing");
  const tp = useTranslations("copy.billingPlans");
  const { resolvingWorkspace } = useWorkspaceShell();
  const [returnedOrder] = useState(() => readReturnedOrder(window.location.search));

  const selfService = useQuery({
    queryKey: queryKeys.billingSelfService.detail(PRODUCT),
    queryFn: () => getBillingSelfService(PRODUCT),
    enabled: !resolvingWorkspace,
    retry: false,
  });

  const credits = useQuery({
    queryKey: ["billing", "credits", "balance", PRODUCT] as const,
    queryFn: ({ signal }) => getCreditBalance(PRODUCT, signal),
    enabled: !resolvingWorkspace,
    retry: false,
  });

  const orders = useQuery({
    queryKey: ["billing", "orders", "list"] as const,
    queryFn: ({ signal }) => getBillingOrders(20, signal),
    enabled: !resolvingWorkspace,
    retry: false,
  });

  if (resolvingWorkspace || selfService.isPending) {
    return <BillingSkeleton />;
  }

  const data = selfService.data;
  const planKey = planKeyFromTier(data?.plan?.tier);
  const providerKey = data?.provider ?? "manual";
  const providerLabel = t.has(`providers.${providerKey}`)
    ? t(`providers.${providerKey}`)
    : providerKey;
  const providerStatusLabel =
    data?.status === "ready"
      ? t("metrics.providerReady")
      : data?.status === "disabled"
        ? t("metrics.providerOff")
        : t("metrics.providerSetup");
  const providerBadgeVariant =
    data?.status === "ready"
      ? "green-subtle"
      : data?.status === "disabled"
        ? "gray-subtle"
        : "amber-subtle";

  const refreshAll = () => {
    void Promise.all([selfService.refetch(), credits.refetch(), orders.refetch()]);
  };

  return (
    <section className="space-y-8" aria-label={t("title")}>
      <PageHeader title={t("title")} description={t("description")} />

      {/* Top KPI strip: Active Plan, Credit Balance, Payment Rail */}
      <MetricStrip columns={3}>
        <Metric
          label={t("metrics.planLabel")}
          value={tp(`${planKey}.name`)}
          footnote={tp(`${planKey}.cadence`)}
        />
        <Metric
          label={t("metrics.creditsLabel")}
          value={
            credits.isPending ? (
              <Skeleton width={80} height={28} />
            ) : credits.data ? (
              credits.data.formatted
            ) : (
              "—"
            )
          }
          unit={credits.data ? t("metrics.creditsUnit") : undefined}
          footnote={
            credits.isError
              ? t("metrics.creditsUnavailable")
              : credits.data && credits.data.balance === 0
                ? t("metrics.creditsZero")
                : undefined
          }
        />
        <Metric
          label={t("metrics.providerLabel")}
          value={<span className="text-xl font-semibold">{providerLabel}</span>}
          aside={
            <Badge variant={providerBadgeVariant} size="sm" className="shrink-0 whitespace-nowrap">
              {providerStatusLabel}
            </Badge>
          }
        />
      </MetricStrip>

      {returnedOrder ? <CheckoutReturnBanner orderId={returnedOrder} /> : null}

      <ReadinessBanner
        data={data}
        isError={selfService.isError}
        onRetry={() => void selfService.refetch()}
      />

      <ActivePlanPanel
        data={data}
        isRefreshing={selfService.isFetching || credits.isFetching || orders.isFetching}
        onRefresh={refreshAll}
      />

      <SettingsSection
        title={t("offers.sectionTitle")}
        description={t("offers.sectionDescription")}
      >
        {data && data.offers.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {data.offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} methods={methodsFor(offer, data.methods)} />
            ))}
          </div>
        ) : (
          <EmptyState
            preview="card"
            title={t("offers.emptyTitle")}
            description={t("offers.emptyBody")}
          />
        )}
      </SettingsSection>

      <OrderHistorySection
        orders={orders.data}
        isPending={orders.isPending}
        isError={orders.isError}
        onRetry={() => void orders.refetch()}
      />
    </section>
  );
}

export const billingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/billing",
  component: BillingRoute,
});
