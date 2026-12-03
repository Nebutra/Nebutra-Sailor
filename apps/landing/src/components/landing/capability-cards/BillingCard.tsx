"use client";

import { CheckCircle, CreditCard, Globe } from "@nebutra/icons";
import { useTranslations } from "next-intl";
import { createPublicDocsUrl } from "@/lib/docs-links";
import { CapabilityCard } from "./CapabilityCard";

const PAYMENT_RAILS = [
  {
    region: "Global cards",
    providers: "Creem (MoR) · Stripe",
    currencies: "USD · EUR · GBP",
    env: "CREEM_API_KEY",
  },
  {
    region: "China domestic",
    providers: "WeChat Pay · Alipay",
    currencies: "CNY · APIv3",
    env: "NEBUTRA_LOCALE=cn",
  },
] as const;

const BILLING_PRIMITIVES = [
  { label: "Subscriptions", detail: "Webhooks + Portal" },
  { label: "Credits", detail: "Per-org wallet" },
  { label: "Metering", detail: "ClickHouse usage" },
] as const;

export function BillingCard() {
  const t = useTranslations("microLanding.capability");

  return (
    <CapabilityCard
      title={t("billing.title")}
      description={t("billing.desc")}
      ctaText={t("billing.cta")}
      ctaHref={createPublicDocsUrl("payments/overview")}
      icon={<CreditCard />}
    >
      {/* Multi-rail Global + China billing architecture */}
      <div
        style={{ boxShadow: "var(--ring-hairline)" }}
        className="relative mt-auto w-full max-w-[420px] origin-bottom overflow-hidden rounded-t-[var(--radius-card)] border-x border-t border-border bg-card"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Globe className="size-4 shrink-0" aria-hidden="true" />
            <span>Dual-market checkout</span>
          </div>
          <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-foreground">
            @nebutra/billing
          </span>
        </div>

        {/* Active Rails */}
        <div className="divide-y divide-border/50 px-5 py-2">
          {PAYMENT_RAILS.map((rail) => (
            <div key={rail.region} className="flex items-start justify-between gap-4 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <CheckCircle className="size-4 shrink-0 text-success-strong" aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground">{rail.providers}</p>
                </div>
                <p className="mt-1 pl-6 text-xs text-muted-foreground">
                  {rail.region} · {rail.currencies}
                </p>
              </div>
              <code className="shrink-0 rounded-[var(--radius-sm)] border border-border/60 bg-muted/40 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                {rail.env}
              </code>
            </div>
          ))}
        </div>

        {/* Capabilities Strip */}
        <div className="grid grid-cols-3 gap-px border-t border-border/60 bg-border/50">
          {BILLING_PRIMITIVES.map((item) => (
            <div key={item.label} className="flex flex-col bg-card px-3.5 py-3.5">
              <p className="text-xs font-medium text-foreground">{item.label}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </CapabilityCard>
  );
}
