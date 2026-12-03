"use client";

import { CheckCircle as CheckCircle2, Fingerprint, Shield } from "@nebutra/icons";
import { useTranslations } from "next-intl";
import { createPublicDocsUrl } from "@/lib/docs-links";
import { CapabilityCard } from "./CapabilityCard";

const PERMISSIONS = [
  { resource: "Documents", owner: true, admin: true, member: true },
  { resource: "Projects", owner: true, admin: true, member: true },
  { resource: "API Keys", owner: true, admin: true, member: true },
  { resource: "Billing", owner: true, admin: true, member: false },
  { resource: "Workspace", owner: true, admin: false, member: false },
] as const;

const ROLES = [
  {
    name: "Owner",
    initials: "OW",
    chip: "border-primary/30 bg-primary/10 text-primary",
  },
  {
    name: "Admin",
    initials: "AD",
    chip: "border-info/30 bg-info/10 text-info",
  },
  {
    name: "Member",
    initials: "MB",
    chip: "border-border bg-muted text-muted-foreground",
  },
] as const;

export function RBACCard() {
  const t = useTranslations("microLanding.capability");

  return (
    <CapabilityCard
      title={t("rbac.title")}
      description={t("rbac.desc")}
      ctaText={t("rbac.cta")}
      ctaHref={createPublicDocsUrl("concepts/permissions")}
      icon={<Shield />}
    >
      {/* Better Auth Organizations + CASL @nebutra/permissions Matrix */}
      <div
        style={{ boxShadow: "var(--ring-hairline)" }}
        className="relative mt-auto flex w-full max-w-[440px] origin-bottom flex-col overflow-hidden rounded-t-[var(--radius-card)] border-x border-t border-border bg-card"
      >
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-muted/30 px-5 py-3.5 text-xs font-medium text-muted-foreground">
          <Fingerprint className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Better Auth · CASL</span>
          <span className="ml-auto shrink-0 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-success-strong">
            @nebutra/permissions
          </span>
        </div>

        <table className="w-full flex-1 border-collapse text-left text-sm">
          <thead className="bg-transparent">
            <tr className="border-b border-border/60">
              <th className="w-[40%] px-5 py-3 text-xs font-medium text-muted-foreground">
                Resource
              </th>
              {ROLES.map((role) => (
                <th key={role.name} className="px-2 py-3 text-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`inline-flex size-6 items-center justify-center rounded-full border font-mono text-[10px] font-semibold ${role.chip}`}
                    >
                      {role.initials}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">{role.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-transparent">
            {PERMISSIONS.map((row, i) => (
              <tr
                key={row.resource}
                className={`transition-colors hover:bg-muted/35 ${
                  i < PERMISSIONS.length - 1 ? "border-b border-border/40" : ""
                }`}
              >
                <td className="px-5 py-3 text-sm font-medium text-foreground">{row.resource}</td>
                {([row.owner, row.admin, row.member] as const).map((allowed, j) => (
                  <td key={ROLES[j]?.name ?? j} className="py-3 text-center">
                    <span className="inline-flex h-full w-full items-center justify-center">
                      {allowed ? (
                        <span className="inline-flex size-6 items-center justify-center rounded-full bg-success/12">
                          <CheckCircle2 className="size-4 text-success-strong" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="inline-flex size-6 items-center justify-center rounded-full border border-border/60">
                          <span className="h-[1.5px] w-2.5 rounded-full bg-border" />
                        </span>
                      )}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CapabilityCard>
  );
}
