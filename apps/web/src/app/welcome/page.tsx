import { brand } from "@nebutra/brand/metadata";
import { ArrowRight, ArrowUpRight } from "@nebutra/icons";
import { Metric, MetricStrip, PageHeader, SettingsSection } from "@nebutra/ui/layout";
import { Badge, Button } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CopyChip } from "@/components/preview/copy-chip";
import { DemoSignInButton } from "@/components/preview/demo-sign-in";
import { getAuth, getUser } from "@/lib/auth";
import { type CapabilityRow, type CapabilityState, countStates, readPreview } from "@/lib/preview";

/**
 * /welcome — the first screen of a fresh project.
 *
 * Says the product is running, signs in with the local database's demo
 * account in one click, and shows what each capability runs on right now —
 * the rows `nebutra status` prints, handed over by `pnpm dev` — then the three
 * things to do next. Delete it once the product has a home page of its own,
 * and drop "Get started" from the sidebar (app/providers/nav-items.ts).
 */

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("preview.welcome");
  return { title: t("metaTitle") };
}

const BADGE: Record<CapabilityState, "green-subtle" | "gray-subtle" | "amber-subtle"> = {
  live: "green-subtle",
  "local-fallback": "gray-subtle",
  "missing-key": "amber-subtle",
};

const STATE_KEY: Record<CapabilityState, "stateLive" | "stateLocal" | "stateNeedsKey"> = {
  live: "stateLive",
  "local-fallback": "stateLocal",
  "missing-key": "stateNeedsKey",
};

/** Provider ids as `nebutra status` reports them → how a person names them. */
const PROVIDER_LABEL: Record<string, string> = {
  "better-auth": "Better Auth",
  openai: "OpenAI",
  anthropic: "Anthropic",
  deepseek: "DeepSeek",
  bailian: "Bailian",
  creem: "Creem",
  "wechat-pay": "WeChat Pay",
  alipay: "Alipay",
  resend: "Resend",
  qstash: "QStash",
  redis: "Redis",
  "s3-compatible": "S3-compatible storage",
  sentry: "Sentry",
  posthog: "PostHog",
  turnstile: "Turnstile",
  "twilio-verify": "Twilio Verify",
  aliyun: "Aliyun SMS",
};

const KNOWN_CAPABILITIES = new Set([
  "auth",
  "billing",
  "email",
  "sms",
  "storage",
  "queue",
  "cache",
  "notifications",
  "webhooks",
  "ai",
  "mcp",
  "monitoring",
  "analytics",
  "captcha",
]);

const LOCAL_PROVIDERS = new Set([
  "direct",
  "custom",
  "built-in",
  "memory",
  "console",
  "local",
  "dev",
]);

type T = Awaited<ReturnType<typeof getTranslations>>;

function providerText(row: CapabilityRow, t: T): string {
  return row.provider
    .map((id) =>
      LOCAL_PROVIDERS.has(id) ? t(`provider.${id as "direct"}`) : (PROVIDER_LABEL[id] ?? id),
    )
    .join(", ");
}

function CapabilityTable({ rows, t }: { rows: CapabilityRow[]; t: T }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-glass-sm">
      <div className="hidden grid-cols-[12rem_minmax(0,1fr)_8rem] gap-6 border-b border-border bg-neutral-2/50 px-5 py-2.5 text-xs font-medium text-muted-foreground sm:grid">
        <span>{t("colCapability")}</span>
        <span>{t("colRunsOn")}</span>
        <span className="text-right">{t("colStatus")}</span>
      </div>
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li
            key={row.name}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 px-5 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)_8rem] sm:items-center sm:gap-x-6"
          >
            <span className="text-sm font-medium text-foreground">
              {KNOWN_CAPABILITIES.has(row.name) ? t(`capability.${row.name as "auth"}`) : row.name}
            </span>
            <span className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:row-start-auto">
              {row.state === "missing-key" && row.missing.length > 0 ? (
                <span className="flex flex-wrap gap-1.5">
                  {row.missing.map((name) => (
                    <CopyChip key={name} value={name} />
                  ))}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">{providerText(row, t)}</span>
              )}
            </span>
            <span className="col-start-2 row-start-1 flex justify-end sm:col-start-auto sm:row-start-auto">
              <Badge variant={BADGE[row.state]} size="sm" dot>
                {t(STATE_KEY[row.state])}
              </Badge>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const NEXT_STEPS = [
  { key: "brand", command: "pnpm brand:apply" },
  { key: "keys", command: "pnpm nebutra status" },
  { key: "database", command: "pnpm db:migrate" },
] as const;

