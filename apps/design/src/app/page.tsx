// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { Robot, Sparkles, Terminal } from "@nebutra/icons";
import { Badge, ButtonLink } from "@nebutra/ui/primitives";
import Link from "next/link";
import type * as React from "react";
import { CommandLine } from "@/components/command-line";
import { CraftInfrastructureBench } from "@/components/craft-infrastructure-bench";
import { EcosystemCard } from "@/components/ecosystem-card";
import { LanguageStrip, ProductScene } from "@/components/home-visuals";
import { LocaleText } from "@/components/locale-provider";
import { ecosystemItem } from "@/lib/ecosystem";
import { REGISTRY_URL, SITE_NAME, SITE_ORIGIN, STUDIO_URL } from "@/lib/site";
import { measure } from "@/lib/site-stats";
import { BAND } from "./(tokens)/tokens/_components/primitives";

/**
 * The flagship front door for design.nebutra.com:
 *   1. Hero + quick-copy CLI / llms.txt strip + live 6-metric build telemetry ribbon
 *   2. Live re-skinnable ProductScene across all 9 design languages
 *   3. Interactive Bottom-Up Craft Architecture (L0 → L3) Workbench
 *   4. Three entry doors (Design / Build / Agent) + Ecosystem + Build telemetry
 */

const HOME_ECOSYSTEM = ["studio", "palette", "icons", "blocks", "motion-lab", "adoption"] as const;

function Door({
  icon,
  title,
  lead,
  children,
}: {
  icon: React.ReactNode;
  title: React.ReactNode;
  lead: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 bg-background p-6 sm:p-8">
      <div className="flex items-center gap-2.5 text-foreground">
        {icon}
        <h3 className="m-0 font-sans text-base">{title}</h3>
      </div>
      <p className="m-0 text-neutral-11 text-sm leading-relaxed">{lead}</p>
      <div className="mt-auto flex flex-col gap-2 pt-2">{children}</div>
    </div>
  );
}

const TEXT_LINK =
  "inline-flex items-center gap-1 text-foreground text-sm underline decoration-hairline underline-offset-4 transition-colors duration-micro hover:decoration-foreground";

