import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LocaleText } from "@/components/locale-provider";
import {
  aliases,
  assertStillMissing,
  elevationRamp,
  failures,
  MODES,
  REGISTERED_COUNT,
  SOURCE_FILES,
  scales,
  semanticRoles,
  tokenSet,
} from "@/lib/tokens";
import { Chip, Mono, PageHeader, Panel, Section } from "./_components/primitives";
import { CollapsibleRawDrawer, TokenLayerFlowDiagram } from "./_components/token-interactive";

export const metadata: Metadata = {
  title: "Foundations",
  description:
    "Primitives, semantic roles, and live component surfaces across nine switchable design languages.",
};

interface FoundationCard {
  href: string;
  titleEn: string;
  titleZh: string;
  bodyEn: string;
  bodyZh: string;
  preview: ReactNode;
}

export default function TokensIndexPage() {
  assertStillMissing("light");

  const lightCount = tokenSet("light").tokens.length;

  const summary = MODES.map((mode) => {
    const colours = [
      ...semanticRoles(mode),
      ...scales(mode).flatMap((scale) => scale.steps),
      ...aliases(mode),
    ];
    return {
      mode,
      total: tokenSet(mode).tokens.length,
      failingCount: failures(colours).length,
      modeSpecificShadows: elevationRamp(mode).filter((step) => step.otherMode !== null).length,
    };
  });

  const totalContrastFailures = summary.reduce((acc, item) => acc + item.failingCount, 0);

  const cards: readonly FoundationCard[] = [
    {
      href: "/tokens/color",
      titleEn: "Color",
      titleZh: "色彩系统",
      bodyEn: "Neutral surfaces, semantic roles, and 12-step functional scales in light and dark.",
      bodyZh: "亮暗独立调校的中性表面、语义角色与 12 阶功能色板。",
      preview: (
        <div className="flex items-center gap-2">
          <span className="size-6 rounded-md border border-border bg-background" />
          <span className="size-6 rounded-md border border-border bg-muted" />
          <span className="size-6 rounded-md bg-foreground" />
          <span className="size-6 rounded-md bg-primary" />
          <span className="size-6 rounded-md bg-success" />
        </div>
      ),
    },
    {
      href: "/tokens/type",
      titleEn: "Type",
      titleZh: "字体排印",
      bodyEn:
        "Display, UI, CJK, and monospace stacks paired with optical tracking and tabular figures.",
      bodyZh: "西文标题、界面正文、中文混排与等宽代码字体栈及光学字距。",
      preview: (
        <div className="flex items-baseline gap-3">
          <span className="font-heading text-2xl text-foreground tracking-display">Aa 永</span>
          <span className="font-mono text-muted-foreground text-sm tabular-nums">0123.89</span>
        </div>
      ),
    },
    {
      href: "/tokens/shape",
      titleEn: "Shape & Space",
      titleZh: "圆角与形态",
      bodyEn:
        "Concentric corner geometry, semantic radius aliases, and responsive container measures.",
      bodyZh: "内外同心圆角几何、语义圆角角色与响应式容器尺度。",
      preview: (
        <div className="inline-flex rounded-panel border border-border bg-muted/60 p-1.5">
          <div className="h-6 w-16 rounded-card border border-foreground/30 bg-card" />
        </div>
      ),
    },
    {
      href: "/tokens/elevation",
      titleEn: "Elevation",
      titleZh: "阴影层级",
      bodyEn: "Ambient, directional, and glass shadow ramps calibrated separately per mode.",
      bodyZh: "针对亮色投影与暗色微光独立校准的阴影层级。",
      preview: (
        <div className="flex items-center gap-2.5">
          <span className="h-6 w-10 rounded-md border border-border bg-card shadow-xs" />
          <span className="h-6 w-10 rounded-md border border-border bg-card shadow-ambient-md" />
        </div>
      ),
    },
    {
      href: "/tokens/motion",
      titleEn: "Motion",
      titleZh: "微动效令牌",
      bodyEn: "Intent-named durations, spring physics, and reduced-motion contracts.",
      bodyZh: "按交互意图命名的时长轨道、弹簧物理与减弱动态契约。",
      preview: (
        <svg aria-hidden="true" className="h-6 w-20 text-primary" fill="none" viewBox="0 0 80 24">
          <title>Motion easing curve</title>
          <path
            d="M4 20 C 20 20, 22 4, 76 4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <circle className="fill-primary" cx="76" cy="4" r="2.5" />
        </svg>
      ),
    },
    {
      href: "/accessibility",
      titleEn: "Accessibility",
      titleZh: "无障碍规范",
      bodyEn: "Measured WCAG contrast pairings, optical focus rings, and keyboard contracts.",
      bodyZh: "构建期实测对比度门限、双层光学焦点环与全键盘可达契约。",
      preview: (
        <div className="flex items-center gap-2">
          <Chip tone={totalContrastFailures === 0 ? "pass" : "fail"}>
            {totalContrastFailures === 0 ? "WCAG AA · PASS" : `${totalContrastFailures} FAIL`}
          </Chip>
          <span className="font-mono text-2xs text-muted-foreground tabular-nums">
            {lightCount} tokens
          </span>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader eyebrow="tokens" title="Foundations" titleZh="基础令牌">
        <p>
          <LocaleText
            en="One three-layer token architecture across nine design languages: raw scales map to semantic roles, and components consume only roles."
            zh="一套三层令牌架构驱动九种设计语言：底层色阶映射为语义角色，所有组件只消费语义角色。"
          />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="Switch any design language below to watch primitive scales rebind semantic CSS variables and reshape live components without touching component code."
              zh="点击切换任意设计语言，直观观察原子尺度如何重绑定语义变量并实时改变真实组件形态。"
            />
          </p>
        }
        title="How tokens flow"
        titleZh="三层令牌实时传导"
      >
        <TokenLayerFlowDiagram />
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Click any foundation to inspect interactive specimens and copy Tailwind utilities or CSS variables directly."
              zh="进入任意视觉维度查看交互标本，并一键复制推荐的 Tailwind 工具类或 CSS 变量。"
            />
          </p>
        }
        title="Visual dimensions"
        titleZh="六大视觉维度"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Link
              className="group flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-5 no-underline transition-[background-color,border-color,box-shadow] duration-micro ease-out hover:border-input hover:shadow-ambient-sm"
              href={card.href}
              key={card.href}
            >
              <div className="flex min-h-9 items-center">{card.preview}</div>
              <div className="flex flex-col gap-1.5">
                <h3 className="m-0 font-sans text-base text-foreground">
                  <LocaleText en={card.titleEn} zh={card.titleZh} />
                </h3>
                <p className="m-0 text-muted-foreground text-xs leading-relaxed">
                  <LocaleText en={card.bodyEn} zh={card.bodyZh} />
                </p>
              </div>
            </Link>
          ))}
        </div>

        <CollapsibleRawDrawer
          labelEn="Inspect build metrics & DTCG source files"
          labelZh="查看构建期实测指标与 DTCG 源文件"
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {summary.map((entry) => (
              <Panel key={entry.mode} tone="muted">
                <p className="m-0 mb-3 font-mono text-2xs text-muted-foreground uppercase tracking-widest">
                  {entry.mode}
                </p>
                <dl className="m-0 space-y-2 text-xs">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground">
                      <LocaleText en="Emitted tokens" zh="导出令牌总数" />
                    </dt>
                    <dd className="m-0 font-mono tabular-nums">{entry.total}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground">
                      <LocaleText en="Tailwind registered utilities" zh="Tailwind 工具类映射" />
                    </dt>
                    <dd className="m-0 font-mono tabular-nums">{REGISTERED_COUNT}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground">
                      <LocaleText en="Contrast failures" zh="对比度未达标配对" />
                    </dt>
                    <dd className="m-0">
                      <Chip tone={entry.failingCount === 0 ? "pass" : "fail"}>
                        {entry.failingCount === 0 ? "0" : entry.failingCount}
                      </Chip>
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground">
                      <LocaleText en="Mode-specific shadows" zh="模式独立阴影阶梯" />
                    </dt>
                    <dd className="m-0 font-mono tabular-nums">{entry.modeSpecificShadows}</dd>
                  </div>
                </dl>
              </Panel>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(SOURCE_FILES).map(([key, path]) => (
              <div className="rounded-md border border-border bg-background px-3 py-2.5" key={key}>
                <p className="m-0 font-mono text-2xs text-muted-foreground uppercase">{key}</p>
                <p className="m-0 mt-1 break-all">
                  <Mono>{path}</Mono>
                </p>
              </div>
            ))}
          </div>
        </CollapsibleRawDrawer>
      </Section>
    </div>
  );
}
