"use client";

import { CreditCard, LockClosed } from "@nebutra/icons";
import { EmptyState, SettingsSection } from "@nebutra/ui/layout";
import { Badge, Button } from "@nebutra/ui/primitives";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CopyChip } from "@/components/preview/copy-chip";
import type { PaymentMethod } from "@/lib/billing/checkout";
import { queryKeys } from "@/lib/query-keys";
import {
  type BillingSelfService,
  getBillingSelfService,
  readReturnedOrder,
  type SelfServiceOffer,
} from "./billing-checkout-api";
import { CheckoutReturnNotice, OfferCheckoutGrid } from "./offer-checkout";
import { useSingleWorkspaceDefault } from "./use-billing-workspace";

const PRODUCT = "app";

/**
 * Buying on /billing — provider-agnostic. Everything comes from the gateway's
 * GET /api/v1/billing/self-service: the rail the checkout factory picked
 * (Creem for cards; WeChat Pay / Alipay first under NEBUTRA_LOCALE=cn), the
 * env names still missing, and the offers. With a rail live the offers take
 * real orders; with none yet, the same offers render as a labelled preview of
 * the checkout buyers will get, with the keys that switch it on.
 */
export function BillingCheckoutSection() {
  const t = useTranslations("billing.checkout");
  const tp = useTranslations("billing.checkout.preview");
  const [returnedOrder] = useState(() =>
    typeof window === "undefined" ? null : readReturnedOrder(window.location.search),
  );
  const choosingWorkspace = useSingleWorkspaceDefault();
  const selfService = useQuery({
    queryKey: queryKeys.billingSelfService.detail(PRODUCT),
    queryFn: () => getBillingSelfService(PRODUCT),
    enabled: !choosingWorkspace,
  });

  const data = selfService.data;

  return (
    <>
      {returnedOrder ? <CheckoutReturnNotice orderId={returnedOrder} /> : null}
      <SettingsSection
        title={tp("title")}
        description={
          data?.status === "ready"
            ? data.description
            : data?.status === "disabled"
              ? tp("disabled")
              : tp("description")
        }
        badge={
          data && data.status !== "ready" ? (
            <Badge variant="gray-subtle" size="sm">
              {tp("badge")}
            </Badge>
          ) : null
        }
      >
        {choosingWorkspace || selfService.isPending ? (
          <OfferSkeleton />
        ) : !data ? (
          <EmptyState
            preview="list"
            title={t("unavailable.title")}
            description={t("unavailable.body")}
          />
        ) : data.status === "ready" ? (
          <OfferCheckoutGrid offers={data.offers} methods={data.methods} />
        ) : (
          <CheckoutPreview data={data} />
        )}
      </SettingsSection>
    </>
  );
}

function OfferSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((key) => (
        <div
          key={key}
          className="h-48 animate-pulse rounded-xl border border-border bg-neutral-2/60"
        />
      ))}
    </div>
  );
}

/** The methods a buyer would see once keys are set: wallets lead in mainland China. */
function previewMethods(): PaymentMethod[] {
  return process.env.NEXT_PUBLIC_NEBUTRA_LOCALE === "cn" ? ["wechat", "alipay", "card"] : ["card"];
}

function CheckoutPreview({ data }: { data: BillingSelfService }) {
  const tp = useTranslations("billing.checkout.preview");
  const methods = previewMethods();
  const cn = methods[0] !== "card";
  const missing = data.missing.length > 0 ? data.missing : ["CREEM_API_KEY", "CREEM_PRODUCT_ID"];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-dashed border-border bg-neutral-2/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-border bg-card shadow-xs">
            <LockClosed className="size-4 text-muted-foreground" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{tp("switchOnTitle")}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {cn ? tp("switchOnBodyCn") : tp("switchOnBody")}
            </p>
          </div>
        </div>
        {data.status !== "disabled" ? (
          <div className="flex flex-wrap gap-1.5 sm:justify-end">
            {missing.map((name) => (
              <CopyChip key={name} value={name} />
            ))}
            {cn ? <CopyChip value="WECHATPAY_MCH_ID" /> : null}
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[...data.offers]
          // Plans before credit packs, as a pricing page reads.
          .sort((a, b) => Number(b.kind === "membership") - Number(a.kind === "membership"))
          .map((offer) => (
            <PreviewOfferCard key={offer.id} offer={offer} methods={methods} />
          ))}
      </div>
    </div>
  );
}

function PreviewOfferCard({
  offer,
  methods,
}: {
  offer: SelfServiceOffer;
  methods: PaymentMethod[];
}) {
  const t = useTranslations("billing.checkout");
  const tp = useTranslations("billing.checkout.preview");
  const locale = useLocale();
  const money = (value: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
  const currencyFor = (method: PaymentMethod) => (method === "card" ? "USD" : "CNY");
  const primaryCurrency = currencyFor(methods[0] ?? "card");
  const price = offer.prices?.[primaryCurrency];
  const grant =
    offer.kind === "membership"
      ? tp("grantMembership", { days: offer.grants.days ?? 30 })
      : tp("grantCredits");

  return (
    <article className="flex min-h-full flex-col rounded-xl border border-border bg-card p-6 shadow-glass-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-medium text-foreground">{offer.name}</h3>
          {grant ? <p className="mt-1 text-sm text-muted-foreground">{grant}</p> : null}
        </div>
        {offer.highlight ? (
          <Badge variant="gray-subtle" size="sm">
            {offer.highlight}
          </Badge>
        ) : null}
      </div>
      {price !== undefined ? (
        <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
          {money(price, primaryCurrency)}
        </p>
      ) : null}
      <div className="mt-6 flex flex-1 flex-col justify-end gap-2">
        {methods.map((method) => {
          const value = offer.prices?.[currencyFor(method)];
          return (
            <Button
              key={method}
              type="button"
              variant="outline"
              disabled
              prefix={
                method === "card" ? <CreditCard className="size-4" aria-hidden="true" /> : undefined
              }
              title={tp("disabledHint")}
            >
              {method === "card" ? tp("cardVia") : t(`methods.${method}.title`)}
              {value !== undefined ? ` · ${money(value, currencyFor(method))}` : ""}
            </Button>
          );
        })}
      </div>
    </article>
  );
}