export default function HomePage() {
  const m = measure();

  const ribbonMetrics: ReadonlyArray<{ value: string; en: string; zh: string }> = [
    {
      value: `${m.covered}/${m.exports}`,
      en: "covered exports",
      zh: "已文档化导出",
    },
    {
      value: `${m.catalogStable}/${m.catalog}`,
      en: "stable catalog",
      zh: "稳定目录组件",
    },
    {
      value: `${m.tokens}`,
      en: "tokens / mode",
      zh: "每模式设计令牌",
    },
    {
      value: `${m.icons}`,
      en: "vector icons",
      zh: "@nebutra/icons 图标",
    },
    {
      value: `${m.languages}`,
      en: "design languages",
      zh: "套设计语言",
    },
    {
      value: m.contrastFailures === 0 ? "0" : `${m.contrastFailures}`,
      en: "contrast failures",
      zh: "对比度违规项",
    },
  ];

  return (
    <div className="flex flex-col">
      <header className={`${BAND} pt-10 pb-8 lg:pt-14 lg:pb-10`}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge className="gap-1.5 font-mono text-2xs" size="sm" variant="outline">
            <span aria-hidden className="size-1.5 rounded-full bg-success" />
            <LocaleText en="L0–L3 UI/UX Infrastructure" zh="L0–L3 全栈 UI/UX 基础设施" />
          </Badge>
          <span className="font-mono text-2xs text-muted-foreground tabular-nums">
            <LocaleText
              en={`${m.readers.toLocaleString()} live token consumers across apps`}
              zh={`全仓 ${m.readers.toLocaleString()} 处生产文件实时消费令牌`}
            />
          </span>
        </div>

        <h1 className="m-0 max-w-4xl text-balance text-4xl text-foreground leading-heading tracking-display sm:text-5xl">
          <LocaleText
            en={`${SITE_NAME}: optical tokens, headless primitives, and CI-governed craft for products that hold together.`}
            zh={`${SITE_NAME}：融合光学令牌、无头微动效原语与 CI 门禁治理的现代产品设计基础设施。`}
          />
        </h1>

        <p className="m-0 mt-5 max-w-2xl text-pretty text-lg text-neutral-11 leading-relaxed">
          <LocaleText
            en="Everything on this site is rendered live from the packages you install — zero static mockups. Switch design languages, themes, or English/Chinese above and every token, curve, and specimen updates in place."
            zh="本站每一处组件与工作台均由真实发布的源码包实时渲染，零静态截图。随时切换设计语言、明暗主题或中英双语，所有令牌、动效曲线与排版即刻联动。"
          />
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <ButtonLink href="/develop" size="lg">
            <LocaleText en="Get started" zh="快速开始" />
          </ButtonLink>
          <ButtonLink href="/components" size="lg" variant="outline">
            <LocaleText en="Browse components" zh="浏览组件库" />
          </ButtonLink>
          <ButtonLink href="/showcase" size="lg" variant="ghost">
            <LocaleText en="Explore showcase" zh="查看组件展厅" />
          </ButtonLink>
        </div>

        <div className="mt-6 grid max-w-3xl gap-2 sm:grid-cols-2">
          <CommandLine command="pnpm add @nebutra/ui" />
          <CommandLine command={`curl ${SITE_ORIGIN}/llms.txt`} />
        </div>

        {/* 6-metric live build telemetry ribbon inside a recessed hairline bar */}
        <dl className="m-0 mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-hairline sm:grid-cols-3 lg:grid-cols-6">
          {ribbonMetrics.map((metric) => (
            <div className="flex flex-col gap-1 bg-muted/35 px-4 py-3" key={metric.en}>
              <dt className="order-2 truncate text-muted-foreground text-xs">
                <LocaleText en={metric.en} zh={metric.zh} />
              </dt>
              <dd className="m-0 font-semibold text-foreground text-xl tabular-nums tracking-heading">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section
        aria-label="A Nebutra product in the active design language"
        className={`${BAND} flex flex-col gap-5 border-hairline border-t py-10`}
      >
        <LanguageStrip />
        <ProductScene />
      </section>

      <section
        aria-labelledby="craft-architecture-heading"
        className={`${BAND} flex flex-col gap-6 border-hairline border-t py-12`}
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2
              className="m-0 text-2xl text-foreground leading-heading tracking-heading"
              id="craft-architecture-heading"
            >
              <LocaleText
                en="Bottom-up craft architecture (L0 → L3)"
                zh="自底向上 UI/UX 工艺架构（L0 → L3）"
              />
            </h2>
            <Link className={TEXT_LINK} href="/tokens/layers">
              <LocaleText en="Inspect layer provenance" zh="查看分层溯源" />
            </Link>
          </div>
          <p className="m-0 max-w-3xl text-neutral-11 text-sm leading-relaxed">
            <LocaleText
              en="Touch each layer directly: inspect the double-layer optical focus aura, slow down sliding-pill physics to 0.25x, compare CJK/Latin optical rules, and verify build-time CI ratchets."
              zh="在下方工作台直接交互体验四层底座：检视双层柔和焦点光晕、以 0.25x 慢动作观察滑块物理轨迹、对比中西文光学排版与同心圆角，以及查看 52 项 CI 治理实测指标。"
            />
          </p>
        </div>
        <CraftInfrastructureBench stats={m} />
      </section>

      <section
        aria-labelledby="doors-heading"
        className={`${BAND} flex flex-col gap-6 border-hairline border-t py-12`}
      >
        <h2
          className="m-0 text-2xl text-foreground leading-heading tracking-heading"
          id="doors-heading"
        >
          <LocaleText en="Start from what you do" zh="按角色与工作流切入" />
        </h2>
        <div className="-mx-4 grid gap-px border-hairline border-y bg-hairline md:mx-0 md:grid-cols-3 md:rounded-[var(--radius-lg)] md:border md:overflow-hidden">
          <Door
            icon={<Sparkles aria-hidden className="size-4" />}
            lead={
              <LocaleText
                en="Choose a design language, verify OKLCH contrast and motion curves, then hand engineering a preset instead of a static redline."
                zh="切换设计语言、实测 OKLCH 对比度与动效曲线，直接向工程团队交付可执行预设而非静态标注稿。"
              />
            }
            title={<LocaleText en="I design" zh="我是设计师" />}
          >
            <a className={TEXT_LINK} href={STUDIO_URL} rel="noreferrer" target="_blank">
              <LocaleText en="Open Sailor Studio" zh="打开 Sailor Studio" />
            </a>
            <Link className={TEXT_LINK} href="/tokens">
              <LocaleText en="Read the foundations" zh="阅读设计令牌基础" />
            </Link>
            <Link className={TEXT_LINK} href="/palette">
              <LocaleText en="Try the Palette" zh="体验色彩工作台" />
            </Link>
          </Door>
          <Door
            icon={<Terminal aria-hidden className="size-4" />}
            lead={
              <LocaleText
                en="Install @nebutra/ui into an existing app, or scaffold a workspace that already wears a cohesive Brand Package."
                zh="在现有应用中接入 @nebutra/ui，或一键生成自带完整品牌包与治理门禁的新项目。"
              />
            }
            title={<LocaleText en="I build" zh="我是工程师" />}
          >
            <CommandLine command="pnpm add @nebutra/ui" />
            <CommandLine command="npx create-sailor@latest my-app --preset linear" />
            <Link className={TEXT_LINK} href="/develop">
              <LocaleText
                en="Install, import, and the three layers"
                zh="安装、按需导入与三层架构"
              />
            </Link>
          </Door>
          <Door
            icon={<Robot aria-hidden className="size-4" />}
            lead={
              <LocaleText
                en="Feed coding agents the machine-readable llms.txt index, copy per-component AI specs, or pull from the JSON registry."
                zh="向编程 Agent 提供机器可读的 llms.txt 全站索引、一键复制单组件 AI 规范或拉取 JSON 注册表。"
              />
            }
            title={<LocaleText en="I use an agent" zh="我使用 AI Agent" />}
          >
            <CommandLine command={`curl ${SITE_ORIGIN}/llms.txt`} />
            <a className={TEXT_LINK} href={REGISTRY_URL} rel="noreferrer" target="_blank">
              <LocaleText en="Component registry (JSON)" zh="组件注册表 (JSON)" />
            </a>
            <Link className={TEXT_LINK} href="/ecosystem">
              <LocaleText en="Agent tools and their status" zh="Agent 工具链与实时状态" />
            </Link>
          </Door>
        </div>
      </section>

      <section
        aria-labelledby="ecosystem-heading"
        className={`${BAND} flex flex-col gap-6 border-hairline border-t py-12`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2
            className="m-0 text-2xl text-foreground leading-heading tracking-heading"
            id="ecosystem-heading"
          >
            <LocaleText en="Around the library" zh="周边生态工具" />
          </h2>
          <Link className={TEXT_LINK} href="/ecosystem">
            <LocaleText en="Everything, with status" zh="查看完整生态与状态" />
          </Link>
        </div>
        <div className="-mx-4 grid gap-px border-hairline border-y bg-hairline sm:grid-cols-2 md:mx-0 md:rounded-[var(--radius-lg)] md:border md:overflow-hidden lg:grid-cols-3">
          {HOME_ECOSYSTEM.map((id) => (
            <EcosystemCard item={ecosystemItem(id)} key={id} />
          ))}
        </div>
      </section>

      <section
        aria-labelledby="numbers-heading"
        className={`${BAND} flex flex-col gap-4 border-hairline border-t py-12`}
      >
        <h2
          className="m-0 text-2xl text-foreground leading-heading tracking-heading"
          id="numbers-heading"
        >
          <LocaleText
            en="Measured at build time, never hand-typed"
            zh="构建期实测统计，绝无手写虚标"
          />
        </h2>
        <p className="m-0 max-w-2xl text-muted-foreground text-sm leading-relaxed">
          <LocaleText
            en={`Counted when the site is built from the DTCG token source, the component barrels, and the showcase catalog. ${m.readers.toLocaleString()} files across the monorepo read the dimensions a design-language switch moves.`}
            zh={`所有指标均在站点构建时直接扫描 DTCG 令牌源、组件导出桶文件与展厅目录得出。全仓共有 ${m.readers.toLocaleString()} 个生产文件接入设计语言维度切换。`}
          />
        </p>
      </section>
    </div>
  );
}
