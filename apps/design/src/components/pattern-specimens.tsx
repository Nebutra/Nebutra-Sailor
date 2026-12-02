"use client";

import { brand } from "@nebutra/brand/metadata";
import { GitBranch, Inbox, MagnifyingGlass, Sparkles } from "@nebutra/icons";
import { EmptyState, ErrorState, LoadingState } from "@nebutra/ui/layout";
import {
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Checkbox,
  CheckboxGroup,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Field,
  Input,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  Select,
  Separator,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  StatusDot,
  Table,
  Tabs,
  Textarea,
  Toggle,
} from "@nebutra/ui/primitives";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";

/* ── 1. Modality: spatial wireframes + rich interactive overlays ─────────── */

function SpatialDiagram({ kind }: { kind: "dialog" | "sheet" | "drawer" | "popover" }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-20 w-full overflow-hidden rounded-md border border-border/70 bg-muted/45 p-2"
    >
      {/* Subtle canvas lines */}
      <div className="flex flex-col gap-1.5 opacity-45">
        <span className="h-1.5 w-14 rounded-full bg-foreground/20" />
        <span className="h-1.5 w-24 rounded-full bg-foreground/12" />
      </div>

      {kind === "dialog" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-foreground/[0.04]">
          <div className="flex h-11 w-20 flex-col justify-between rounded-sm border border-foreground/25 bg-card p-1.5 shadow-xs">
            <span className="h-1.5 w-10 rounded-full bg-foreground/40" />
            <div className="flex justify-end gap-1">
              <span className="h-2 w-4 rounded-2xs bg-muted" />
              <span className="h-2 w-5 rounded-2xs bg-destructive/80" />
            </div>
          </div>
        </div>
      ) : null}

      {kind === "sheet" ? (
        <div className="absolute inset-y-1 end-1 flex w-14 flex-col justify-between rounded-sm border border-foreground/25 bg-card p-1.5 shadow-xs">
          <div className="space-y-1">
            <span className="block h-1.5 w-8 rounded-full bg-foreground/40" />
            <span className="block h-2 w-full rounded-2xs bg-muted" />
            <span className="block h-2 w-full rounded-2xs bg-muted" />
          </div>
          <span className="h-2 w-6 self-end rounded-2xs bg-primary" />
        </div>
      ) : null}

      {kind === "drawer" ? (
        <div className="absolute inset-x-2 bottom-0 flex h-11 flex-col items-center gap-1.5 rounded-t-md border-foreground/25 border-x border-t bg-card p-1.5 shadow-xs">
          <span className="h-1 w-6 rounded-full bg-foreground/25" />
          <span className="h-1.5 w-16 rounded-full bg-foreground/20" />
        </div>
      ) : null}

      {kind === "popover" ? (
        <div className="absolute start-3 top-6 flex flex-col items-start gap-1">
          <span className="h-2.5 w-8 rounded-2xs border border-border bg-background" />
          <div className="flex h-9 w-20 flex-col justify-center gap-1 rounded-sm border border-foreground/25 bg-card px-1.5 shadow-xs">
            <span className="h-1.5 w-12 rounded-full bg-primary/60" />
            <span className="h-1.5 w-9 rounded-full bg-foreground/20" />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ModalitySpecimens() {
  const { t } = useDesignLocale();
  const [confirmation, setConfirmation] = React.useState("");
  const [sheetRegion, setSheetRegion] = React.useState("iad1");
  const [protectBranch, setProtectBranch] = React.useState(true);
  const required = "sailor-web";

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {/* Dialog */}
      <div className="flex flex-col justify-between gap-3.5 rounded-lg border border-hairline bg-card p-4 shadow-2xs">
        <div className="space-y-2.5">
          <SpatialDiagram kind="dialog" />
          <div>
            <div className="flex items-center justify-between gap-2">
              <code className="font-medium font-mono text-foreground text-xs">Dialog</code>
              <span className="text-2xs text-muted-foreground">{t("Blocking", "模态阻断")}</span>
            </div>
            <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
              {t("Centered high-stakes confirmation.", "居中高优确认，要求显式输入解锁。")}
            </p>
          </div>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button className="w-full" size="sm" variant="outline">
              {t("Delete workspace…", "删除工作区…")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>{t(`Delete ${required}`, `确认删除 ${required}`)}</DialogTitle>
            <DialogDescription>
              {t(
                `This permanently removes all deployments and edge routes. Type "${required}" to unlock deletion.`,
                `此操作将永久移除全部部署与边缘路由且不可恢复。请输入 "${required}" 解锁确认按钮。`,
              )}
            </DialogDescription>
            <Input
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder={required}
              value={confirmation}
            />
            <DialogFooter>
              <Button disabled={confirmation !== required} size="sm" variant="destructive">
                {t("Delete permanently", "永久删除")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Sheet */}
      <div className="flex flex-col justify-between gap-3.5 rounded-lg border border-hairline bg-card p-4 shadow-2xs">
        <div className="space-y-2.5">
          <SpatialDiagram kind="sheet" />
          <div>
            <div className="flex items-center justify-between gap-2">
              <code className="font-medium font-mono text-foreground text-xs">Sheet</code>
              <span className="text-2xs text-muted-foreground">{t("Edge panel", "侧边面板")}</span>
            </div>
            <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
              {t("Scrollable side inspector or form.", "保留主视图上下文的侧滑详情与长表单。")}
            </p>
          </div>
        </div>

        <Sheet>
          <SheetTrigger asChild>
            <Button className="w-full" size="sm" variant="outline">
              {t("Inspect settings", "编辑服务配置")}
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{t("Edge runtime settings", "边缘运行时设置")}</SheetTitle>
              <SheetDescription>
                {t(
                  "Configure compute placement and branch protection without leaving the table.",
                  "在不离开主列表的前提下配置计算节点与分支保护策略。",
                )}
              </SheetDescription>
            </SheetHeader>
            <SheetBody className="flex flex-col gap-4">
              <Field htmlFor="sheet-domain" label={t("Production domain", "生产域名")}>
                <Input defaultValue={brand.domains.api} id="sheet-domain" />
              </Field>
              <Field htmlFor="sheet-region" label={t("Primary region", "主计算区域")}>
                <Select
                  id="sheet-region"
                  onValueChange={(val) => setSheetRegion(val ?? "iad1")}
                  options={[
                    { value: "iad1", label: "Washington, D.C. (iad1)" },
                    { value: "fra1", label: "Frankfurt (fra1)" },
                    { value: "hkg1", label: "Hong Kong (hkg1)" },
                  ]}
                  value={sheetRegion}
                />
              </Field>
              <Toggle
                checked={protectBranch}
                className="w-full justify-between"
                onChange={setProtectBranch}
                size="small"
              >
                <span className="text-foreground text-xs">
                  {t("Require signed commits", "强制要求签名提交")}
                </span>
              </Toggle>
            </SheetBody>
            <SheetFooter>
              <Button size="sm">{t("Save changes", "保存配置")}</Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      {/* Drawer */}
      <div className="flex flex-col justify-between gap-3.5 rounded-lg border border-hairline bg-card p-4 shadow-2xs">
        <div className="space-y-2.5">
          <SpatialDiagram kind="drawer" />
          <div>
            <div className="flex items-center justify-between gap-2">
              <code className="font-medium font-mono text-foreground text-xs">Drawer</code>
              <span className="text-2xs text-muted-foreground">
                {t("Gesture sheet", "触控抽屉")}
              </span>
            </div>
            <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
              {t("Touch-friendly draggable tray.", "支持下滑手势收起的移动端优先抽屉。")}
            </p>
          </div>
        </div>

        <Drawer>
          <DrawerTrigger asChild>
            <Button className="w-full" size="sm" variant="outline">
              {t("Open build tray", "打开构建摘要")}
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{t("Build #842 summary", "构建 #842 摘要")}</DrawerTitle>
              <DrawerDescription>
                {t(
                  "Drag downward or press Escape to dismiss.",
                  "向下拖拽手柄或按 Escape 键即可收起。",
                )}
              </DrawerDescription>
            </DrawerHeader>
            <DrawerBody>
              <div className="flex w-full items-center justify-between rounded-md border border-hairline bg-muted/30 px-4 py-3">
                <StatusDot label state="READY" />
                <span className="font-mono text-muted-foreground text-xs tabular-nums">
                  206 static routes · 14.2s
                </span>
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </div>

      {/* Popover */}
      <div className="flex flex-col justify-between gap-3.5 rounded-lg border border-hairline bg-card p-4 shadow-2xs">
        <div className="space-y-2.5">
          <SpatialDiagram kind="popover" />
          <div>
            <div className="flex items-center justify-between gap-2">
              <code className="font-medium font-mono text-foreground text-xs">Popover</code>
              <span className="text-2xs text-muted-foreground">{t("Anchored", "触发器锚定")}</span>
            </div>
            <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
              {t("Non-blocking contextual readout.", "紧贴触发器的非阻断轻量详情浮层。")}
            </p>
          </div>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button className="w-full" size="sm" variant="outline">
              {t("Inspect edge health", "查看节点健康度")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground text-xs">iad1 · Washington, D.C.</span>
              <StatusDot label state="READY" />
            </div>
            <dl className="m-0 mt-3 space-y-1.5 border-border border-t pt-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("Median RTT", "中位握手延迟")}</dt>
                <dd className="m-0 font-mono text-foreground tabular-nums">18 ms</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("Cache hit ratio", "边缘缓存命中")}</dt>
                <dd className="m-0 font-mono text-foreground tabular-nums">98.4%</dd>
              </div>
            </dl>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

/* ── 2. Empty, Loading, Failed: Cohesive 5-State Data Workbench ─────────── */

type DataPanelState = "empty" | "skeleton" | "loading" | "error" | "populated";

const DEPLOYMENT_ROWS = [
  {
    id: "dpl_9xK2mP",
    service: "sailor-web",
    branch: "main",
    commit: "8dbd7d4 · widen semantic swatch grid",
    state: "READY" as const,
    duration: "18s",
    age: "2m ago",
  },
  {
    id: "dpl_8vL4nQ",
    service: "gateway-edge",
    branch: "main",
    commit: "36d9ea3 · optical focus halo & micro-motion",
    state: "READY" as const,
    duration: "24s",
    age: "14m ago",
  },
  {
    id: "dpl_7cR1wT",
    service: "sailor-docs",
    branch: "feat/llms-index",
    commit: "9ea779f · machine-readable component index",
    state: "BUILDING" as const,
    duration: "11s",
    age: "Just now",
  },
  {
    id: "dpl_5mP9zB",
    service: "billing-worker",
    branch: "main",
    commit: "80f58a5 · stripe webhook idempotency",
    state: "READY" as const,
    duration: "15s",
    age: "1h ago",
  },
];

export function EmptyStateSpecimens() {
  const { t } = useDesignLocale();
  const [panelState, setPanelState] = React.useState<DataPanelState>("empty");
  const [filterQuery, setFilterQuery] = React.useState("");
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const triggerSimulatedLoad = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPanelState("skeleton");
    timerRef.current = setTimeout(() => {
      setPanelState("populated");
    }, 650);
  }, []);

  const filteredRows = DEPLOYMENT_ROWS.filter((row) =>
    `${row.service} ${row.branch} ${row.commit}`
      .toLowerCase()
      .includes(filterQuery.trim().toLowerCase()),
  );

  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-card shadow-2xs">
      {/* Unified Single-Row Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-hairline border-b bg-muted/20 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="font-medium text-foreground text-sm tracking-heading">
            {t("Production deployments", "生产环境部署流水线")}
          </span>
          {panelState === "populated" ? (
            <Badge className="tabular-nums" size="sm" variant="secondary">
              {t(`${filteredRows.length} active`, `${filteredRows.length} 个活跃`)}
            </Badge>
          ) : null}
        </div>

        <Tabs
          aria-label={t("Data surface state", "数据面板状态切换")}
          selected={panelState}
          setSelected={(value) => setPanelState(value as DataPanelState)}
          size="sm"
          tabs={[
            { title: t("Empty", "初始空态"), value: "empty" },
            { title: t("Skeleton", "骨架占位"), value: "skeleton" },
            { title: t("Loading", "异步加载"), value: "loading" },
            { title: t("Failed", "请求异常"), value: "error" },
            { title: t("Populated", "就绪数据"), value: "populated" },
          ]}
        />
      </div>

      {/* Cohesive Single-Surface Panel Body */}
      {panelState === "empty" ? (
        <div className="py-2">
          <EmptyState
            action={
              <Button onClick={triggerSimulatedLoad} prefix={<Sparkles />} size="sm">
                {t("Deploy starter template", "一键部署示例模板")}
              </Button>
            }
            description={t(
              "Connect a Git repository or deploy a starter template — every push automatically builds an isolated edge preview.",
              "关联 Git 仓库或直接部署模板——每次代码推送都会自动构建隔离的边缘预览环境。",
            )}
            icon={<Inbox />}
            secondaryAction={
              <Button onClick={triggerSimulatedLoad} size="sm" variant="outline">
                {t("Connect Git repository", "连接 Git 仓库")}
              </Button>
            }
            title={t("No deployments yet", "暂无部署记录")}
            tone="subtle"
          />
        </div>
      ) : null}

      {panelState === "skeleton" ? (
        <div
          aria-busy="true"
          aria-label={t("Loading deployment rows", "正在加载部署列表")}
          role="status"
        >
          <div className="flex items-center justify-between gap-3 border-hairline border-b px-4 py-3">
            <Skeleton className="h-8 w-56 rounded-md" />
            <Skeleton className="h-5 w-20 rounded-sm" />
          </div>
          <div className="divide-y divide-hairline">
            {[0, 1, 2, 3].map((row) => (
              <div
                className="grid grid-cols-[1.2fr_1.8fr_auto] items-center gap-4 px-4 py-3.5"
                key={row}
              >
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-2.5 rounded-full" />
                  <Skeleton className="h-3.5 w-24 rounded-sm" />
                </div>
                <Skeleton className="h-3.5 w-48 max-w-full rounded-sm" />
                <Skeleton className="h-3.5 w-14 rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {panelState === "loading" ? (
        <div className="bg-muted/15 p-5">
          <LoadingState
            message={t(
              "Establishing secure session with edge control plane…",
              "正在与边缘控制平面建立安全连接…",
            )}
          />
        </div>
      ) : null}

      {panelState === "error" ? (
        <div className="bg-muted/15 p-5">
          <ErrorState
            errorId="dpl_7Hq2xR"
            message={t(
              "The control-plane gateway timed out after 10s while reading deployment history. Running workloads are unaffected.",
              "控制平面网关在读取部署历史时响应超时（10s），线上运行中的边缘实例不受影响。",
            )}
            onRetry={triggerSimulatedLoad}
            title={t("Couldn’t load deployments", "无法加载部署记录")}
          />
        </div>
      ) : null}

      {panelState === "populated" ? (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-hairline border-b px-4 py-2.5">
            <div className="w-full max-w-xs">
              <Input
                aria-label={t("Filter deployments", "筛选部署记录")}
                clearable
                onClear={() => setFilterQuery("")}
                onValueChange={setFilterQuery}
                placeholder={t("Filter by service or commit…", "按服务名或提交说明筛选…")}
                prefix={<MagnifyingGlass />}
                size="sm"
                value={filterQuery}
              />
            </div>
            <span className="font-mono text-2xs text-muted-foreground tabular-nums">
              iad1 · fra1 · hkg1
            </span>
          </div>

          {filteredRows.length === 0 ? (
            <EmptyState
              action={
                <Button onClick={() => setFilterQuery("")} size="sm" variant="outline">
                  {t("Clear filter", "清空筛选条件")}
                </Button>
              }
              description={t(
                `No deployment matched "${filterQuery}".`,
                `未找到与 "${filterQuery}" 匹配的部署记录。`,
              )}
              icon={<Inbox />}
              size="sm"
              title={t("No matching deployments", "无匹配筛选结果")}
              tone="subtle"
            />
          ) : (
            <div className="divide-y divide-hairline">
              {filteredRows.map((row) => (
                <div
                  className="grid grid-cols-1 items-center gap-2 px-4 py-3 transition-colors duration-micro hover:bg-muted/35 sm:grid-cols-[1.1fr_1.8fr_auto]"
                  key={row.id}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <StatusDot state={row.state} />
                    <span className="truncate font-medium text-foreground text-xs">
                      {row.service}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 font-mono text-2xs text-muted-foreground">
                      <GitBranch aria-hidden className="size-2.5" />
                      {row.branch}
                    </span>
                  </div>
                  <span className="truncate font-mono text-muted-foreground text-xs">
                    {row.commit}
                  </span>
                  <div className="flex items-center justify-end gap-3 font-mono text-muted-foreground text-xs tabular-nums">
                    <span>{row.duration}</span>
                    <span>{row.age}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

/* ── 3. Forms: Cohesive Service Configuration Card ─────────────────────── */

export function FormSpecimens() {
  const { t } = useDesignLocale();
  const [choice, setChoice] = React.useState("iad1");
  const [autoRollback, setAutoRollback] = React.useState(true);
  const [saved, setSaved] = React.useState(false);

  return (
    <form
      className="max-w-3xl overflow-hidden rounded-xl border border-hairline bg-card shadow-2xs"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(true);
      }}
    >
      <div className="flex items-center justify-between gap-3 border-hairline border-b px-6 py-4">
        <div>
          <h3 className="m-0 font-sans text-foreground text-sm tracking-heading">
            {t("Service deployment policy", "服务发布策略配置")}
          </h3>
          <p className="m-0 mt-0.5 text-muted-foreground text-xs">
            {t(
              "Each control matches the cardinality and timing of its setting.",
              "每个字段按选项数量与生效时机匹配最恰当的输入原语。",
            )}
          </p>
        </div>
        {saved ? (
          <Badge size="sm" variant="green-subtle">
            {t("Saved", "已保存")}
          </Badge>
        ) : null}
      </div>

      <div className="grid gap-5 p-6 sm:grid-cols-2">
        <Field htmlFor="pattern-name" label={t("Service slug", "服务标识")}>
          <Input
            defaultValue="sailor-web"
            id="pattern-name"
            onChange={() => setSaved(false)}
            placeholder="sailor-web"
          />
        </Field>
        <Field htmlFor="pattern-region" label={t("Primary compute region", "主计算区域")}>
          <Select
            id="pattern-region"
            onValueChange={(value) => {
              setChoice(value ?? "iad1");
              setSaved(false);
            }}
            options={[
              { value: "iad1", label: "Washington, D.C. (iad1)" },
              { value: "sfo1", label: "San Francisco (sfo1)" },
              { value: "fra1", label: "Frankfurt (fra1)" },
              { value: "hkg1", label: "Hong Kong (hkg1)" },
            ]}
            value={choice}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field htmlFor="pattern-notes" label={t("Release summary", "变更说明")}>
            <Textarea
              className="resize-none"
              id="pattern-notes"
              onChange={() => setSaved(false)}
              placeholder={t(
                "Describe breaking schema or routing changes…",
                "简述本次发布的路由或数据结构变更…",
              )}
              rows={2}
            />
          </Field>
        </div>
        <CheckboxGroup label={t("Webhook notifications", "事件通知订阅")}>
          <Checkbox defaultChecked>{t("Deployment failed", "构建或健康检查失败")}</Checkbox>
          <Checkbox>{t("Certificate renewed", "TLS 证书自动续期")}</Checkbox>
        </CheckboxGroup>
        <RadioGroup
          defaultValue="canary"
          label={t("Rollout strategy", "灰度放量模式")}
          onChange={() => setSaved(false)}
        >
          <RadioGroup.Item value="canary">
            {t("10% canary → 100%", "10% 金丝雀验证后全量")}
          </RadioGroup.Item>
          <RadioGroup.Item value="instant">{t("Instant cutover", "全量原子切换")}</RadioGroup.Item>
        </RadioGroup>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-hairline border-t bg-muted/25 px-6 py-3.5">
        <Toggle checked={autoRollback} onChange={setAutoRollback} size="small">
          <span className="text-muted-foreground text-xs">
            {t("Immediate: auto-rollback on 5xx spike", "即时生效：5xx 激增时自动回滚")}
          </span>
        </Toggle>
        <Button size="sm" type="submit">
          {t("Save policy", "保存策略")}
        </Button>
      </div>
    </form>
  );
}

/* ── 4. Tables: Operational Edge Telemetry Table ────────────────────────── */

export function TableSpecimens() {
  const { t } = useDesignLocale();
  return (
    <div className="max-w-3xl overflow-hidden rounded-xl border border-hairline bg-card shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-hairline border-b px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground text-sm tracking-heading">
            {t("Edge PoP telemetry", "全球边缘节点遥测")}
          </span>
          <Badge className="tabular-nums" size="sm" variant="green-subtle">
            99.99% SLA
          </Badge>
        </div>
        <span className="font-mono text-2xs text-muted-foreground tabular-nums">
          {t("Tabular numerals right-aligned", "数值列右对齐 · tabular-nums")}
        </span>
      </div>
      <div className="p-2 sm:p-4">
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.Head>{t("Region", "边缘区域")}</Table.Head>
              <Table.Head>{t("Status", "状态")}</Table.Head>
              <Table.Head numeric>{t("Requests (24h)", "24h 请求量")}</Table.Head>
              <Table.Head numeric>p95 RTT</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body interactive>
            {[
              {
                region: "Washington, D.C. (iad1)",
                state: "READY" as const,
                requests: "1,284,902",
                p95: "18 ms",
              },
              {
                region: "Frankfurt (fra1)",
                state: "READY" as const,
                requests: "842,118",
                p95: "24 ms",
              },
              {
                region: "Hong Kong (hkg1)",
                state: "READY" as const,
                requests: "619,405",
                p95: "31 ms",
              },
              {
                region: "Tokyo (nrt1)",
                state: "BUILDING" as const,
                requests: "402,771",
                p95: "39 ms",
              },
            ].map((row) => (
              <Table.Row key={row.region}>
                <Table.Cell className="font-medium text-foreground">{row.region}</Table.Cell>
                <Table.Cell>
                  <StatusDot label state={row.state} />
                </Table.Cell>
                <Table.Cell numeric>{row.requests}</Table.Cell>
                <Table.Cell numeric>{row.p95}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </div>
    </div>
  );
}

/* ── 5. Navigation: Hierarchy + Peer Tabs + Sequence ───────────────────── */

export function NavigationSpecimens() {
  const { t } = useDesignLocale();
  const [view, setView] = React.useState("overview");

  const viewBody: Record<string, { metric: string; note: string }> = {
    overview: {
      metric: "4.82M req/day · 0 errors",
      note: t(
        "Peer tab 1: resource summary without changing hierarchy location.",
        "同级视图 1：在不改变面包屑层级的前提下查看当前服务总览。",
      ),
    },
    activity: {
      metric: "14 deployments this week",
      note: t(
        "Peer tab 2: chronological audit feed for the same sailor-edge service.",
        "同级视图 2：同一 sailor-edge 服务下的变更审计时间线。",
      ),
    },
    settings: {
      metric: "TLS 1.3 · Strict HSTS",
      note: t(
        "Peer tab 3: configuration scoped to this resource.",
        "同级视图 3：当前资源专属的环境变量与安全策略。",
      ),
    },
  };

  const activeContent = viewBody[view] ?? viewBody.overview;

  return (
    <div className="flex max-w-3xl flex-col gap-5 rounded-xl border border-hairline bg-card p-5 shadow-2xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#interactive-sandbox">{brand.name}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#interactive-sandbox">Workspaces</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>sailor-edge</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <span className="font-mono text-2xs text-muted-foreground">
          {t("Breadcrumbs · Hierarchy", "面包屑 · 层级定位")}
        </span>
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs
            aria-label={t("Resource views", "同级资源视图")}
            selected={view}
            setSelected={setView}
            size="sm"
            tabs={[
              { title: t("Overview", "运行概览"), value: "overview" },
              { title: t("Activity", "构建动态"), value: "activity" },
              { title: t("Settings", "服务设置"), value: "settings" },
            ]}
          />
          <span className="font-mono text-2xs text-muted-foreground">
            {t("Tabs · Peer views", "标签页 · 同级切换")}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/35 px-4 py-3">
          <span className="text-neutral-11 text-xs">{activeContent?.note}</span>
          <span className="font-mono font-medium text-foreground text-xs tabular-nums">
            {activeContent?.metric}
          </span>
        </div>
      </div>

      <Separator />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pagination />
        <span className="font-mono text-2xs text-muted-foreground">
          {t("Pagination · Ordered pages", "分页器 · 序列翻页")}
        </span>
      </div>
    </div>
  );
}

/* ── 6. Layout: Proportional Semantic Container Blueprint ──────────────── */

const CONTAINER_ROWS = [
  {
    token: "--container-text",
    css: "var(--container-text)",
    px: "680px",
    roleEn: "Long-form prose, changelogs, single-column settings",
    roleZh: "长文文档、更新日志、专注型单列设置",
  },
  {
    token: "--container-content",
    css: "var(--container-content)",
    px: "1080px",
    roleEn: "Standard product views, pricing matrices, two-column pages",
    roleZh: "标准业务详情页、价格矩阵、双栏概览",
  },
  {
    token: "--container-wide",
    css: "var(--container-wide)",
    px: "1400px",
    roleEn: "Workspace shells, multi-column analytics, bento grids",
    roleZh: "全局工作台框架、多列监控大盘、特性网格",
  },
] as const;

export function LayoutSpecimens() {
  const { t } = useDesignLocale();
  const track = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState<number | null>(null);

  React.useEffect(() => {
    const node = track.current;
    if (!node) return;
    const measure = () => {
      const available = node.clientWidth;
      const widest = Number.parseFloat(getComputedStyle(node).getPropertyValue("--container-wide"));
      if (!available || !widest) return;
      setScale(Math.min(1, available / widest));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col gap-4 overflow-hidden" ref={track}>
        {CONTAINER_ROWS.map((row) => (
          <div className="flex flex-col gap-1.5" key={row.token}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <code className="font-medium font-mono text-foreground text-xs">{row.token}</code>
                <span className="text-muted-foreground text-xs">{t(row.roleEn, row.roleZh)}</span>
              </div>
              <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                {row.px}
              </span>
            </div>
            <div className="rounded-md bg-muted/45 p-1">
              <div
                className={`h-6 rounded-sm border border-primary/30 bg-primary/12 transition-[width,opacity] duration-flow ease-out motion-reduce:transition-none ${
                  scale === null ? "opacity-0" : "opacity-100"
                }`}
                style={{ width: scale === null ? 0 : `calc(${row.css} * ${scale})` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="m-0 mt-4 text-muted-foreground text-xs">
        {scale !== null && scale < 1
          ? t(
              `Scaled proportionally to ${Math.round(scale * 100)}% of viewport width — exact aspect ratios preserved.`,
              `按当前列宽等比缩放至 ${Math.round(scale * 100)}% 展示——三档容器真实比例严格一致。`,
            )
          : t("Rendered at 1:1 pixel scale.", "按 1:1 真实像素宽度绘制。")}
      </p>
    </div>
  );
}
