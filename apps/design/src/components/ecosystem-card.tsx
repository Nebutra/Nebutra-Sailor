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

const ECOSYSTEM_ZH: Record<string, { name?: string; summary: string; basis: string }> = {
  ui: {
    summary: "组件库本体：基础原语、复合组件、交互模式与页面布局，全部由令牌驱动。",
    basis: "已发布至 npm；本站每个组件页面均直接从其源码构建渲染。",
  },
  studio: {
    summary: "挑选设计语言、品牌色、圆角与字体，在真实组件上预览并导出一份预设配置。",
    basis: "线上可直接访问；导出的预设可直接用于 create-sailor 与命令行工具。",
  },
  registry: {
    name: "组件注册表",
    summary: "以 shadcn 注册表格式提供全部目录示例，便于工具直接拉取代码。",
    basis: "以 JSON 接口在线提供，与 Studio 共享同一份组件目录。",
  },
  icons: {
    summary: "检索 @nebutra/icons 内的全部矢量图标，一键复制名称、导入语句或 JSX。",
    basis: "由图标包导出符号自动统计并生成。",
  },
  palette: {
    name: "色彩工作台",
    summary: "从单一品牌色推演完整色阶，并检查各色阶之间的对比度配对。",
    basis: "已在站内上线，仍在持续迭代。",
  },
  "motion-lab": {
    name: "动效实验室",
    summary: "在真实元素上运行动效令牌——时长、缓动与预设曲线，而非只看参数表格。",
    basis: "已在站内上线，仍在持续迭代。",
  },
  blocks: {
    name: "展厅与区块",
    summary: "按实际产品界面尺寸展示组件与组合区块，并按使用频率分组。",
    basis: "展厅已上线，组合区块正在逐步扩充。",
  },
  adoption: {
    name: "组件采用度",
    summary: "统计各业务产品实际引用了哪些组件，区分成熟沉淀与候选能力。",
    basis: "构建期扫描全仓源码生成。",
  },
  skill: {
    name: "Agent 技能包",
    summary: "引导编程 Agent 初始化项目并通过预设配置视觉风格。",
    basis: "已随仓库分发，安装与交互方式仍在演进。",
  },
  llms: {
    summary: "面向大模型的纯文本全站索引：涵盖组件、令牌文档、指南与机器可读入口。",
    basis: "构建时与侧边栏同源自动生成。",
  },
  mcp: {
    name: "设计系统 MCP 服务",
    summary: "支持 Agent 直接查询组件、属性与当前令牌，无需抓取网页。",
    basis: "底层协议包已就绪，面向设计系统的服务端尚未构建。",
  },
  figma: {
    name: "Figma 组件库",
    summary: "与代码保持同步的 Figma 令牌与组件资源库。",
    basis: "尚未启动。",
  },
  "code-connect": {
    summary: "在 Figma Dev Mode 中直接展示组件对应的真实导入路径与属性。",
    basis: "尚未启动，依赖 Figma 组件库先行落地。",
  },
};

/** One word, one colour: the state of a piece of the ecosystem, never decoration. */
export function StatusBadge({ status }: { status: EcosystemStatus }) {
  return (
    <Badge size="sm" variant={STATUS_VARIANT[status]}>
      <LocaleText en={STATUS_LABEL[status]} zh={STATUS_LABEL_ZH[status]} />
    </Badge>
  );
}

/**
 * A cell in the ecosystem grid. When the piece has somewhere to go, the title
 * is the link and its box stretches over the whole cell; a planned piece has no
 * link and no arrow, so nothing in it reads as a destination.
 */
export function EcosystemCard({
  item,
  showBasis = false,
}: {
  item: EcosystemItem;
  showBasis?: boolean;
}) {
  const zh = ECOSYSTEM_ZH[item.id];
  const displayName = zh?.name ? <LocaleText en={item.name} zh={zh.name} /> : item.name;
  const title = (
    <>
      {displayName}
      {item.external ? (
        <ArrowUpRight aria-hidden className="size-3.5 text-muted-foreground" />
      ) : null}
    </>
  );
  const titleClass =
    "inline-flex items-center gap-1.5 font-medium text-base text-foreground no-underline after:absolute after:inset-0";

  return (
    <div className="group relative flex flex-col gap-3 bg-background p-6 transition-colors duration-micro has-[a]:hover:bg-card">
      <div className="flex items-start justify-between gap-3">
        {item.href ? (
          item.external ? (
            <a className={titleClass} href={item.href} rel="noreferrer" target="_blank">
              {title}
            </a>
          ) : (
            <Link className={titleClass} href={item.href}>
              {title}
            </Link>
          )
        ) : (
          <p className="m-0 font-medium text-base text-foreground">{displayName}</p>
        )}
        <StatusBadge status={item.status} />
      </div>
      <p className="m-0 text-neutral-11 text-sm leading-relaxed">
        {zh ? <LocaleText en={item.summary} zh={zh.summary} /> : item.summary}
      </p>
      {showBasis ? (
        <p className="m-0 text-muted-foreground text-xs">
          {zh ? <LocaleText en={item.basis} zh={zh.basis} /> : item.basis}
        </p>
      ) : null}
    </div>
  );
}
