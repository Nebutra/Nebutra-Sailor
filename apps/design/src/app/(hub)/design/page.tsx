// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { ArrowUpRight } from "@nebutra/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { EcosystemCard } from "@/components/ecosystem-card";
import { LocaleText } from "@/components/locale-provider";
import { ecosystemItem } from "@/lib/ecosystem";
import { PATTERNS } from "@/lib/pattern-data";
import { LANDING_ORIGIN, SITE_NAME, SITE_ORIGIN } from "@/lib/site";
import { aliases, failures, scales, semanticRoles } from "@/lib/tokens";
import { PageHeader, Section } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Design",
  description: `Principles, tokens, patterns, and design tools for ${SITE_NAME} products.`,
};

const LINK_CELL =
  "group relative flex flex-col gap-1.5 bg-background p-5 transition-colors duration-micro has-[a]:hover:bg-card";
const CELL_TITLE =
  "inline-flex items-center gap-1.5 font-medium text-base text-foreground no-underline after:absolute after:inset-0";

const FOUNDATIONS = [
  {
    href: "/tokens",
    labelEn: "Overview",
    labelZh: "三层架构总览",
    bodyEn: "How primitives flow into semantic roles and live components.",
    bodyZh: "原子尺度如何映射为语义角色并驱动真实组件。",
  },
  {
    href: "/tokens/color",
    labelEn: "Color",
    labelZh: "色彩系统",
    bodyEn: "Neutral surfaces first, one intentional accent for focus and action.",
    bodyZh: "中性灰阶优先，单一强调色承载焦点与主操作。",
  },
  {
    href: "/tokens/type",
    labelEn: "Type",
    labelZh: "字体排印",
    bodyEn: "Display, UI, CJK, and monospace faces with tabular numerals.",
    bodyZh: "兼顾中英混排、光学字距与等宽数字对齐的字体栈。",
  },
  {
    href: "/tokens/shape",
    labelEn: "Shape & Space",
    labelZh: "圆角与形态",
    bodyEn: "Concentric corner radii and responsive container widths.",
    bodyZh: "同心圆角几何与统一容器宽度阶梯。",
  },
  {
    href: "/tokens/elevation",
    labelEn: "Elevation",
    labelZh: "阴影层级",
    bodyEn: "Light shadows and dark surface highlights tuned independently.",
    bodyZh: "亮暗双模式独立校准的环境光与浮层阴影。",
  },
  {
    href: "/tokens/motion",
    labelEn: "Motion",
    labelZh: "微动效令牌",
    bodyEn: "Durations, spring physics, and easing curves that explain state changes.",
    bodyZh: "清晰表达空间来源与状态过渡的时长与曲线。",
  },
] as const;

function contrastFailures(): number {
  return failures([
    ...semanticRoles("light"),
    ...scales("light").flatMap((scale) => scale.steps),
    ...aliases("light"),
  ]).length;
}

