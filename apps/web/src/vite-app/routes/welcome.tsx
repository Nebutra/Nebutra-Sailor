import { useAuthContext } from "@nebutra/auth/react/context";
import { BrandMark } from "@nebutra/brand";
import { brand } from "@nebutra/brand/metadata";
import { ArrowRight, ArrowUpRight, Buildings, CreditCard, Home, Shield } from "@nebutra/icons";
import { Badge, Button, Card, CopyButton } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { createRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { APP_HOME } from "@/vite-app/app-shell";
import { useSessionScopeChanged } from "@/vite-app/auth-provider";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { DEMO_ACCOUNT, hasDemoAccount, signInWithDemoAccount } from "@/vite-app/preview-auth";
import {
  type CapabilityRow,
  type CapabilityState,
  isLocalPreview,
  readPreviewCapabilities,
  summarizeCapabilities,
} from "@/vite-app/preview-capabilities";
import { rootRoute } from "./__root";

const STATE_DOT: Record<CapabilityState, string> = {
  live: "bg-success",
  "local-fallback": "bg-neutral-8",
  "missing-key": "bg-warning",
};

const STATE_LABEL_KEY: Record<CapabilityState, string> = {
  live: "stateLive",
  "local-fallback": "stateLocal",
  "missing-key": "stateMissing",
};

function CopyChip({ value, prompt = false }: { value: string; prompt?: boolean }) {
  const t = useAppCopy("welcome");
  return (
    <CopyButton
      value={value}
      label={prompt ? `$ ${value}` : value}
      copiedLabel={false}
      iconPosition="trailing"
      variant="outline"
      size="tiny"
      showToast={false}
      tooltipText={t("copyValue", { value })}
      successMessage={t("copiedValue", { value })}
      className="font-mono shrink-0 whitespace-nowrap"
    />
  );
}

function SectionHead({ title, aside }: { title: string; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-4">
      <p className="text-base font-medium text-foreground">{title}</p>
      {aside ? <div className="text-sm tabular-nums text-neutral-11">{aside}</div> : null}
    </div>
  );
}

function Hero({ previewMode, keysNeeded }: { previewMode: boolean; keysNeeded: number }) {
  const { isSignedIn, user } = useAuthContext();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionScopeChanged = useSessionScopeChanged();
  const navigate = useNavigate();
  const t = useAppCopy("welcome");
  const demo = hasDemoAccount();
  const host = typeof window === "undefined" ? "localhost" : window.location.host;

  const demoSignIn = async () => {
    setPending(true);
    setError(null);
    const failure = await signInWithDemoAccount();
    setPending(false);
    if (failure) {
      setError(failure);
      return;
    }
    await sessionScopeChanged();
    await navigate({ to: APP_HOME });
  };

  const siteUrl = import.meta.env.VITE_SAILOR_SITE_URL;
  const apiUrl = import.meta.env.VITE_SAILOR_API_URL;

  const subtitle = previewMode
    ? keysNeeded === 0
      ? t("subtitlePreviewAllLive", {
          host,
          database: demo ? t("dbLocal") : t("dbCustom"),
        })
      : t("subtitlePreview", {
          host,
          database: demo ? t("dbLocal") : t("dbCustom"),
        })
    : t("subtitleProduction");

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-glass-sm sm:p-8">
      <div className="flex items-center gap-3">
        {/* Avoid duplicating the brand mark when already mounted inside the signed-in sidebar shell. */}
        {isSignedIn ? null : <BrandMark size={26} className="shrink-0" />}
        <Badge
          variant={previewMode ? "blue-subtle" : "gray-subtle"}
          size="sm"
          className="shrink-0 whitespace-nowrap"
        >
          {previewMode ? t("badgePreview") : t("badgeReady")}
        </Badge>
      </div>

      <h1 className="mt-5 text-balance text-3xl tracking-tight text-foreground sm:text-4xl">
        {previewMode
          ? t("title", { brand: brand.name })
          : t("titleProduction", { brand: brand.name })}
      </h1>
      <p className="mt-3 max-w-2xl text-pretty text-base text-neutral-11">{subtitle}</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {isSignedIn ? (
          <Button asChild size="default" variant="ink">
            <Link to={APP_HOME}>
              {t("openWorkspace")}
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </Button>
        ) : demo ? (
          <Button
            type="button"
            size="default"
            variant="ink"
            loading={pending}
            disabled={pending}
            onClick={() => void demoSignIn()}
            suffix={<ArrowRight className="size-4" aria-hidden="true" />}
          >
            {pending ? t("signingInDemo") : t("signInDemo")}
          </Button>
        ) : (
          <Button asChild size="default" variant="ink">
            <Link to="/sign-in" search={{ returnTo: APP_HOME }}>
              {t("signIn")}
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </Button>
        )}
        {isSignedIn ? null : (
          <Button asChild size="default" variant="outline">
            <Link to="/sign-in" search={{ mode: "sign-up", returnTo: APP_HOME }}>
              {t("createAccount")}
            </Link>
          </Button>
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-destructive-strong">
          {error}
        </p>
      ) : (
        <p className="mt-4 text-sm text-neutral-11">
          {isSignedIn ? (
            t("signedInAs", { identity: user?.email ?? user?.name ?? "" })
          ) : demo ? (
            <span className="font-mono text-xs tabular-nums">
              {DEMO_ACCOUNT.email} · {DEMO_ACCOUNT.password}
            </span>
          ) : (
            t("accountsHint")
          )}
        </p>
      )}

      {previewMode && (siteUrl || apiUrl) ? (
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4 text-sm">
          {siteUrl ? (
            <a
              href={siteUrl}
              className="inline-flex items-center gap-1 text-neutral-11 transition-colors hover:text-foreground"
            >
              {t("marketingSite")}
              <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : null}
          {apiUrl ? (
            <a
              href={`${apiUrl}/docs`}
              className="inline-flex items-center gap-1 text-neutral-11 transition-colors hover:text-foreground"
            >
              {t("apiReference")}
              <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function CapabilityTableRow({ row }: { row: CapabilityRow }) {
  const t = useAppCopy("welcome");
  const label = t.has(`capLabels.${row.name}`) ? t(`capLabels.${row.name}`) : row.name;
  const providers = row.provider
    .map((id) => (t.has(`providers.${id}`) ? t(`providers.${id}`) : id))
    .join(", ");

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 px-5 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)_7.5rem] sm:items-center">
      <span className="truncate text-sm font-medium text-foreground">{label}</span>
      <span className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:row-start-auto">
        {row.state === "missing-key" && row.missing.length > 0 ? (
          <span className="flex flex-wrap gap-1.5">
            {row.missing.map((name) => (
              <CopyChip key={name} value={name} />
            ))}
          </span>
        ) : (
          <span className="text-sm text-neutral-11">{providers}</span>
        )}
      </span>
      <span className="col-start-2 row-start-1 inline-flex shrink-0 items-center justify-end gap-2 whitespace-nowrap text-xs text-neutral-11 sm:col-start-auto sm:row-start-auto">
        <span aria-hidden="true" className={cn("size-1.5 rounded-full", STATE_DOT[row.state])} />
        {t(STATE_LABEL_KEY[row.state])}
      </span>
    </li>
  );
}

function CapabilitiesSection({ rows }: { rows: CapabilityRow[] }) {
  const t = useAppCopy("welcome");
  const summary = summarizeCapabilities(rows);

  return (
    <section>
      <SectionHead title={t("capabilitiesTitle")} aside={t("capabilitiesSummary", summary)} />
      <Card className="overflow-hidden p-0">
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <CapabilityTableRow key={row.name} row={row} />
          ))}
        </ul>
      </Card>
    </section>
  );
}

function PreviewNextSteps() {
  const t = useAppCopy("welcome");
  const steps = [
    { title: t("stepBrandTitle"), body: t("stepBrandBody"), command: "pnpm brand:apply" },
    { title: t("stepKeysTitle"), body: t("stepKeysBody"), command: "pnpm nebutra status" },
    { title: t("stepPostgresTitle"), body: t("stepPostgresBody"), command: "pnpm db:migrate" },
  ];

  return (
    <section>
      <SectionHead title={t("nextStepsTitle")} />
      <Card className="overflow-hidden p-0">
        <ol className="divide-y divide-border">
          {steps.map((step, index) => (
            <li
              key={step.command}
              className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 px-5 py-4 sm:grid-cols-[1.5rem_minmax(0,1fr)_auto] sm:items-start"
            >
              <span className="font-mono text-sm tabular-nums text-neutral-11">{index + 1}</span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{step.title}</p>
                <p className="mt-1 max-w-xl text-sm text-neutral-11">{step.body}</p>
              </div>
              <div className="col-start-2 mt-3 sm:col-start-auto sm:mt-0">
                <CopyChip value={step.command} prompt />
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </section>
  );
}

function ProductionGettingStarted() {
  const t = useAppCopy("welcome");
  const destinations = [
    {
      key: "overview",
      to: APP_HOME,
      search: undefined,
      icon: Home,
      title: t("guideOverviewTitle"),
      body: t("guideOverviewBody"),
    },
    {
      key: "workspace",
      to: "/settings" as const,
      search: { tab: "workspace" as const },
      icon: Buildings,
      title: t("guideWorkspaceTitle"),
      body: t("guideWorkspaceBody"),
    },
    {
      key: "billing",
      to: "/billing" as const,
      search: undefined,
      icon: CreditCard,
      title: t("guideBillingTitle"),
      body: t("guideBillingBody"),
    },
    {
      key: "security",
      to: "/settings" as const,
      search: { tab: "security" as const },
      icon: Shield,
      title: t("guideSecurityTitle"),
      body: t("guideSecurityBody"),
    },
  ];

  return (
    <section>
      <SectionHead title={t("productionGuideTitle")} aside={t("productionGuideDescription")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {destinations.map((item) => {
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
                  <span className="truncate text-sm font-medium text-foreground">{item.title}</span>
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
    </section>
  );
}

function WelcomeRoute() {
  const { isSignedIn } = useAuthContext();
  const previewMode = isLocalPreview();
  const capabilities = previewMode ? readPreviewCapabilities() : null;
  const keysNeeded = summarizeCapabilities(capabilities).missing;
  const t = useAppCopy("welcome");

  return (
    <div
      className={cn(
        "space-y-8",
        isSignedIn ? "w-full" : "mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 md:py-20",
      )}
    >
      <Hero previewMode={previewMode} keysNeeded={keysNeeded} />
      {capabilities ? (
        <>
          <CapabilitiesSection rows={capabilities} />
          <PreviewNextSteps />
        </>
      ) : (
        <ProductionGettingStarted />
      )}
      {previewMode ? (
        <p className="text-xs text-neutral-11">
          {t("sourceNote")}{" "}
          <code className="font-mono text-foreground">
            apps/web/src/vite-app/routes/welcome.tsx
          </code>
        </p>
      ) : null}
    </div>
  );
}

export const welcomeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/welcome",
  component: WelcomeRoute,
});
