"use client";

import { ArrowRight, ChevronDown } from "@nebutra/icons";
import { Badge, Button, CopyButton, Input, Toggle } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { LanguageStrip } from "@/components/home-visuals";
import { useDesignLocale } from "@/components/locale-provider";

/**
 * Compact click-to-copy token pill.
 * Uses `@nebutra/ui` `CopyButton` with `copiedLabel={false}` so the token name
 * remains readable while the trailing copy icon morphs into a check mark.
 */
export function CopyTokenPill({
  value,
  label,
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const { t } = useDesignLocale();
  const display = label ?? value;
  return (
    <CopyButton
      className={cn(
        "h-6 max-w-full justify-between gap-1.5 rounded-sm bg-muted/60 px-2 font-mono text-foreground text-xs tabular-nums hover:bg-muted",
        className,
      )}
      copiedLabel={false}
      iconPosition="trailing"
      label={display}
      showToast={false}
      size="tiny"
      successMessage={t(`Copied ${value}`, `已复制 ${value}`)}
      timeout={1400}
      variant="ghost"
      value={value}
    />
  );
}

/**
 * Quiet progressive-disclosure wrapper for raw token tables, OKLCH floats,
 * and source provenance so visual specimens stay front and center.
 */
export function CollapsibleRawDrawer({
  labelEn = "Inspect raw token values",
  labelZh = "展开底层令牌参数表",
  count,
  defaultOpen = false,
  children,
}: {
  labelEn?: string;
  labelZh?: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const { t } = useDesignLocale();

  return (
    <div className="mt-6 rounded-lg border border-border bg-card/50">
      <div className="flex items-center justify-between px-4 py-2.5">
        <Button
          aria-expanded={open}
          className="h-8 gap-2 px-2 text-muted-foreground text-xs hover:text-foreground"
          onClick={() => setOpen((prev) => !prev)}
          size="sm"
          suffix={
            <ChevronDown
              aria-hidden
              className={cn(
                "size-3.5 transition-[transform,rotate] duration-micro ease-out motion-reduce:transition-none",
                open && "rotate-180",
              )}
            />
          }
          variant="ghost"
        >
          <span>{t(labelEn, labelZh)}</span>
          {typeof count === "number" ? (
            <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-2xs text-muted-foreground tabular-nums">
              {count}
            </span>
          ) : null}
        </Button>
      </div>
      {open ? <div className="border-border border-t px-4 py-4 sm:px-6">{children}</div> : null}
    </div>
  );
}

/**
 * Interactive 3-layer flow diagram (`Primitive -> Semantic Role -> Live Component`).
 * Replaces the static prose `/tokens/layers` and `/tokens/switchability` pages
 * with a single visual specimen driven live by the active Design Language.
 */
export function TokenLayerFlowDiagram() {
  const { t } = useDesignLocale();
  const [autoPromote, setAutoPromote] = React.useState(true);
  const [projectName, setProjectName] = React.useState("sailor-edge");

  const primitives = [
    { name: "neutral-2", swatchClass: "bg-neutral-2 border border-border", copy: "bg-neutral-2" },
    { name: "neutral-12", swatchClass: "bg-neutral-12", copy: "text-neutral-12" },
    { name: "blue-9", swatchClass: "bg-blue-9", copy: "bg-blue-9" },
    {
      name: "radius · 4–12px",
      swatchClass: "rounded-md border border-foreground/40 bg-muted",
      copy: "rounded-md",
    },
  ] as const;

  const roles = [
    {
      roleEn: "Surface",
      roleZh: "容器表面",
      cssVar: "--card",
      utility: "bg-card",
      previewClass: "bg-card border border-border",
    },
    {
      roleEn: "Primary ink",
      roleZh: "主前景色",
      cssVar: "--foreground",
      utility: "text-foreground",
      previewClass: "bg-foreground",
    },
    {
      roleEn: "Brand accent",
      roleZh: "主强调色",
      cssVar: "--primary",
      utility: "bg-primary",
      previewClass: "bg-primary",
    },
    {
      roleEn: "Card geometry",
      roleZh: "卡片圆角",
      cssVar: "--radius-card",
      utility: "rounded-card",
      previewClass: "rounded-card border border-foreground/50 bg-muted",
    },
    {
      roleEn: "Control shadow",
      roleZh: "控件阴影",
      cssVar: "--shadow-xs",
      utility: "shadow-xs",
      previewClass: "rounded-sm bg-background shadow-xs border border-border",
    },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <LanguageStrip />

      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1.15fr_auto_1.25fr] lg:items-stretch">
        {/* Layer 1: Primitives */}
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">
                01 · Primitive
              </span>
              <span className="font-mono text-2xs text-muted-foreground">core.json</span>
            </div>
            <h3 className="m-0 mt-1.5 font-sans text-base text-foreground">
              {t("Raw scales", "原子色阶与尺度")}
            </h3>
            <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
              {t(
                "Perceptually uniform steps and raw pixel geometry. Never referenced directly by product screens.",
                "感知均匀的色阶与基础几何尺寸，业务界面不直接耦合。",
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            {primitives.map((item) => (
              <div
                className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-background px-2.5 py-2"
                key={item.name}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <span className={cn("size-4 shrink-0 rounded-xs", item.swatchClass)} />
                  <span className="font-mono text-foreground text-xs">{item.name}</span>
                </span>
                <CopyTokenPill value={item.copy} />
              </div>
            ))}
          </div>
        </div>

        {/* Connector 1 -> 2 */}
        <div
          aria-hidden
          className="hidden items-center justify-center text-muted-foreground lg:flex"
        >
          <ArrowRight className="size-4" />
        </div>

        {/* Layer 2: Semantic Roles */}
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">
                02 · Semantic Role
              </span>
              <span className="font-mono text-2xs text-muted-foreground">semantic.json</span>
            </div>
            <h3 className="m-0 mt-1.5 font-sans text-base text-foreground">
              {t("Intent aliases", "语义角色映射")}
            </h3>
            <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
              {t(
                "Design languages rebind these CSS variables at runtime — light and dark modes resolve independently.",
                "切换设计语言或亮暗模式时，仅重绑定这一层语义变量。",
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            {roles.map((role) => (
              <div
                className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-background px-2.5 py-1.5"
                key={role.cssVar}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className={cn("size-4 shrink-0 rounded-xs", role.previewClass)} />
                  <span className="truncate text-neutral-11 text-xs">
                    {t(role.roleEn, role.roleZh)}
                  </span>
                </span>
                <CopyTokenPill value={role.utility} />
              </div>
            ))}
          </div>
        </div>

        {/* Connector 2 -> 3 */}
        <div
          aria-hidden
          className="hidden items-center justify-center text-muted-foreground lg:flex"
        >
          <ArrowRight className="size-4" />
        </div>

        {/* Layer 3: Live Component */}
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-background p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">
                03 · Component
              </span>
              <span className="font-mono text-2xs text-muted-foreground">@nebutra/ui</span>
            </div>
            <h3 className="m-0 mt-1.5 font-sans text-base text-foreground">
              {t("Live UI surface", "真实组件实时响应")}
            </h3>
            <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
              {t(
                "Zero code changes: radius, accent, font face, and shadow respond together.",
                "零业务代码改动：圆角、强调色、字体与阴影随设计语言同步切换。",
              )}
            </p>
          </div>

          <div className="flex flex-col gap-3.5 rounded-card border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-medium text-foreground text-sm tracking-heading">
                {t("Production release", "生产环境发布")}
              </span>
              <Badge size="sm" variant="green-subtle">
                {t("Ready", "就绪")}
              </Badge>
            </div>

            <Input
              aria-label={t("Service name", "服务名称")}
              onChange={(event) => setProjectName(event.target.value)}
              size="sm"
              value={projectName}
            />

            <Toggle
              checked={autoPromote}
              className="w-full justify-between"
              onChange={setAutoPromote}
              size="small"
            >
              <span className="text-muted-foreground text-xs">
                {t("Auto-promote healthy canary", "金丝雀健康时自动全量")}
              </span>
            </Toggle>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button size="sm" variant="outline">
                {t("Preview", "预览")}
              </Button>
              <Button size="sm">{t("Deploy", "立即部署")}</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