export default async function WelcomePage() {
  const t = await getTranslations("preview.welcome");
  const preview = readPreview();
  const { userId } = await getAuth();
  const user = userId ? await getUser().catch(() => null) : null;
  const rows = preview.capabilities;
  const counts = countStates(rows);
  const localDatabase = Boolean(preview.demoAccount);

  const actions = userId ? (
    <Button asChild variant="ink" size="lg" suffix={<ArrowRight />}>
      <Link href="/usage">{t("openWorkspace")}</Link>
    </Button>
  ) : preview.demoAccount ? (
    <DemoSignInButton email={preview.demoAccount.email} password={preview.demoAccount.password} />
  ) : (
    <Button asChild variant="ink" size="lg" suffix={<ArrowRight />}>
      <a href="/sign-in?returnTo=/welcome">{t("signIn")}</a>
    </Button>
  );

  return (
    <div className="mx-auto w-full max-w-content space-y-12">
      <PageHeader
        title={t("title", { name: brand.name })}
        description={
          rows
            ? counts.needsKey === 0
              ? t("descriptionAllLive")
              : t("description")
            : t("descriptionNoPreview")
        }
        meta={
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            {userId
              ? t("signedInAs", { who: user?.email ?? user?.name ?? t("you") })
              : preview.demoAccount
                ? t("demoAccount", {
                    email: preview.demoAccount.email,
                    password: preview.demoAccount.password,
                  })
                : t("running")}
          </span>
        }
        actions={actions}
      />

      <MetricStrip columns={4}>
        <Metric
          label={t("metricLive")}
          value={rows ? String(counts.live) : "—"}
          footnote={t("metricLiveNote")}
        />
        <Metric
          label={t("metricLocal")}
          value={rows ? String(counts.local) : "—"}
          footnote={t("metricLocalNote")}
        />
        <Metric
          label={t("metricNeedsKey")}
          value={rows ? String(counts.needsKey) : "—"}
          footnote={t("metricNeedsKeyNote")}
        />
        <Metric
          label={t("metricDatabase")}
          value={localDatabase ? t("databaseLocal") : t("databaseYours")}
          footnote={localDatabase ? t("databaseLocalNote") : t("databaseYoursNote")}
        />
      </MetricStrip>

      <SettingsSection title={t("capabilitiesTitle")} description={t("capabilitiesDescription")}>
        {rows ? (
          <CapabilityTable rows={rows} t={t} />
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
            {t("noPreview")}
            <CopyChip value="pnpm nebutra status" prompt />
          </div>
        )}
      </SettingsSection>

      <SettingsSection title={t("nextTitle")}>
        <ol className="overflow-hidden rounded-xl border border-border bg-card shadow-glass-sm divide-y divide-border">
          {NEXT_STEPS.map((step, index) => (
            <li
              key={step.key}
              className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 px-5 py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6"
            >
              <span className="inline-flex size-6 items-center justify-center rounded-full border border-border bg-neutral-2 font-mono text-xs text-muted-foreground">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-foreground">
                  {t(`step.${step.key}.title`)}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">{t(`step.${step.key}.body`)}</p>
              </div>
              <div className="col-start-2 mt-3 sm:col-start-auto sm:mt-0">
                <CopyChip value={step.command} prompt />
              </div>
            </li>
          ))}
        </ol>
      </SettingsSection>

      {preview.siteUrl || preview.apiUrl ? (
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {preview.siteUrl ? (
            <a
              href={preview.siteUrl}
              className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("siteLink")}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
          {preview.apiUrl ? (
            <a
              href={`${preview.apiUrl}/docs`}
              className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("apiLink")}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        {t.rich("deleteHint", {
          code: (chunks) => <code className="font-mono">{chunks}</code>,
        })}
      </p>
    </div>
  );
}
