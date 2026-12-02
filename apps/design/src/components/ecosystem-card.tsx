import { ArrowUpRight } from "@nebutra/icons";
import { Badge } from "@nebutra/ui/primitives";
import Link from "next/link";
import { LocaleText } from "@/components/locale-provider";
import { type EcosystemItem, type EcosystemStatus, STATUS_LABEL } from "@/lib/ecosystem";

const STATUS_VARIANT = {
  live: "green-subtle",
  beta: "beta",
  planned: "coming-soon",
} as const satisfies Record<EcosystemStatus, string>;

const STATUS_LABEL_ZH: Record<EcosystemStatus, string> = {
  live: "已上线",
  beta: "测试版",
  planned: "规划中",
};

const ECOSYSTEM_ZH: Record<string, { name?: string; summary: string }> = {
  ui: {
    summary: "核心组件库：无头可访问原语、复合组件、交互模式与页面布局，全链路令牌驱动。",
  },
  studio: {
    summary: "实时挑选设计语言、品牌色、圆角与字体，在真实组件上预览并导出一份完整预设。",
  },
  registry: {
    name: "组件注册表",
    summary: "以 shadcn 标准注册表格式提供全部组件示例，便于脚手架与工具链按需拉取代码。",
  },
  icons: {
    name: "IconBox 图标库",
    summary: "检索 @nebutra/icons 内的全部矢量图标，一键复制符号名称、导入语句或 JSX。",
  },
  palette: {
    name: "色彩工作台",
    summary: "从单一品牌色推演 12 级色阶，并实时校验各层级前景色与背景对比度。",
  },
  "motion-lab": {
    name: "动效实验室",
    summary: "在真实交互元素上试跑时长、缓动曲线与弹簧预设，直观校准物理手感。",
  },
  blocks: {
    name: "展厅与业务区块",
    summary: "按 1:1 真实产品尺寸展示核心原语、复合模式与可直接复制源码的生产区块。",
  },
  skill: {
    name: "Agent 技能包",
    summary: "指导编程 Agent 自动初始化 Sailor 工程并通过预设精确对齐视觉语言。",
  },
  llms: {
    summary: "面向大语言模型的纯文本全站索引，涵盖组件规格、令牌文档与机器可读接口。",
  },
  mcp: {
    name: "设计系统 MCP 服务",
    summary: "支持编程 Agent 直接查询组件契约、属性类型与当前令牌，无需抓取网页。",
  },
  figma: {
    name: "Figma 组件库",
    summary: "与前端源码令牌严格同步的官方 Figma 变量与组件资源库。",
  },
  "code-connect": {
    name: "Figma Code Connect",
    summary: "在 Figma Dev Mode 检视面板旁直接映射真实源码导入路径与组件属性。",
  },
};

/** One word, one colour: the state of a piece of the ecosystem, never decoration. */
export function StatusBadge({ status }: { status: EcosystemStatus }) {
  return (
    <Badge className="shrink-0 whitespace-nowrap" size="sm" variant={STATUS_VARIANT[status]}>
      <LocaleText en={STATUS_LABEL[status]} zh={STATUS_LABEL_ZH[status]} />
    </Badge>
  );
}

/**
 * A cell in the ecosystem grid. When the piece has somewhere to go, the title
 * is the link and its box stretches over the whole cell; a planned piece has no
 * link and no arrow, so nothing in it reads as a destination.
 */
export function EcosystemCard({ item }: { item: EcosystemItem; showBasis?: boolean }) {
  const zh = ECOSYSTEM_ZH[item.id];
  const displayName = zh?.name ? <LocaleText en={item.name} zh={zh.name} /> : item.name;
  const href = item.href === "/adoption" ? "/components" : item.href;
  const title = (
    <>
      {displayName}
      {item.external ? (
        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      ) : null}
    </>
  );
  const titleClass =
    "inline-flex min-w-0 items-center gap-1.5 font-medium text-base text-foreground no-underline after:absolute after:inset-0";

  return (
    <div className="group relative flex min-w-0 flex-col justify-between gap-2.5 bg-background p-6 transition-colors duration-micro has-[a]:hover:bg-card">
      <div className="flex items-start justify-between gap-3">
        {href ? (
          item.external ? (
            <a className={titleClass} href={href} rel="noreferrer" target="_blank">
              {title}
            </a>
          ) : (
            <Link className={titleClass} href={href}>
              {title}
            </Link>
          )
        ) : (
          <p className="m-0 min-w-0 font-medium text-base text-foreground">{displayName}</p>
        )}
        <StatusBadge status={item.status} />
      </div>
      <p className="m-0 text-neutral-11 text-sm leading-relaxed">
        {zh ? <LocaleText en={item.summary} zh={zh.summary} /> : item.summary}
      </p>
    </div>
  );
}
