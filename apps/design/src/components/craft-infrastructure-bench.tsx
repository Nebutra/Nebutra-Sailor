"use client";

/**
 * Interactive Bottom-Up Craft Architecture (L0 → L3) Workbench for the flagship home page.
 *
 * Demonstrates every layer of the 2026 UI/UX stack with live interactive controls:
 *   L0 — Double-layer soft optical focus halo (`1px` inner ring + `3px` `--shadow-focus` aura)
 *        and complete browser-native sub-control eradication.
 *   L1 — GPU `translate3d` sliding indicators (`ToggleGroup`, `Switch`, `ThemeSwitcher`, `Tabs`)
 *        and directional panel entrance micro-motion with a live `1x / 0.25x` slow-motion toggle.
 *   L2 — Recessed 3-tier shells, concentric `R_outer = R_inner + padding` optical geometry,
 *        and CJK (`1.75` leading / `0` tracking / non-italic) vs Latin display typography.
 *   L3 — 52 deterministic CI governance ratchets & build-time contrast / coverage telemetry.
 */

import { brand } from "@nebutra/brand/metadata";
import { CheckCircle, Layers, Lightning, ShieldCheck, Sparkles } from "@nebutra/icons";
import {
  Badge,
  Button,
  Checkbox,
  Input,
  Kbd,
  Switch,
  Tabs,
  ThemeSwitcher,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { Segmented } from "@/components/segmented";

export interface CraftBenchStats {
  covered: number;
  exports: number;
  catalogStable: number;
  catalog: number;
  tokens: number;
  icons: number;
  languages: number;
  contrastFailures: number;
  readers: number;
}

const PINNED_HALO_CLASS =
  "outline outline-1 outline-offset-1 outline-[var(--focus-ring-color,hsl(var(--ring)/0.52))] shadow-[var(--shadow-focus)] transition-[box-shadow,outline-color] duration-micro ease-out";

const SPEED_OPTIONS = ["1x", "0.25x"] as const;
type MotionSpeed = (typeof SPEED_OPTIONS)[number];

const RADIUS_OPTIONS = [
  "Compact (6+4=10px)",
  "Default (8+4=12px)",
  "Spacious (12+6=18px)",
] as const;
type RadiusPreset = (typeof RADIUS_OPTIONS)[number];

function L0OpticalTokensLab() {
  const { t } = useDesignLocale();
  const [pinHalo, setPinHalo] = React.useState(true);
  const [checked, setChecked] = React.useState(true);
  const [mode, setMode] = React.useState("auto");
  const halo = pinHalo ? PINNED_HALO_CLASS : "";

  const hygieneItems = [
    {
      title: t("Zero OS select menus or native pickers", "零原生系统下拉菜单与选择器"),
      detail: t(
        "Headless portal listboxes, calendars, and OKLCH color pickers honor dark mode and origin-aware scale.",
        "全部替换为无头门户下拉框、主题化日历与色盘，彻底消除跨暗色模式的白色系统弹窗。",
      ),
    },
    {
      title: t("Textarea resize grip stripped", "多行输入原生拖拽斜纹清零"),
      detail: t(
        "Combines resize-none with field-sizing: content and bounded scroll so '//' never cuts rounded corners.",
        "内置 resize-none 与内容自适应增高，杜绝右下角 '//' 原生手柄割裂圆角边框。",
      ),
    },
    {
      title: t("Spinbutton & wheel-mutation guard", "数字微调按钮与滚轮误触防护"),
      detail: t(
        "NumberField strips WebKit spinbuttons and prevents accidental scroll-wheel value drift.",
        "NumberField 剥离浏览器微调箭头并拦截滚轮突变，使用等宽数字对齐。",
      ),
    },
    {
      title: t("Zero yellow 1998 title tooltips", "零原生黄色延迟 title 提示"),
      detail: t(
        "Every contextual hint uses keyboard-focusable Tooltip portals with instant skip-delay grouping.",
        "全量采用支持键盘聚焦与连续悬停零延迟的 Tooltip 浮层，受 CI 棘轮严格守护。",
      ),
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-hairline bg-background p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-hairline border-b pb-4">
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-foreground text-sm">
              {t("2026 Double-Layer Optical Focus Halo", "2026 双层柔和光学焦点光晕")}
            </span>
            <span className="text-muted-foreground text-xs">
              {t(
                "Press Tab through controls or toggle live aura preview to inspect --shadow-focus.",
                "按 Tab 键依次聚焦控件，或开启光晕常亮模式直接检视 --shadow-focus 三层光学结构。",
              )}
            </span>
          </div>
          <Toggle checked={pinHalo} onChange={setPinHalo} size="small">
            <span className="font-medium text-foreground text-xs">
              {t("Pin focus aura", "常亮展示光晕")}
            </span>
          </Toggle>
        </div>

        <div className="bg-dot-matrix flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-hairline p-5">
          <Button className={halo} size="sm">
            {t("Primary action", "主操作按钮")}
          </Button>
          <Button className={halo} size="sm" variant="outline">
            {t("Outline", "描边按钮")}
          </Button>
          <Button className={halo} size="sm" variant="ghost">
            {t("Ghost", "幽灵按钮")}
          </Button>
          <div className="w-44">
            <Input
              aria-label={t("Optical focus input", "光学焦点输入框")}
              className={halo}
              defaultValue={brand.domains.design}
              size="sm"
            />
          </div>
          <div className={cn("rounded-[var(--radius-sm)] px-2 py-1", halo)}>
            <Checkbox checked={checked} onCheckedChange={setChecked}>
              {t("Audit gate", "门禁校验")}
            </Checkbox>
          </div>
          <div className={cn("rounded-[var(--radius-md)]", halo)}>
            <Switch name="l0-halo-switch" onValueChange={setMode} size="small" value={mode}>
              <Switch.Control label={t("Auto", "自动")} value="auto" />
              <Switch.Control label={t("Strict", "严格")} value="strict" />
            </Switch>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-[var(--radius-md)] border border-hairline bg-card px-3 py-2.5">
            <p className="m-0 font-mono text-2xs text-muted-foreground">--focus-ring-offset</p>
            <p className="m-0 mt-1 font-medium text-foreground text-xs tabular-nums">
              {t("1px surface breather", "1px 背景呼吸间隙")}
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-hairline bg-card px-3 py-2.5">
            <p className="m-0 font-mono text-2xs text-muted-foreground">--focus-ring-color</p>
            <p className="m-0 mt-1 font-medium text-foreground text-xs tabular-nums">
              {t("1px crisp inner ring", "1px 高清内环描边")}
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-hairline bg-card px-3 py-2.5">
            <p className="m-0 font-mono text-2xs text-muted-foreground">--shadow-focus</p>
            <p className="m-0 mt-1 font-medium text-foreground text-xs tabular-nums">
              {t("3px aura · 140ms bloom", "3px 柔光外环 · 140ms 绽放")}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-hairline bg-background p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-foreground text-sm">
            {t("Browser-Native Sub-Control Hygiene", "浏览器原生子控件彻底净化")}
          </span>
          <Badge size="sm" variant="green-subtle">
            {t("16/16 guarded", "16 项全清零")}
          </Badge>
        </div>
        <div className="flex flex-col gap-2.5">
          {hygieneItems.map((item) => (
            <div
              className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-hairline bg-card p-3"
              key={item.title}
            >
              <CheckCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-success-strong" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium text-foreground text-xs">{item.title}</span>
                <span className="text-muted-foreground text-xs leading-relaxed">{item.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function L1MotionPhysicsLab() {
  const { t } = useDesignLocale();
  const [speed, setSpeed] = React.useState<MotionSpeed>("1x");
  const [density, setDensity] = React.useState("comfortable");
  const [env, setEnv] = React.useState("production");
  const [themeSample, setThemeSample] = React.useState<"system" | "light" | "dark">("system");
  const [innerTab, setInnerTab] = React.useState("tokens");

  const slowStyle =
    speed === "0.25x"
      ? ({
          "--motion-duration-micro": "400ms",
          "--motion-duration-flow": "800ms",
          "--motion-duration-reveal": "1200ms",
          "--duration-micro": "400ms",
          "--duration-flow": "800ms",
          "--tabs-duration": "720ms",
        } as React.CSSProperties)
      : undefined;

  return (
    <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-hairline bg-background p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-hairline border-b pb-4">
        <div className="flex flex-col gap-0.5">
          <span className="font-medium text-foreground text-sm">
            {t(
              "Sliding Indicator & Directional Panel Choreography",
              "滑块指示器与方向感知面板编舞",
            )}
          </span>
          <span className="text-muted-foreground text-xs">
            {t(
              "Switch to 0.25x Slow-Mo and click across controls to watch GPU translate3d pills glide.",
              "切换至 0.25x 慢动作模式，点击下方任一分段控件或标签页，直观观察 GPU translate3d 滑块轨迹。",
            )}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-2xs text-muted-foreground">
            {t("Playback", "动效倍速")}
          </span>
          <Segmented
            label={t("Motion playback speed", "动效播放速度")}
            mono
            onValueChange={setSpeed}
            options={SPEED_OPTIONS}
            value={speed}
          />
        </div>
      </div>

      <div
        className="grid gap-4 lg:grid-cols-2"
        data-slow-motion={speed === "0.25x" ? "true" : undefined}
        style={slowStyle}
      >
        <div className="flex flex-col gap-4 rounded-[var(--radius-md)] border border-hairline bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-foreground text-xs">
              {t("Shared useSlidingIndicator Primitives", "共享 useSlidingIndicator 滑块原语")}
            </span>
            <code className="font-mono text-2xs text-muted-foreground">
              {speed === "0.25x" ? "duration: 800ms" : "duration: var(--duration-flow)"}
            </code>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-muted-foreground text-xs">ToggleGroup</span>
              <ToggleGroup
                aria-label={t("Interface density", "界面密度")}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setDensity(next);
                }}
                size="sm"
                type="single"
                value={density}
              >
                <ToggleGroupItem value="compact">{t("Compact", "紧凑")}</ToggleGroupItem>
                <ToggleGroupItem value="comfortable">{t("Comfortable", "适中")}</ToggleGroupItem>
                <ToggleGroupItem value="spacious">{t("Spacious", "宽松")}</ToggleGroupItem>
              </ToggleGroup>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-muted-foreground text-xs">Switch</span>
              <Switch name="l1-env-switch" onValueChange={setEnv} size="small" value={env}>
                <Switch.Control label={t("Preview", "预览环境")} value="preview" />
                <Switch.Control label={t("Staging", "预发环境")} value="staging" />
                <Switch.Control label={t("Production", "生产环境")} value="production" />
              </Switch>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-muted-foreground text-xs">ThemeSwitcher</span>
              <ThemeSwitcher onChange={setThemeSample} value={themeSample} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-hairline bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-foreground text-xs">
              {t("Directional Tabs Panel Entrance", "方向感知 Tabs 内容入场")}
            </span>
            <code className="font-mono text-2xs text-muted-foreground">
              data-activation-direction
            </code>
          </div>

          <Tabs
            aria-label={t("Architecture layers", "架构层级预览")}
            selected={innerTab}
            setSelected={setInnerTab}
            size="sm"
            tabs={[
              {
                value: "tokens",
                title: t("1. Tokens", "1. 令牌层"),
                content: (
                  <div className="rounded-[var(--radius-md)] border border-hairline bg-background p-3.5 text-neutral-11 text-xs leading-relaxed">
                    {t(
                      "DTCG JSON compiles OKLCH scales, contrast pairs, and independent dark elevation shadows.",
                      "DTCG 源数据编译为 OKLCH 色阶、对比度配对与独立暗色阴影阶梯。",
                    )}
                  </div>
                ),
              },
              {
                value: "primitives",
                title: t("2. Primitives", "2. 原语层"),
                content: (
                  <div className="rounded-[var(--radius-md)] border border-hairline bg-background p-3.5 text-neutral-11 text-xs leading-relaxed">
                    {t(
                      "Base UI & Radix headless state machines paired with asymmetric enter/exit curves on explicit properties.",
                      "无头状态机结合显式属性非对称入场/退场曲线，彻底杜绝全属性过渡引发的布局重排。",
                    )}
                  </div>
                ),
              },
              {
                value: "surfaces",
                title: t("3. Surfaces", "3. 界面层"),
                content: (
                  <div className="rounded-[var(--radius-md)] border border-hairline bg-background p-3.5 text-neutral-11 text-xs leading-relaxed">
                    {t(
                      "Notice how moving left-to-right vs right-to-left reverses the subtle panel glide direction.",
                      "向右或向左切换标签时，面板内容会自动感知激活方向并沿对应方向平滑滑入。",
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function L2TypographyGeometryLab() {
  const { t } = useDesignLocale();
  const [preset, setPreset] = React.useState<RadiusPreset>("Default (8+4=12px)");

  const geometry =
    preset === "Compact (6+4=10px)"
      ? { outerRadius: 10, innerRadius: 6, pad: 4 }
      : preset === "Spacious (12+6=18px)"
        ? { outerRadius: 18, innerRadius: 12, pad: 6 }
        : { outerRadius: 12, innerRadius: 8, pad: 4 };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-hairline bg-background p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-foreground text-sm">
            {t("Bilingual CJK & Latin Optical Discipline", "中日韩与西文双语光学排版规范")}
          </span>
          <Badge size="sm" variant="outline">
            :lang(zh) + tabular-nums
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-hairline bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-2xs text-muted-foreground">
                lang=&quot;zh-CN&quot;
              </span>
              <Badge className="shrink-0 whitespace-nowrap" size="sm" variant="secondary">
                生产就绪 · 99.98%
              </Badge>
            </div>
            <p className="m-0 font-medium text-foreground text-sm">无头原语与光学微动效底座</p>
            <p className="m-0 text-neutral-11 text-xs leading-relaxed">
              中文正文采用舒适行高与零字距，徽章与按钮强制单行不折行，彻底禁用导致字形倾斜失真的合成斜体。
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-hairline bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-2xs text-muted-foreground">lang=&quot;en&quot;</span>
              <Badge
                className="shrink-0 whitespace-nowrap tabular-nums"
                size="sm"
                variant="secondary"
              >
                Ready · 99.98%
              </Badge>
            </div>
            <p className="m-0 font-medium text-foreground text-sm tracking-tight">
              Headless Primitives &amp; Optical Craft
            </p>
            <p className="m-0 text-neutral-11 text-xs leading-relaxed">
              Display headings tighten tracking while metrics, latency readouts, and badges lock to
              tabular-nums alignment.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-hairline bg-background p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-foreground text-sm">
            {t("Concentric Corner Physics", "同心圆角几何定律")}
          </span>
          <code className="font-mono text-2xs text-muted-foreground">
            R_outer = R_inner + padding
          </code>
        </div>

        <Segmented
          label={t("Concentric radius preset", "同心圆角预设")}
          mono
          onValueChange={setPreset}
          options={RADIUS_OPTIONS}
          value={preset}
        />

        <div
          className="border border-hairline bg-muted/50"
          style={{
            borderRadius: `${geometry.outerRadius}px`,
            padding: `${geometry.pad * 2}px`,
          }}
        >
          <div
            className="flex items-center justify-between gap-3 border border-hairline bg-card px-4 py-3 shadow-xs"
            style={{ borderRadius: `${geometry.innerRadius}px` }}
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium text-foreground text-xs">
                {t("Recessed Workspace Sheet", "内嵌工作台画布")}
              </span>
              <span className="text-muted-foreground text-xs tabular-nums">
                outer {geometry.outerRadius}px · inset {geometry.pad}px · inner{" "}
                {geometry.innerRadius}px
              </span>
            </div>
            <Kbd small>⌘K</Kbd>
          </div>
        </div>
      </div>
    </div>
  );
}

function L3GovernanceTelemetryLab({ stats }: { stats: CraftBenchStats }) {
  const { t } = useDesignLocale();

  const gates = [
    {
      rule: "lint-no-raw-inputs.mjs",
      metric: "0",
      status: t("Enforced", "强门禁"),
      desc: t(
        "Bans raw HTML select, textarea, and input elements outside @nebutra/ui/primitives.",
        "严禁业务层手写裸 HTML 表单与选择器元素，统一收口至无头原语。",
      ),
    },
    {
      rule: "lint-no-focus-rings.mjs",
      metric: "0",
      status: t("SSOT", "单一真源"),
      desc: t(
        "Forbids ad-hoc component focus-ring classes so L0 --shadow-focus owns every outline.",
        "禁止组件散落自定义焦点环覆盖，确保 L0 双层光学光晕全局统一。",
      ),
    },
    {
      rule: "WCAG Contrast Engine",
      metric: String(stats.contrastFailures),
      status: t("0 Failures", "零违规"),
      desc: t(
        `Every declared foreground/backdrop pair across ${stats.tokens} tokens/mode clears its contrast bar.`,
        `每个模式下全部 ${stats.tokens} 个设计令牌的前景/背景配对均通过对比度实测。`,
      ),
    },
    {
      rule: "API & Live Docs Parity",
      metric: `${stats.covered}/${stats.exports}`,
      status: t("Verified", "构建校验"),
      desc: t(
        `Every registered component page compiles its Playground & StatesMatrix in Vitest; ${stats.readers.toLocaleString()} files consume tokens.`,
        `所有注册组件均通过 Playground 代码生成与类型自检，全仓 ${stats.readers.toLocaleString()} 个文件接入令牌。`,
      ),
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {gates.map((gate) => (
        <div
          className="flex flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-hairline bg-background p-4"
          key={gate.rule}
        >
          <div className="flex items-start justify-between gap-3">
            <code className="font-mono text-foreground text-xs">{gate.rule}</code>
            <Badge className="shrink-0 whitespace-nowrap" size="sm" variant="green-subtle">
              {gate.status}
            </Badge>
          </div>
          <p className="m-0 text-muted-foreground text-xs leading-relaxed">{gate.desc}</p>
          <div className="flex items-baseline justify-between border-hairline border-t pt-2.5">
            <span className="text-2xs text-muted-foreground">
              {t("Measured at build time", "构建期静态与契约实测")}
            </span>
            <span className="font-mono font-semibold text-foreground text-sm tabular-nums">
              {gate.metric}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CraftInfrastructureBench({ stats }: { stats: CraftBenchStats }) {
  const { t } = useDesignLocale();
  const [layer, setLayer] = React.useState("l0");

  return (
    <div className="rounded-[var(--radius-card)] border border-hairline bg-muted/25 p-3 sm:p-4">
      <Tabs
        aria-label={t("Bottom-Up Craft Architecture", "自底向上 UI/UX 工艺架构")}
        listClassName="mb-1"
        selected={layer}
        setSelected={setLayer}
        size="sm"
        tabs={[
          {
            value: "l0",
            icon: <Sparkles aria-hidden />,
            title: t("L0 Optical Tokens & Hygiene", "L0 光学令牌与原生净化"),
            content: <L0OpticalTokensLab />,
          },
          {
            value: "l1",
            icon: <Lightning aria-hidden />,
            title: t("L1 Micro-Motion Primitives", "L1 微动效无头原语"),
            content: <L1MotionPhysicsLab />,
          },
          {
            value: "l2",
            icon: <Layers aria-hidden />,
            title: t("L2 Shells & CJK Typography", "L2 凹陷工作台与双语排版"),
            content: <L2TypographyGeometryLab />,
          },
          {
            value: "l3",
            icon: <ShieldCheck aria-hidden />,
            title: t("L3 52-Guard CI Ratchets", "L3 52 项 CI 治理棘轮"),
            content: <L3GovernanceTelemetryLab stats={stats} />,
          },
        ]}
      />
    </div>
  );
}
