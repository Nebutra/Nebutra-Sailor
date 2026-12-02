"use client";
// @primitive-exempt: the language options are toggle chips led by the language's palette glyph, and the product scene sidebar mirrors a compact workspace rail.

/**
 * The home page's live product scene: a flagship workspace built entirely from `@nebutra/ui`.
 *
 * Nothing in the scene is a screenshot or a mock. Both `LanguageStrip` above it and
 * `ProductScene`'s sidebar rail use `useSlidingIndicator` so switching design languages
 * or product views glides smoothly while re-skinning every live primitive underneath.
 */

import { BrandMark } from "@nebutra/brand";
import { brand } from "@nebutra/brand/metadata";
import {
  Analytics,
  Box,
  GitBranch,
  Globe,
  Key,
  MagnifyingGlass,
  Plus,
  SettingsSliders,
} from "@nebutra/icons";
import { LANGUAGES, useDesignLanguage } from "@nebutra/theme/language-switcher";
import { useTheme } from "@nebutra/tokens";
import {
  Badge,
  Button,
  CopyButton,
  Input,
  Kbd,
  Select,
  StatusDot,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  Toggle,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { type Mode, PaletteDots } from "@/components/language-gallery";
import { useDesignLocale } from "@/components/locale-provider";
import { translateLanguageTagline } from "@/lib/i18n-labels";
import { useMounted } from "@/lib/use-mounted";
import { useSlidingIndicator } from "@/lib/use-sliding-indicator";

type View = "overview" | "deployments" | "keys" | "domains" | "settings";

const DEPLOYMENTS = [
  {
    id: "d1",
    name: "sailor-web",
    commit: "fix: tenant switch keeps the active plan",
    state: "READY",
    env: "Production",
    branch: "main",
    age: "2m",
  },
  {
    id: "d2",
    name: "sailor-web",
    commit: "feat: usage-based billing preview",
    state: "BUILDING",
    env: "Preview",
    branch: "billing/usage",
    age: "6m",
  },
  {
    id: "d3",
    name: "gateway",
    commit: "perf: cache tenant lookups per request",
    state: "READY",
    env: "Production",
    branch: "main",
    age: "1h",
  },
  {
    id: "d4",
    name: "sailor-docs",
    commit: "docs: China billing rails",
    state: "ERROR",
    env: "Preview",
    branch: "docs/cn-billing",
    age: "3h",
  },
  {
    id: "d5",
    name: "studio",
    commit: "chore: bump sanity to v5",
    state: "READY",
    env: "Preview",
    branch: "deps/sanity",
    age: "1d",
  },
] as const;

const KEYS = [
  {
    id: "k1",
    name: "Production gateway",
    secret: "nb_live_8f3a…c91d",
    scope: "Read and write",
    used: "2m ago",
  },
  { id: "k2", name: "CI preview", secret: "nb_test_21b7…04ae", scope: "Read only", used: "1h ago" },
  {
    id: "k3",
    name: "Local development",
    secret: "nb_test_9c0e…77f2",
    scope: "Read only",
    used: "6d ago",
  },
] as const;

const DOMAINS = [
  { domain: brand.domains.design, cert: "READY", edge: "Global Anycast", latency: "18 ms" },
  { domain: brand.domains.api, cert: "READY", edge: "iad1 · fra1 · hkg1", latency: "24 ms" },
  {
    domain: `staging.${brand.domains.landing}`,
    cert: "BUILDING",
    edge: "Preview TLS",
    latency: "41 ms",
  },
] as const;

const RAIL: ReadonlyArray<{ id: View; en: string; zh: string; icon: typeof Analytics }> = [
  { id: "overview", en: "Overview", zh: "运行总览", icon: Analytics },
  { id: "deployments", en: "Deployments", zh: "部署记录", icon: Box },
  { id: "keys", en: "API keys", zh: "API 密钥", icon: Key },
  { id: "domains", en: "Domains", zh: "域名与证书", icon: Globe },
  { id: "settings", en: "Settings", zh: "工作区设置", icon: SettingsSliders },
];

function OverviewPanel({ onJump }: { onJump: (view: View) => void }) {
  const { t } = useDesignLocale();
  const metrics = [
    {
      label: t("Edge requests (24h)", "边缘请求量 (24h)"),
      value: "4.82M",
      delta: "+12.4%",
    },
    {
      label: t("Global p95 latency", "全球 p95 延迟"),
      value: "21 ms",
      delta: "-3 ms",
    },
    {
      label: t("Active preview branches", "活跃预览分支"),
      value: "14",
      delta: "100% TLS",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {metrics.map((metric) => (
          <div
            className="flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-hairline bg-background p-3.5"
            key={metric.label}
          >
            <span className="text-muted-foreground text-xs">{metric.label}</span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground text-xl tabular-nums tracking-heading">
                {metric.value}
              </span>
              <Badge className="tabular-nums" size="sm" variant="green-subtle">
                {metric.delta}
              </Badge>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-hairline bg-background px-4 py-3">
        <div className="flex items-center gap-2.5">
          <StatusDot label state="READY" titlePrefix="sailor-web" />
          <span className="text-neutral-11 text-xs">
            {t(
              "Production is healthy on main · last promoted 2m ago.",
              "main 生产分支运行健康 · 2 分钟前完成灰度提升。",
            )}
          </span>
        </div>
        <Button onClick={() => onJump("deployments")} size="sm" variant="outline">
          {t("Inspect deployments", "查看部署列表")}
        </Button>
      </div>
    </div>
  );
}

function DeploymentsPanel() {
  const { t } = useDesignLocale();
  const [query, setQuery] = React.useState("");
  const rows = DEPLOYMENTS.filter((row) =>
    `${row.name} ${row.commit} ${row.branch}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Input
          aria-label={t("Search deployments", "搜索部署")}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("Search deployments", "搜索服务、提交或分支…")}
          prefix={<MagnifyingGlass />}
          value={query}
        />
        <Button className="hidden sm:inline-flex" prefix={<GitBranch />} variant="outline">
          main
        </Button>
        <Button prefix={<Plus />}>
          <span className="hidden sm:inline">{t("New deployment", "新建部署")}</span>
          <span className="sm:hidden">{t("New", "新建")}</span>
        </Button>
      </div>
      <Table bare>
        <TableHeader>
          <TableRow>
            <TableHead>{t("Deployment", "服务与提交")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("Environment", "环境")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("Branch", "分支")}</TableHead>
            <TableHead className="text-end">{t("Age", "耗时")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    {row.name}
                    <StatusDot label state={row.state} titlePrefix={row.name} />
                  </span>
                  <span className="max-w-[18rem] truncate text-muted-foreground text-xs sm:max-w-sm">
                    {row.commit}
                  </span>
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <Badge variant={row.env === "Production" ? "secondary" : "outline"}>
                  {row.env === "Production" ? t("Production", "生产") : t("Preview", "预览")}
                </Badge>
              </TableCell>
              <TableCell className="hidden font-mono text-muted-foreground text-xs sm:table-cell">
                {row.branch}
              </TableCell>
              <TableCell className="text-end text-muted-foreground tabular-nums">
                {row.age}
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={4}>
                {t(`Nothing matches “${query}”.`, `未找到匹配“${query}”的部署记录。`)}
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </div>
  );
}

function KeysPanel() {
  const { t } = useDesignLocale();
  const [approval, setApproval] = React.useState("on");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Switch name="home-approval" onValueChange={setApproval} value={approval}>
            <Switch.Control label={t("Approval on", "需审批")} value="on" />
            <Switch.Control label={t("Off", "免审")} value="off" />
          </Switch>
          <span className="hidden text-muted-foreground text-xs sm:inline">
            {t("New keys need an admin to approve them.", "新签发生产密钥需工作区管理员二次确认。")}
          </span>
        </div>
        <Button prefix={<Plus />}>{t("Create key", "创建密钥")}</Button>
      </div>
      <Table bare>
        <TableHeader>
          <TableRow>
            <TableHead>{t("Name", "名称")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("Scope", "权限范围")}</TableHead>
            <TableHead className="text-end">{t("Last used", "最近调用")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {KEYS.map((key) => (
            <TableRow key={key.id}>
              <TableCell>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium text-foreground">{key.name}</span>
                  <span className="flex items-center gap-1 font-mono text-muted-foreground text-xs">
                    {key.secret}
                    <CopyButton
                      showToast={false}
                      size="icon"
                      successMessage={`${key.name} key copied`}
                      tooltipText={t("Copy key", "复制密钥")}
                      value={key.secret}
                    />
                  </span>
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <Badge variant={key.scope === "Read only" ? "outline" : "secondary"}>
                  {key.scope === "Read only" ? t("Read only", "只读") : t("Read and write", "读写")}
                </Badge>
              </TableCell>
              <TableCell className="text-end text-muted-foreground tabular-nums">
                {key.used}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function DomainsPanel() {
  const { t } = useDesignLocale();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground text-xs">
          {t(
            "Zero-downtime TLS certificates renew automatically 30 days before expiry.",
            "边缘 TLS 证书提前 30 天自动零停机续期。",
          )}
        </span>
        <Button prefix={<Plus />} size="sm" variant="outline">
          {t("Add domain", "绑定域名")}
        </Button>
      </div>
      <Table bare>
        <TableHeader>
          <TableRow>
            <TableHead>{t("Domain", "域名")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("Routing", "边缘节点")}</TableHead>
            <TableHead className="text-end">{t("Edge RTT", "握手延迟")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {DOMAINS.map((row) => (
            <TableRow key={row.domain}>
              <TableCell>
                <span className="flex items-center gap-2 font-mono font-medium text-foreground text-xs">
                  {row.domain}
                  <StatusDot label state={row.cert} titlePrefix={row.domain} />
                </span>
              </TableCell>
              <TableCell className="hidden text-muted-foreground text-xs sm:table-cell">
                {row.edge}
              </TableCell>
              <TableCell className="text-end font-mono text-muted-foreground text-xs tabular-nums">
                {row.latency}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function SettingsPanel() {
  const { t } = useDesignLocale();
  const [region, setRegion] = React.useState("fra1");
  const [protectPreviews, setProtectPreviews] = React.useState(true);
  const [auditStream, setAuditStream] = React.useState(true);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-hairline bg-background p-4">
        <Select
          id="scene-region"
          label={t("Primary compute region", "主计算区域")}
          onValueChange={(next) => {
            if (next) setRegion(next);
          }}
          options={[
            { value: "fra1", label: "Frankfurt (eu-central-1)" },
            { value: "iad1", label: "Washington, D.C. (us-east-1)" },
            { value: "hkg1", label: "Hong Kong (ap-east-1)" },
          ]}
          size="small"
          value={region}
        />
        <p className="m-0 text-muted-foreground text-xs">
          {t(
            "Database reads stick to the nearest replica; writes route to primary.",
            "只读查询自动路由至最近边缘副本，写入事务直连主区。",
          )}
        </p>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-hairline bg-background p-4">
        <Toggle
          checked={protectPreviews}
          className="w-full justify-between"
          onChange={setProtectPreviews}
          size="small"
        >
          <span className="font-medium text-foreground text-xs">
            {t("SSO preview protection", "预览环境 SSO 访问保护")}
          </span>
        </Toggle>
        <Toggle
          checked={auditStream}
          className="w-full justify-between"
          onChange={setAuditStream}
          size="small"
        >
          <span className="font-medium text-foreground text-xs">
            {t("Immutable audit log stream", "不可篡改审计日志流")}
          </span>
        </Toggle>
      </div>
    </div>
  );
}

/** A real product window: interactive rail with sliding indicator, synced tabs, and live panels. */
export function ProductScene({ className }: { className?: string }) {
  const { isZh, t } = useDesignLocale();
  const [view, setView] = React.useState<View>("deployments");
  const railRef = React.useRef<HTMLDivElement | null>(null);
  const indicator = useSlidingIndicator(railRef, 'button[data-active="true"]', [view, isZh]);

  const activeItem = RAIL.find((item) => item.id === view) ?? {
    id: "deployments" as const,
    en: "Deployments",
    zh: "部署记录",
  };

  return (
    <div
      className={cn(
        "grid overflow-hidden rounded-[var(--radius-card)] border border-hairline bg-card text-card-foreground shadow-ambient-md md:grid-cols-[13.5rem_1fr]",
        className,
      )}
    >
      <aside className="hidden flex-col gap-1 border-hairline border-e bg-background p-3 md:flex">
        <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-3">
          <div className="flex items-center gap-2">
            <BrandMark size={18} />
            <span className="font-medium text-foreground text-sm">Acme Cloud</span>
          </div>
          <Badge size="sm" variant="outline">
            Pro
          </Badge>
        </div>
        <div
          className="group relative flex flex-col gap-0.5"
          data-indicator-ready={indicator.ready ? "true" : undefined}
          ref={railRef}
        >
          {indicator.ready ? (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute start-0 top-0 z-0 rounded-[var(--radius-md)] bg-accent",
                indicator.animated &&
                  "transition-[transform,width,height,opacity] duration-flow ease-out motion-reduce:transition-none",
              )}
              data-slot="scene-rail-indicator"
              style={{
                width: `${indicator.width}px`,
                height: `${indicator.height}px`,
                transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
              }}
            />
          ) : null}
          {RAIL.map((item) => {
            const current = item.id === view;
            return (
              <button
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative z-10 flex h-8 w-full cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2.5 text-start font-medium text-sm transition-colors duration-micro",
                  current
                    ? "bg-accent text-foreground group-data-[indicator-ready=true]:bg-transparent"
                    : "text-muted-foreground hover:text-foreground",
                )}
                data-active={current ? "true" : undefined}
                key={item.id}
                onClick={() => setView(item.id)}
                type="button"
              >
                <item.icon aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{isZh ? item.zh : item.en}</span>
              </button>
            );
          })}
        </div>
      </aside>
      <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 font-heading text-foreground text-xl tracking-heading">
            {isZh ? activeItem.zh : activeItem.en}
          </h2>
          <div className="md:hidden">
            <Tabs
              aria-label={t("Product view", "产品工作台视图")}
              selected={view}
              setSelected={(value) => setView(value as View)}
              size="sm"
              tabs={RAIL.map((item) => ({
                title: isZh ? item.zh : item.en,
                value: item.id,
              }))}
            />
          </div>
        </div>
        {view === "overview" ? <OverviewPanel onJump={setView} /> : null}
        {view === "deployments" ? <DeploymentsPanel /> : null}
        {view === "keys" ? <KeysPanel /> : null}
        {view === "domains" ? <DomainsPanel /> : null}
        {view === "settings" ? <SettingsPanel /> : null}
      </div>
    </div>
  );
}

/**
 * The nine languages as one row of options, directly above the scene they act
 * on. Uses `useSlidingIndicator` so the active pill glides across design languages.
 */
export function LanguageStrip() {
  const { active, select } = useDesignLanguage();
  const { resolvedTheme } = useTheme();
  const { isZh, t } = useDesignLocale();
  const mounted = useMounted();
  const mode: Mode = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const current = LANGUAGES.find((language) => language.id === active) ?? LANGUAGES[0];
  const localizedTagline = current
    ? translateLanguageTagline(current.id, current.tagline, isZh)
    : null;
  const stripRef = React.useRef<HTMLFieldSetElement | null>(null);
  const indicator = useSlidingIndicator(stripRef, 'button[aria-pressed="true"]', [active]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="m-0 text-muted-foreground text-sm">
          <span className="font-medium text-foreground">{current?.name}</span>
          {localizedTagline ? <span> — {localizedTagline}</span> : null}
        </p>
        <p className="m-0 hidden items-center gap-1.5 text-muted-foreground text-sm sm:flex">
          {t(
            `Same product, ${LANGUAGES.length} languages · press`,
            `同一套组件，${LANGUAGES.length} 套设计语言实时重绘 · 按`,
          )}{" "}
          <Kbd small>L</Kbd>
        </p>
      </div>
      <fieldset
        className="group relative -mx-4 flex min-w-0 gap-2 overflow-x-auto border-0 px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        data-indicator-ready={indicator.ready ? "true" : undefined}
        ref={stripRef}
      >
        <legend className="sr-only">{t("Design language", "设计语言")}</legend>
        {indicator.ready ? (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute start-0 top-0 z-0 rounded-full border border-foreground/75 bg-accent shadow-xs",
              indicator.animated &&
                "transition-[transform,width,height,opacity] duration-flow ease-out motion-reduce:transition-none",
            )}
            data-slot="language-strip-indicator"
            style={{
              width: `${indicator.width}px`,
              height: `${indicator.height}px`,
              transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
            }}
          />
        ) : null}
        {LANGUAGES.map((language) => {
          const selected = language.id === active;
          return (
            <button
              aria-pressed={selected}
              className={cn(
                "relative z-10 inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm transition-colors duration-micro",
                selected
                  ? "border-foreground bg-accent text-foreground group-data-[indicator-ready=true]:border-transparent group-data-[indicator-ready=true]:bg-transparent"
                  : "border-hairline text-neutral-11 hover:border-input hover:text-foreground",
              )}
              key={language.id}
              onClick={() => select(language.id)}
              type="button"
            >
              <PaletteDots id={language.id} mode={mode} />
              {language.shortName}
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
