// @brand-exempt: design-system documentation copy; product name flows through SITE_NAME.
import { CATALOG, CATALOG_CATEGORIES, type CatalogCategory } from "@nebutra/ui/catalog";
import { Badge, Button } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CodeSample } from "@/components/code-sample";
import { CommandLine } from "@/components/command-line";
import { LocaleText } from "@/components/locale-provider";
import { COMPONENTS } from "@/lib/components/registry";
import { SITE_NAME, STUDIO_URL } from "@/lib/site";
import { workspacePackage } from "@/lib/site-stats";
import { BAND, PageHeader } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Develop",
  description: `Install ${SITE_NAME}, import primitives, and build with Core, Patterns, and Expressive layers.`,
};

const CATEGORY_TITLE_ZH: Record<CatalogCategory, string> = {
  actions: "操作控件",
  forms: "表单输入",
  overlays: "浮层与弹窗",
  navigation: "导航引导",
  "data-display": "数据展示",
  feedback: "状态反馈",
  layout: "页面布局",
  charts: "图表与地图",
  ai: "AI 交互",
  marketing: "营销组件",
  media: "媒体展示",
  effects: "背景与视觉特效",
  "text-motion": "文字与微动效",
};

const LAYERS: ReadonlyArray<{
  name: string;
  nameZh: string;
  categories: readonly CatalogCategory[];
  useEn: string;
  useZh: string;
  avoidEn: string;
  avoidZh: string;
}> = [
  {
    name: "Core",
    nameZh: "核心原语层 (Core)",
    categories: [
      "actions",
      "forms",
      "overlays",
      "navigation",
      "data-display",
      "feedback",
      "layout",
    ],
    useEn: "Every product workspace: settings, forms, tables, dialogs. Start here first.",
    useZh: "所有日常业务界面：表单、数据表、设置页与弹窗，默认首选。",
    avoidEn: "Never — reach for Core before anything higher.",
    avoidZh: "无限制——任何界面需求优先从 Core 查找。",
  },
  {
    name: "Patterns",
    nameZh: "领域组合层 (Patterns)",
    categories: ["charts", "ai"],
    useEn: "Rich domain surfaces: data visualization, streaming chat, and agent workflows.",
    useZh: "高复杂度领域界面：数据图表、流式对话与 Agent 协作视图。",
    avoidEn: "When a Core primitive with a prop already solves the task.",
    avoidZh: "基础组件通过简单属性即可满足时。",
  },
  {
    name: "Expressive",
    nameZh: "表现力层 (Expressive)",
    categories: ["marketing", "media", "effects", "text-motion"],
    useEn: "Marketing heroes and a single focal moment of emphasis.",
    useZh: "品牌着陆页首屏或单一高光时刻的视觉强调。",
    avoidEn: "Dense operational chrome where motion competes with user data.",
    avoidZh: "高密度工作台框架（避免视觉特效干扰业务数据）。",
  },
];

function layerRows() {
  return LAYERS.map((layer) => {
    const entries = CATALOG.filter((entry) => layer.categories.includes(entry.category));
    const matchedCategories = CATALOG_CATEGORIES.filter((category) =>
      layer.categories.includes(category.id),
    );
    return {
      ...layer,
      count: entries.length,
      stable: entries.filter((entry) => entry.status === "stable").length,
      imports: [...new Set(entries.map((entry) => entry.import))],
      titlesEn: matchedCategories.map((category) => category.title),
      titlesZh: matchedCategories.map((category) => CATEGORY_TITLE_ZH[category.id]),
    };
  });
}

const PACKAGES = [
  {
    dir: "packages/design/ui",
    roleEn: "Headless-backed primitives, layouts, patterns, and hooks.",
    roleZh: "无头可访问原语、复合组件、页面布局与交互 Hooks。",
  },
  {
    dir: "packages/design/tokens",
    roleEn: "Runtime CSS variables, theme provider, and font stacks.",
    roleZh: "运行时 CSS 变量、亮暗主题提供器与字体管线。",
  },
  {
    dir: "packages/design/icons",
    roleEn: "Tree-shakable vector icon library.",
    roleZh: "支持按需 Tree-shaking 的矢量图标集。",
  },
  {
    dir: "packages/design/theme",
    roleEn: "Switchable design languages and preset runtime.",
    roleZh: "多套可切换设计语言预设与切换控件。",
  },
  {
    dir: "packages/design/brand",
    roleEn: "Brand marks, wordmarks, and domain metadata.",
    roleZh: "官方品牌标志、标准字与站点元数据。",
  },
  {
    dir: "packages/ops/create-sailor",
    roleEn: "CLI project scaffolder with preset support.",
    roleZh: "一键初始化自带设计语言预设的前端脚手架。",
  },
] as const;

const USAGE = `import { Badge, Button } from "@nebutra/ui/primitives";

export function Release() {
  return (
    <div className="flex items-center gap-2">
      <Button>Deploy</Button>
      <Badge variant="secondary">Ready</Badge>
    </div>
  );
}`;

