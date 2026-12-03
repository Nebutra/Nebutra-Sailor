"use client";

import { Database } from "@nebutra/icons";
import { useTranslations } from "next-intl";
import { createPublicDocsUrl } from "@/lib/docs-links";
import { CapabilityCard } from "./CapabilityCard";

const CODE_LINES = [
  { num: 1, text: "import { getTenantDb } from '@nebutra/db';", type: "import" as const },
  {
    num: 2,
    text: "import { getCurrentTenantId } from '@nebutra/tenant';",
    type: "import" as const,
  },
  { num: 3, text: "", type: "blank" as const },
  { num: 4, text: "export async function listContent() {", type: "code" as const },
  { num: 5, text: "  const tenantId = getCurrentTenantId();", type: "code" as const },
  { num: 6, text: "  const db = getTenantDb(tenantId);", type: "key" as const },
  { num: 7, text: "", type: "blank" as const },
  { num: 8, text: "  return db.content.findMany({", type: "code" as const },
  { num: 9, text: "    where: { status: 'PUBLISHED' },", type: "code" as const },
  { num: 10, text: "    orderBy: { createdAt: 'desc' },", type: "code" as const },
  { num: 11, text: "  });", type: "code" as const },
  { num: 12, text: "}", type: "code" as const },
];

function getLineClass(type: string, text: string): string {
  if (type === "key") {
    return "font-semibold text-success-strong";
  }
  if (type === "import") {
    return "text-primary";
  }
  if (
    text.includes("return") ||
    text.includes("const") ||
    text.includes("export") ||
    text.includes("async")
  ) {
    return "text-primary";
  }
  return "text-foreground";
}

export function MultiTenantCard() {
  const t = useTranslations("microLanding.capability");

  return (
    <CapabilityCard
      title={t("multiTenant.title")}
      description={t("multiTenant.desc")}
      ctaText={t("multiTenant.cta")}
      ctaHref={createPublicDocsUrl("database/rls")}
      icon={<Database />}
    >
      {/* Code editor + real Postgres RLS verification output */}
      <div
        style={{ boxShadow: "var(--ring-hairline)" }}
        className="relative mt-auto w-full max-w-[420px] origin-bottom overflow-hidden rounded-t-[var(--radius-card)] border-x border-t border-border bg-card"
      >
        {/* Window Chrome */}
        <div className="flex items-center gap-1.5 border-b border-border/60 bg-muted/40 px-4 py-2.5">
          <div className="size-2.5 rounded-full bg-border" />
          <div className="size-2.5 rounded-full bg-border" />
          <div className="size-2.5 rounded-full bg-border" />
        </div>

        {/* File Tabs */}
        <div className="flex border-b border-border/60 bg-muted/20">
          <div className="flex items-center gap-1.5 border-b-2 border-primary bg-card px-4 py-2 font-mono text-[11px] font-medium text-foreground">
            <span className="size-2 rounded-[var(--radius-sm)] bg-info/60" />
            content.ts
          </div>
          <div className="flex items-center gap-1.5 px-4 py-2 font-mono text-[11px] text-muted-foreground">
            <span className="size-2 rounded-[var(--radius-sm)] bg-success/50" />
            schema.prisma
          </div>
          <div className="flex items-center gap-1.5 px-4 py-2 font-mono text-[11px] text-muted-foreground">
            <span className="size-2 rounded-[var(--radius-sm)] bg-warning/50" />
            rls.sql
          </div>
        </div>

        {/* Code Area with Line Numbers */}
        <div className="overflow-x-auto bg-transparent py-2">
          <pre className="whitespace-pre font-mono text-[12px] leading-[1.65] sm:text-[12.5px]">
            {CODE_LINES.map((line) => (
              <div
                key={line.num}
                className={`flex ${line.type === "key" ? "border-l-2 border-success/60 bg-success/10" : ""}`}
              >
                <span className="w-9 shrink-0 select-none pr-3 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                  {line.num}
                </span>
                <span className={getLineClass(line.type, line.text)}>{line.text || "\u00a0"}</span>
              </div>
            ))}
          </pre>
        </div>

        {/* Verification Terminal Output */}
        <div className="border-t border-border/60 bg-muted/30 px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">Postgres RLS</span>
            <span className="font-mono text-[11px]">{"/// @rls"}</span>
          </div>
          <div className="space-y-0.5 font-mono text-[11px] leading-relaxed tabular-nums">
            <p className="text-muted-foreground">$ pnpm --filter @nebutra/db db:check</p>
            <p className="font-semibold text-success-strong">
              ✔ 91 RLS policies generated &amp; verified
            </p>
            <p className="text-muted-foreground">0 unscoped Prisma queries detected</p>
          </div>
        </div>
      </div>
    </CapabilityCard>
  );
}