export default function DesignPage() {
  const failing = contrastFailures();

  const principles = [
    {
      titleEn: "Quiet surfaces, intentional accent",
      titleZh: "克制底色，聚焦唯一强调",
      bodyEn:
        "Working screens stay calm and grayscale so data leads. Primary accent appears only where focus or commitment is required.",
      bodyZh: "工作台界面保持克制的中性灰阶让数据成为主角；主强调色仅在焦点状态与关键操作处出现。",
      href: "/tokens/color",
      proofEn: "Color",
      proofZh: "查看色彩系统",
    },
    {
      titleEn: "Design language as a live switch",
      titleZh: "设计语言即切换，而非重写",
      bodyEn:
        "Components bind exclusively to semantic roles. Changing the active language updates palette, typography, and corner geometry together.",
      bodyZh:
        "所有组件只绑定语义角色，切换设计语言即可同步重塑色彩、字体与圆角气质，零业务代码侵入。",
      href: "/tokens",
      proofEn: "Foundations",
      proofZh: "体验三层传导",
    },
    {
      titleEn: "Contrast verified, never assumed",
      titleZh: "对比度经实测保障，而非目测",
      bodyEn:
        failing === 0
          ? "Every declared text and surface pairing clears WCAG contrast bars across both light and dark modes."
          : `${failing} declared pairings currently require attention on the accessibility report.`,
      bodyZh:
        failing === 0
          ? "每一组前景色与容器背景在亮色与暗色模式下均通过构建期 WCAG 对比度实测。"
          : `当前有 ${failing} 组配对需在无障碍页面进一步核查。`,
      href: "/accessibility",
      proofEn: "Accessibility",
      proofZh: "查看无障碍规范",
    },
    {
      titleEn: "Motion clarifies spatial continuity",
      titleZh: "微动效只为交代空间因果",
      bodyEn:
        "Transitions orient the eye to where an overlay came from or where selection moved — never decorative bounce.",
      bodyZh: "过渡动画用于交代浮层来源与选中态位移，拒绝喧宾夺主的装饰性弹跳。",
      href: "/tokens/motion",
      proofEn: "Motion",
      proofZh: "查看微动效令牌",
    },
  ] as const;

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/design" title="Design" titleZh="设计原则">
        <p>
          <LocaleText
            en="How Nebutra products look, feel, and behave — backed by live tokens, composition patterns, and interactive tools."
            zh="定义 Nebutra 产品的视觉秩序与交互手感——由实时令牌、组合模式与交互工作台共同支撑。"
          />
        </p>
      </PageHeader>

      <Section title="Principles" titleZh="核心原则">
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
          {principles.map((item) => (
            <div className={LINK_CELL} key={item.titleEn}>
              <h3 className="m-0 font-sans text-base text-foreground">
                <LocaleText en={item.titleEn} zh={item.titleZh} />
              </h3>
              <p className="m-0 text-neutral-11 text-sm leading-relaxed">
                <LocaleText en={item.bodyEn} zh={item.bodyZh} />
              </p>
              <Link className={`${CELL_TITLE} mt-2 text-muted-foreground text-xs`} href={item.href}>
                <LocaleText en={item.proofEn} zh={item.proofZh} />
              </Link>
            </div>
          ))}
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Visual tokens rendered live in light and dark modes with one-click class copying."
              zh="亮暗双模式实时渲染的视觉基础令牌，支持一键复制类名与变量。"
            />
          </p>
        }
        title="Foundations"
        titleZh="基础规范"
      >
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {FOUNDATIONS.map((item) => (
            <div className={LINK_CELL} key={item.href}>
              <Link className={CELL_TITLE} href={item.href}>
                <LocaleText en={item.labelEn} zh={item.labelZh} />
              </Link>
              <p className="m-0 text-neutral-11 text-sm leading-relaxed">
                <LocaleText en={item.bodyEn} zh={item.bodyZh} />
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Interactive composition sandboxes and clear selection rules for recurring UI decisions."
              zh="针对高频界面决策的交互沙盒与组件选型准则。"
            />
          </p>
        }
        title="Patterns"
        titleZh="设计模式"
      >
        <ul className="m-0 grid list-none gap-px overflow-hidden rounded-lg border border-border bg-border p-0 sm:grid-cols-2 lg:grid-cols-3">
          {PATTERNS.map((pattern) => (
            <li className={LINK_CELL} key={pattern.slug}>
              <Link className={CELL_TITLE} href={`/patterns/${pattern.slug}`}>
                {pattern.titleZh ? (
                  <LocaleText en={pattern.title} zh={pattern.titleZh} />
                ) : (
                  pattern.title
                )}
              </Link>
              <p className="m-0 line-clamp-2 text-neutral-11 text-sm leading-relaxed">
                {pattern.introZh ? (
                  <LocaleText en={pattern.intro} zh={pattern.introZh} />
                ) : (
                  pattern.intro.split(/(?<=\.)\s/)[0]
                )}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Interactive workbenches for exploring palettes, motion physics, and icons before writing code."
              zh="在编写代码前探索色阶配对、动效物理与矢量图标的交互工具。"
            />
          </p>
        }
        title="Tools"
        titleZh="设计工具"
      >
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {(["studio", "palette", "motion-lab", "icons", "figma", "code-connect"] as const).map(
            (id) => (
              <EcosystemCard item={ecosystemItem(id)} key={id} />
            ),
          )}
        </div>
      </Section>

      <Section title="Resources" titleZh="品牌与索引">
        <ul className="m-0 grid list-none gap-px overflow-hidden rounded-lg border border-border bg-border p-0 sm:grid-cols-3">
          <li className={LINK_CELL}>
            <Link className={CELL_TITLE} href="/brand">
              <LocaleText en="Brand identity" zh="品牌识别系统" />
            </Link>
            <p className="m-0 text-neutral-11 text-sm leading-relaxed">
              <LocaleText
                en="Marks, wordmarks, clear-space geometry, and brand palette."
                zh="品牌图形标志、标准字、安全间距几何与品牌专属色板。"
              />
            </p>
          </li>
          <li className={LINK_CELL}>
            <a className={CELL_TITLE} href={`${SITE_ORIGIN}/llms.txt`}>
              llms.txt
              <ArrowUpRight aria-hidden className="size-3.5 text-muted-foreground" />
            </a>
            <p className="m-0 text-neutral-11 text-sm leading-relaxed">
              <LocaleText
                en="Plain-text index of tokens, components, and specs for coding agents."
                zh="面向 AI 编程 Agent 的纯文本组件与令牌全站索引。"
              />
            </p>
          </li>
          <li className={LINK_CELL}>
            <a className={CELL_TITLE} href={LANDING_ORIGIN} rel="noreferrer" target="_blank">
              Nebutra
              <ArrowUpRight aria-hidden className="size-3.5 text-muted-foreground" />
            </a>
            <p className="m-0 text-neutral-11 text-sm leading-relaxed">
              <LocaleText
                en="The flagship product suite built on this system."
                zh="基于本设计系统构建的 Nebutra 产品矩阵官网。"
              />
            </p>
          </li>
        </ul>
      </Section>
    </div>
  );
}