function HubSection({
  id,
  title,
  titleZh,
  note,
  children,
}: {
  id: string;
  title: string;
  titleZh: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${BAND} scroll-mt-20 border-hairline border-t py-11`} id={id}>
      <h2
        className="m-0 text-2xl text-foreground leading-heading tracking-heading"
        id={`${id}-heading`}
      >
        <LocaleText en={title} zh={titleZh} />
      </h2>
      {note ? (
        <div className="mt-2.5 mb-7 max-w-2xl space-y-2 text-neutral-11 text-sm leading-relaxed sm:text-base [&_p]:m-0">
          {note}
        </div>
      ) : (
        <div className="mb-7" />
      )}
      {children}
    </section>
  );
}

function HairlineTable({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table className="w-full min-w-[38rem] border-collapse text-start text-ui">{children}</table>
    </div>
  );
}

function HairlineTh({ children }: { children: ReactNode }) {
  return (
    <th
      className="border-hairline border-b py-2.5 ps-3 font-medium text-muted-foreground text-xs first:ps-0"
      scope="col"
    >
      {children}
    </th>
  );
}

function HairlineTd({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`py-3 ps-3 align-middle first:ps-0 ${className}`}>{children}</td>;
}

export default function DevelopPage() {
  const layers = layerRows();
  const packages = PACKAGES.map((entry) => ({ ...entry, ...workspacePackage(entry.dir) }));

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/develop" title="Getting started" titleZh="快速开始">
        <p>
          <LocaleText
            en="Install one package, import the Tailwind v4 stylesheet, and build with tree-shakable entrypoints."
            zh="安装单一组件包、引入 Tailwind v4 样式表，即可通过按需分包入口构建完整产品界面。"
          />
        </p>
      </PageHeader>

      <HubSection
        id="install"
        note={
          <p>
            <LocaleText
              en={
                <>
                  Import one stylesheet in Tailwind v4 apps, or{" "}
                  <code className="font-mono text-ui">@nebutra/tokens/styles.css</code> if using CSS
                  variables standalone.
                </>
              }
              zh={
                <>
                  Tailwind v4 项目只需引入下方样式入口；若仅使用纯 CSS 变量，可单独引入{" "}
                  <code className="font-mono text-ui">@nebutra/tokens/styles.css</code>。
                </>
              }
            />
          </p>
        }
        title="Install"
        titleZh="安装与样式引入"
      >
        <div className="flex max-w-2xl flex-col gap-4">
          <CommandLine command="pnpm add @nebutra/ui" />
          <CodeSample caption="app/globals.css" code={'@import "@nebutra/ui/styles.css";'} />
        </div>
      </HubSection>

      <HubSection
        id="use-a-component"
        note={
          <p>
            <LocaleText
              en={
                <>
                  Import daily controls from <code className="font-mono text-ui">/primitives</code>.
                  Every documented component ({COMPONENTS.length}) includes live interactive states
                  and copyable specs.
                </>
              }
              zh={
                <>
                  日常基础控件统一从 <code className="font-mono text-ui">/primitives</code>{" "}
                  导入。全站 {COMPONENTS.length} 个已归档组件均提供实时状态矩阵与可复制代码。
                </>
              }
            />
          </p>
        }
        title="Use a component"
        titleZh="调用组件"
      >
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <CodeSample caption="release.tsx" code={USAGE} />
          <div className="bg-dot-matrix flex min-h-32 flex-col items-start justify-center gap-3 rounded-lg border border-hairline bg-card p-6">
            <p className="m-0 text-muted-foreground text-xs">
              <LocaleText en="Live preview" zh="实时渲染结果" />
            </p>
            <div className="flex items-center gap-2">
              <Button>
                <LocaleText en="Deploy" zh="发布部署" />
              </Button>
              <Badge variant="secondary">
                <LocaleText en="Ready" zh="就绪" />
              </Badge>
            </div>
          </div>
        </div>
      </HubSection>

      <HubSection
        id="scaffold"
        note={
          <p>
            <LocaleText
              en={
                <>
                  Scaffold a fresh workspace pre-configured with any design language or a custom
                  preset exported from{" "}
                  <a
                    className="text-foreground underline decoration-hairline underline-offset-4 hover:decoration-foreground"
                    href={STUDIO_URL}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Sailor Studio
                  </a>
                  .
                </>
              }
              zh={
                <>
                  使用脚手架直接初始化内置指定设计语言的新工程，或传入从{" "}
                  <a
                    className="text-foreground underline decoration-hairline underline-offset-4 hover:decoration-foreground"
                    href={STUDIO_URL}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Sailor Studio
                  </a>{" "}
                  导出的专属预设代码。
                </>
              }
            />
          </p>
        }
        title="Scaffold with a preset"
        titleZh="一键带预设初始化"
      >
        <div className="max-w-2xl">
          <CommandLine command="npx create-sailor@latest my-app --preset linear" />
        </div>
      </HubSection>

      <HubSection
        id="architecture-tiers"
        note={
          <p>
            <LocaleText
              en="Components are organized into three tiers so operational screens stay fast and calm."
              zh="组件按职责划分为三个层级，确保业务工作台兼顾克制秩序与加载性能。"
            />
          </p>
        }
        title="Architecture tiers"
        titleZh="三层组件分工"
      >
        <HairlineTable>
          <thead>
            <tr>
              <HairlineTh>
                <LocaleText en="Tier" zh="层级" />
              </HairlineTh>
              <HairlineTh>
                <LocaleText en="Entrypoint" zh="导入入口" />
              </HairlineTh>
              <HairlineTh>
                <LocaleText en="Count" zh="数量" />
              </HairlineTh>
              <HairlineTh>
                <LocaleText en="Use when" zh="适用场景" />
              </HairlineTh>
              <HairlineTh>
                <LocaleText en="Avoid when" zh="规避场景" />
              </HairlineTh>
            </tr>
          </thead>
          <tbody>
            {layers.map((layer) => (
              <tr className="border-hairline border-b last:border-b-0" key={layer.name}>
                <HairlineTd className="align-top">
                  <span className="font-medium text-foreground">
                    <LocaleText en={layer.name} zh={layer.nameZh} />
                  </span>
                  <span className="mt-1 block text-muted-foreground text-xs">
                    <LocaleText en={layer.titlesEn.join(", ")} zh={layer.titlesZh.join("、")} />
                  </span>
                </HairlineTd>
                <HairlineTd className="align-top">
                  {layer.imports.map((path) => (
                    <code className="block font-mono text-ui" key={path}>
                      {path}
                    </code>
                  ))}
                </HairlineTd>
                <HairlineTd className="align-top tabular-nums">
                  {layer.count}
                  <span className="block text-muted-foreground text-xs">
                    {layer.stable} <LocaleText en="stable" zh="稳定" />
                  </span>
                </HairlineTd>
                <HairlineTd className="align-top text-neutral-11">
                  <LocaleText en={layer.useEn} zh={layer.useZh} />
                </HairlineTd>
                <HairlineTd className="align-top text-neutral-11">
                  <LocaleText en={layer.avoidEn} zh={layer.avoidZh} />
                </HairlineTd>
              </tr>
            ))}
          </tbody>
        </HairlineTable>
      </HubSection>

      <HubSection id="packages" title="Packages" titleZh="核心源码包">
        <HairlineTable>
          <thead>
            <tr>
              <HairlineTh>
                <LocaleText en="Package" zh="包名" />
              </HairlineTh>
              <HairlineTh>
                <LocaleText en="Version" zh="版本" />
              </HairlineTh>
              <HairlineTh>
                <LocaleText en="Responsibility" zh="职责定位" />
              </HairlineTh>
            </tr>
          </thead>
          <tbody>
            {packages.map((entry) => (
              <tr className="border-hairline border-b last:border-b-0" key={entry.name}>
                <HairlineTd>
                  <code className="font-mono text-foreground text-ui">{entry.name}</code>
                </HairlineTd>
                <HairlineTd className="text-muted-foreground tabular-nums">
                  {entry.version}
                </HairlineTd>
                <HairlineTd className="text-neutral-11">
                  <LocaleText en={entry.roleEn} zh={entry.roleZh} />
                </HairlineTd>
              </tr>
            ))}
          </tbody>
        </HairlineTable>
      </HubSection>

      <HubSection id="explore-next" title="Explore next" titleZh="下一步探索">
        <div className="grid gap-px overflow-hidden rounded-lg border border-hairline bg-hairline sm:grid-cols-3">
          {[
            {
              href: "/components",
              labelEn: "All components",
              labelZh: "全部组件目录",
              bodyEn: "Interactive props, variants, and accessibility specs.",
              bodyZh: "交互预览、变体矩阵与无障碍键盘契约。",
            },
            {
              href: "/showcase",
              labelEn: "Showcase",
              labelZh: "组件展厅",
              bodyEn: "Full-scale blocks rendered in your chosen design language.",
              bodyZh: "在真实业务尺寸下预览组件与组合区块。",
            },
            {
              href: "/patterns/modality",
              labelEn: "Patterns",
              labelZh: "交互设计模式",
              bodyEn: "When to reach for a Dialog, Drawer, Popover, or inline form.",
              bodyZh: "模态框、抽屉、浮层与表单等高频组合选型指南。",
            },
          ].map((item) => (
            <Link
              className="flex flex-col gap-1 bg-background p-5 no-underline transition-colors duration-micro hover:bg-card"
              href={item.href}
              key={item.href}
            >
              <span className="font-medium text-base text-foreground">
                <LocaleText en={item.labelEn} zh={item.labelZh} />
              </span>
              <span className="text-neutral-11 text-sm">
                <LocaleText en={item.bodyEn} zh={item.bodyZh} />
              </span>
            </Link>
          ))}
        </div>
      </HubSection>
    </div>
  );
}
