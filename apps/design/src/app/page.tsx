// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { Robot, Sparkles, Terminal } from "@nebutra/icons";
import { ButtonLink } from "@nebutra/ui/primitives";
import Link from "next/link";
import type * as React from "react";
import { CommandLine } from "@/components/command-line";
import { EcosystemCard } from "@/components/ecosystem-card";
import { LanguageStrip, ProductScene } from "@/components/home-visuals";
import { LocaleText } from "@/components/locale-provider";
import { ecosystemItem } from "@/lib/ecosystem";
import { REGISTRY_URL, SITE_NAME, SITE_ORIGIN, STUDIO_URL } from "@/lib/site";
import { measure } from "@/lib/site-stats";
import { BAND } from "./(tokens)/tokens/_components/primitives";

/**
 * The front door, in the order a visitor decides things: what is this (a real
 * product, built from the library, that you can re-skin), which of these are
 * you (three doors), what else is there (the ecosystem, with its state), and
 * how much is behind it (counted at build time, never typed).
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

  const stats: ReadonlyArray<{ value: string; en: string; zh: string }> = [
    {
      value: `${m.covered}`,
      en: `of ${m.exports} exports documented`,
      zh: `/ ${m.exports} 个导出符号已文档化`,
    },
    {
      value: `${m.catalogStable}`,
      en: `stable of ${m.catalog} catalog components`,
      zh: `/ ${m.catalog} 个目录组件已稳定`,
    },
    {
      value: `${m.tokens}`,
      en: "design tokens per mode",
      zh: "每模式设计令牌",
    },
    {
      value: `${m.icons}`,
      en: "icons in @nebutra/icons",
      zh: "@nebutra/icons 矢量图标",
    },
    {
      value: `${m.languages}`,
      en: "design languages",
      zh: "套可切换设计语言",
    },
    {
      value: m.contrastFailures === 0 ? "0" : `${m.contrastFailures}`,
      en: "colour pairings below contrast bar",
      zh: "对比度未达标配对",
    },
  ];

  return (
    <div className="flex flex-col">
      <header className={`${BAND} pt-12 pb-10 lg:pt-16`}>
        <h1 className="m-0 max-w-3xl text-balance text-4xl text-foreground leading-heading tracking-display sm:text-5xl">
          <LocaleText
            en={`${SITE_NAME}: tokens, components and design languages for building products that hold together.`}
            zh={`${SITE_NAME}：面向现代产品的令牌、无头组件与多设计语言体系。`}
          />
        </h1>

        <p className="m-0 mt-5 max-w-2xl text-pretty text-lg text-neutral-11 leading-relaxed">
          <LocaleText
            en="Everything on this site is rendered live from the packages you install. Pick a design language below and the whole page — product included — changes with it."
            zh="本站每一处界面均由你实际安装的源码包实时渲染。在下方切换任意设计语言，整页排版、色彩与真实产品工作台都会同步重绘。"
          />
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <ButtonLink href="/develop" size="lg">
            <LocaleText en="Get started" zh="快速开始" />
          </ButtonLink>
          <ButtonLink href="/components" size="lg" variant="outline">
            <LocaleText en="Browse components" zh="浏览组件库" />
          </ButtonLink>
        </div>
      </header>

      <section
        aria-label="A Nebutra product in the active design language"
        className={`${BAND} flex flex-col gap-5 border-hairline border-t py-10`}
      >
        <LanguageStrip />
        <ProductScene />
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
        <div className="-mx-4 grid gap-px border-hairline border-y bg-hairline md:mx-0 md:grid-cols-3 md:overflow-hidden md:rounded-[var(--radius-lg)] md:border">
          <Door
            icon={<Sparkles aria-hidden className="size-4" />}
            lead={
              <LocaleText
                en="Choose a look, check colour and motion, then hand developers a preset instead of a static redline."
                zh="挑选视觉语言、校验色彩对比度与动效曲线，向工程团队交付可执行预设而非静态标注稿。"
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
                en="Add the library to an existing app, or scaffold a new workspace that already wears a design language."
                zh="在现有应用中接入组件库，或一键初始化自带完整设计语言的新工程。"
              />
            }
            title={<LocaleText en="I build" zh="我是工程师" />}
          >
            <CommandLine command="pnpm add @nebutra/ui" />
            <CommandLine command="npx create-sailor@latest my-app --preset linear" />
            <Link className={TEXT_LINK} href="/develop">
              <LocaleText
                en="Install, import, and the three layers"
                zh="安装、按需导入与三层结构"
              />
            </Link>
          </Door>
          <Door
            icon={<Robot aria-hidden className="size-4" />}
            lead={
              <LocaleText
                en="Point coding agents at the llms.txt index, copy structured specs on any component page, or read the JSON registry."
                zh="让编程 Agent 直接读取 llms.txt 索引、在组件页一键复制结构化规范，或拉取 JSON 注册表。"
              />
            }
            title={<LocaleText en="I use an agent" zh="我使用 AI Agent" />}
          >
            <CommandLine command={`curl ${SITE_ORIGIN}/llms.txt`} />
            <a className={TEXT_LINK} href={REGISTRY_URL} rel="noreferrer" target="_blank">
              <LocaleText en="Component registry (JSON)" zh="组件注册表 (JSON)" />
            </a>
            <Link className={TEXT_LINK} href="/ecosystem">
              <LocaleText en="Agent tools and their status" zh="Agent 工具链与状态" />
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
        <div className="-mx-4 grid gap-px border-hairline border-y bg-hairline sm:grid-cols-2 md:mx-0 md:overflow-hidden md:rounded-[var(--radius-lg)] md:border lg:grid-cols-3">
          {HOME_ECOSYSTEM.map((id) => (
            <EcosystemCard item={ecosystemItem(id)} key={id} />
          ))}
        </div>
      </section>

      <section
        aria-labelledby="numbers-heading"
        className={`${BAND} flex flex-col gap-6 border-hairline border-t py-12`}
      >
        <h2
          className="m-0 text-2xl text-foreground leading-heading tracking-heading"
          id="numbers-heading"
        >
          <LocaleText en="What is behind it" zh="背后的真实规模" />
        </h2>
        <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-6">
          {stats.map((stat) => (
            <div className="flex flex-col gap-1.5 border-hairline border-t pt-4" key={stat.en}>
              <dt className="order-2 text-muted-foreground text-xs">
                <LocaleText en={stat.en} zh={stat.zh} />
              </dt>
              <dd className="m-0 text-3xl text-foreground tabular-nums tracking-heading">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="m-0 max-w-2xl text-muted-foreground text-sm leading-relaxed">
          <LocaleText
            en={`Counted when the site is built from the token source, the component barrels, and the catalog. ${m.readers.toLocaleString()} files across the products read the dimensions a language switch moves.`}
            zh={`构建时直接扫描令牌源、组件桶文件与展厅目录自动统计。全栈共有 ${m.readers.toLocaleString()} 个生产文件接入设计语言切换维度。`}
          />
        </p>
      </section>
    </div>
  );
}
