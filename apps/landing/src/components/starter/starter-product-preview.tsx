"use client";

import { BrandMark } from "@nebutra/brand";
import { Check, FileText, GridSquare, Inbox, ShieldCheck, Sparkles } from "@nebutra/icons";
import { SidebarLogoPlate } from "@nebutra/ui/patterns";
import { Badge, Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import { useTranslations } from "next-intl";

type PreviewSurface = "workspace" | "inbox" | "matrix";

const PREVIEW_MATRIX = [
  {
    id: "northstar",
    doc: "Northstar_MSA_2026.pdf",
    value: "$148,000",
    noticeKey: "matrix.rows.northstar.notice",
    capKey: "matrix.rows.northstar.cap",
    riskKey: "matrix.rows.northstar.risk",
    riskTone: "amber-subtle" as const,
  },
  {
    id: "helios",
    doc: "Helios_Order_Form.pdf",
    value: "$64,800",
    noticeKey: "matrix.rows.helios.notice",
    capKey: "matrix.rows.helios.cap",
    riskKey: "matrix.rows.helios.risk",
    riskTone: "green-subtle" as const,
  },
  {
    id: "kestrel",
    doc: "Kestrel_DPA_v3.docx",
    value: "$92,400",
    noticeKey: "matrix.rows.kestrel.notice",
    capKey: "matrix.rows.kestrel.cap",
    riskKey: "matrix.rows.kestrel.risk",
    riskTone: "red-subtle" as const,
  },
  {
    id: "solstice",
    doc: "Solstice_Order_2026.pdf",
    value: "$312,000",
    noticeKey: "matrix.rows.solstice.notice",
    capKey: "matrix.rows.solstice.cap",
    riskKey: "matrix.rows.solstice.risk",
    riskTone: "amber-subtle" as const,
  },
] as const;

/**
 * Interactive AI-native workspace frame rendered inside the starter hero.
 *
 * Mirrors the exact single-layer recessed shell on `/app` (`Workspace`, `Inbox`,
 * `Matrix`) so visitors see one cohesive product from hero preview to live app.
 */
export function StarterProductPreview({ brandName }: { brandName: string }) {
  const t = useTranslations("site.appDemo") as unknown as (
    key: string,
    values?: Record<string, string | number>,
  ) => string;

  const navItems: Array<{ id: PreviewSurface; label: string; icon: typeof Sparkles }> = [
    { id: "workspace", label: t("nav.workspace"), icon: Sparkles },
    { id: "inbox", label: t("nav.inbox"), icon: Inbox },
    { id: "matrix", label: t("nav.matrix"), icon: GridSquare },
  ];

  return (
    <div className="hero-visual mx-auto mt-10 max-w-content text-start md:mt-12">
      <div className="rounded-[var(--radius-xl)] border border-border bg-muted/45 p-1.5 shadow-ambient-sm">
        <Tabs
          defaultValue="workspace"
          className="grid grid-cols-1 gap-1.5 md:grid-cols-[12rem_minmax(0,1fr)]"
        >
          {/* Recessed navigation rail */}
          <aside className="flex flex-col justify-between gap-4 p-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex min-w-0 items-center gap-2">
                  <SidebarLogoPlate logo={<BrandMark size={13} />} name={brandName} size="sm" />
                  <span className="truncate text-sm font-medium text-foreground">{brandName}</span>
                </div>
                <span className="rounded-full border border-border bg-card px-1.5 py-px text-[11px] font-medium text-muted-foreground">
                  {t("planPro")}
                </span>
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
                      icon={<Icon size={14} aria-hidden="true" />}
                      className="h-8 flex-1 justify-start rounded-[var(--radius-md)] px-2.5 text-xs md:w-full md:flex-none"
                    >
                      {item.label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            <div className="hidden space-y-1 border-t border-border/70 pt-2.5 text-xs text-muted-foreground md:block">
              <p className="px-1.5 text-[11px] font-medium">{t("recentRuns")}</p>
              <p className="truncate rounded-[var(--radius-sm)] bg-muted/70 px-1.5 py-1 text-foreground">
                {t("runs.renewal.title")}
              </p>
              <p className="truncate px-1.5 py-1">{t("runs.dpa.title")}</p>
            </div>
          </aside>

          {/* Elevated workspace canvas */}
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card">
            {/* Workspace split preview */}
            <TabsContent value="workspace" className="m-0">
              <div className="flex h-10 items-center justify-between border-b border-border px-4 text-xs">
                <span className="truncate font-heading text-sm text-foreground">
                  {t("runs.renewal.title")}
                </span>
                <span className="font-mono text-muted-foreground tabular-nums">
                  {t("workspace.sourcesCount", { count: 3 })}
                </span>
              </div>

              <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] lg:divide-x lg:divide-y-0">
                <div className="space-y-3.5 p-4">
                  <div className="ms-auto max-w-md rounded-2xl bg-muted/65 px-3.5 py-2.5 text-xs">
                    <span className="font-mono text-muted-foreground">{"@Vault  @Billing"}</span>
                    <p className="mt-1 leading-relaxed text-foreground">
                      {t("runs.renewal.prompt")}
                    </p>
                  </div>

                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                    <span>{t("workspace.traceSummary", { count: 3, duration: "1.4s" })}</span>
                  </p>

                  <ul className="space-y-2 text-xs leading-relaxed text-foreground/90">
                    {(["runs.renewal.f1", "runs.renewal.f2"] as const).map((key, idx) => (
                      <li key={key} className="flex items-start gap-2">
                        <span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground" />
                        <span>
                          {t(key)}
                          <span className="ms-1 inline-flex h-4 min-w-4 items-center justify-center rounded-[var(--radius-xs)] bg-muted px-1 font-mono text-[10px] text-muted-foreground tabular-nums">
                            {idx + 1}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-muted/15 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <FileText size={13} aria-hidden="true" className="text-muted-foreground" />
                    <span className="truncate">{t("runs.renewal.artifactTitle")}</span>
                  </div>
                  <div className="mt-2.5 rounded-[var(--radius-md)] border border-border/80 bg-card p-3 text-xs leading-relaxed whitespace-pre-line text-foreground/90">
                    {t("runs.renewal.artifactBody")}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Inbox staged diff preview */}
            <TabsContent value="inbox" className="m-0">
              <div className="flex h-10 items-center justify-between border-b border-border px-4 text-xs">
                <span className="font-heading text-sm text-foreground">{t("nav.inbox")}</span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>{t("inbox.items.refund.policy")}</span>
                </span>
              </div>
              <div className="space-y-3.5 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">{t("inbox.items.refund.agent")}</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">
                    {t("inbox.items.refund.title")}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("inbox.items.refund.meta")}
                  </p>
                </div>
                <div className="overflow-hidden rounded-[var(--radius-md)] border border-border font-mono text-xs">
                  <div className="border-b border-border bg-destructive/10 px-3.5 py-2.5 text-foreground">
                    <span className="me-2 text-destructive-strong">{"-"}</span>
                    {t("inbox.items.refund.before")}
                  </div>
                  <div className="bg-success/10 px-3.5 py-2.5 text-foreground">
                    <span className="me-2 text-success-strong">{"+"}</span>
                    {t("inbox.items.refund.after")}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <span className="inline-flex items-center gap-1 rounded-[var(--radius-md)] bg-foreground px-2.5 py-1 text-background">
                    <Check size={12} aria-hidden="true" />
                    {t("inbox.approveAction")}
                  </span>
                </div>
              </div>
            </TabsContent>

            {/* Matrix extraction preview */}
            <TabsContent value="matrix" className="m-0">
              <div className="flex h-10 items-center justify-between border-b border-border px-4 text-xs">
                <span className="font-heading text-sm text-foreground">{t("nav.matrix")}</span>
                <span className="text-muted-foreground tabular-nums">
                  {t("matrix.meta", { rows: PREVIEW_MATRIX.length, cols: 4 })}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-start text-xs">
                  <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                    <tr className="divide-x divide-border/60">
                      <th className="px-3.5 py-2 text-start font-medium">
                        {t("matrix.colDocument")}
                      </th>
                      <th className="px-3.5 py-2 text-end font-medium">{t("matrix.colValue")}</th>
                      <th className="px-3.5 py-2 text-start font-medium">{t("matrix.colCap")}</th>
                      <th className="px-3.5 py-2 text-start font-medium">{t("matrix.colRisk")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {PREVIEW_MATRIX.map((row) => (
                      <tr key={row.id} className="divide-x divide-border/60">
                        <td className="px-3.5 py-2.5 font-mono font-medium text-foreground">
                          {row.doc}
                        </td>
                        <td className="px-3.5 py-2.5 text-end font-mono text-foreground tabular-nums">
                          {row.value}
                        </td>
                        <td className="px-3.5 py-2.5 text-muted-foreground">{t(row.capKey)}</td>
                        <td className="px-3.5 py-2.5">
                          <Badge variant={row.riskTone} size="sm">
                            {t(row.riskKey)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
