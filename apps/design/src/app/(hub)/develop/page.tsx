// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { CATALOG, CATALOG_CATEGORIES, type CatalogCategory } from "@nebutra/ui/catalog";
import { Badge, Button } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import Link from "next/link";
import { CodeSample } from "@/components/code-sample";
import { CommandLine } from "@/components/command-line";
import { LocaleText } from "@/components/locale-provider";
import { COMPONENTS } from "@/lib/components/registry";
import { SITE_NAME, STUDIO_URL } from "@/lib/site";
import { workspacePackage } from "@/lib/site-stats";
import {
  PageHeader,
  Section,
  Table,
  Td,
  Th,
  Tr,
} from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Develop",
  description: `Install ${SITE_NAME}, import primitives, and build with Core, Patterns, and Expressive layers.`,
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
    const titles = CATALOG_CATEGORIES.filter((category) =>
      layer.categories.includes(category.id),
    ).map((category) => category.title);
    return {
      ...layer,
      count: entries.length,
      stable: entries.filter((entry) => entry.status === "stable").length,
      imports: [...new Set(entries.map((entry) => entry.import))],
      titles,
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

      <Section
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
      </Section>

      <Section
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
          <div className="flex min-h-32 flex-col items-start justify-center gap-3 rounded-lg border border-border bg-card p-6">
            <p className="m-0 text-muted-foreground text-xs">
              <LocaleText en="Live preview" zh="实时渲染结果" />
            </p>
            <div className="flex items-center gap-2">
              <Button>Deploy</Button>
              <Badge variant="secondary">Ready</Badge>
            </div>
          </div>
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en={
                <>
                  Scaffold a fresh workspace pre-configured with any design language or a custom
                  preset exported from{" "}
                  <a
                    className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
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
                    className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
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
      </Section>

      <Section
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
        <Table>
          <thead>
            <tr>
              <Th>
                <LocaleText en="Tier" zh="层级" />
              </Th>
              <Th>
                <LocaleText en="Entrypoint" zh="导入入口" />
              </Th>
              <Th>
                <LocaleText en="Count" zh="数量" />
              </Th>
              <Th>
                <LocaleText en="Use when" zh="适用场景" />
              </Th>
              <Th>
                <LocaleText en="Avoid when" zh="规避场景" />
              </Th>
            </tr>
          </thead>
          <tbody>
            {layers.map((layer, index) => (
              <Tr index={index} key={layer.name}>
                <Td className="align-top">
                  <span className="font-medium text-foreground">
                    <LocaleText en={layer.name} zh={layer.nameZh} />
                  </span>
                  <span className="mt-1 block text-muted-foreground text-xs">
                    {layer.titles.join(", ")}
                  </span>
                </Td>
                <Td className="align-top">
                  {layer.imports.map((path) => (
                    <code className="block font-mono text-ui" key={path}>
                      {path}
                    </code>
                  ))}
                </Td>
                <Td className="align-top tabular-nums">
                  {layer.count}
                  <span className="block text-muted-foreground text-xs">
                    {layer.stable} <LocaleText en="stable" zh="稳定" />
                  </span>
                </Td>
                <Td className="align-top text-neutral-11">
                  <LocaleText en={layer.useEn} zh={layer.useZh} />
                </Td>
                <Td className="align-top text-neutral-11">
                  <LocaleText en={layer.avoidEn} zh={layer.avoidZh} />
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section title="Packages" titleZh="核心源码包">
        <Table>
          <thead>
            <tr>
              <Th>
                <LocaleText en="Package" zh="包名" />
              </Th>
              <Th>
                <LocaleText en="Version" zh="版本" />
              </Th>
              <Th>
                <LocaleText en="Responsibility" zh="职责定位" />
              </Th>
            </tr>
          </thead>
          <tbody>
            {packages.map((entry, index) => (
              <Tr index={index} key={entry.name}>
                <Td>
                  <code className="font-mono text-foreground text-ui">{entry.name}</code>
                </Td>
                <Td className="text-muted-foreground tabular-nums">{entry.version}</Td>
                <Td className="text-neutral-11">
                  <LocaleText en={entry.roleEn} zh={entry.roleZh} />
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section title="Explore next" titleZh="下一步探索">
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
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
      </Section>
    </div>
  );
}
