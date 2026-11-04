// @brand-exempt: design-system documentation copy; it names products and packages in prose and carries no brand colour or domain literal.

import type { CatalogCategory } from "@nebutra/ui/catalog";
import type { EcosystemItem } from "@/lib/ecosystem";
import type { Pattern } from "@/lib/pattern-data";
import { type Locale, localizePath } from "./locale";

/**
 * Chinese for content the site keeps as data rather than as page copy: the
 * ecosystem entries, the patterns' one-line summaries and the catalog's
 * category names.
 *
 * That data is edited in English, by other hands, without anyone opening this
 * file. So each translated entry records a fingerprint of the English it was
 * translated from. When the English changes, a test fails, and until someone
 * updates the Chinese the page shows the new English, marked as English,
 * rather than a translation of something that is no longer true. A status here
 * is a claim with a basis; a stale translation of the basis would be a false one.
 */

/** FNV-1a, 32 bits, as hex: enough to notice an edit, short enough to read in a diff. */
export function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

// ─── Ecosystem ──────────────────────────────────────────────────────────────

type EcosystemCopy = Pick<
  EcosystemItem,
  "name" | "shortName" | "tagline" | "summary" | "basis" | "action"
>;

interface ZhEcosystem extends Partial<EcosystemCopy> {
  /** `fingerprint(ecosystemSource(item))` of the English this was translated from. */
  source: string;
  summary: string;
  basis: string;
}

/** The English fields a translation covers, as one string. */
export function ecosystemSource(item: EcosystemItem): string {
  return JSON.stringify([
    item.name,
    item.shortName ?? "",
    item.tagline ?? "",
    item.summary,
    item.basis,
    item.action ?? "",
  ]);
}

/** Keyed by ecosystem id. A product name that stays as it is has no `name`. */
export const ZH_ECOSYSTEM: Readonly<Record<string, ZhEcosystem>> = {
  ui: {
    source: "0bee9c49",
    summary: "组件库：基础组件、组合组件、模式与布局，主题全部由 Token 驱动。",
    basis: "已发布到 npm；本站每个组件页面都由它的源码渲染。",
  },
  studio: {
    source: "a9b4e270",
    tagline: "把整套外观收进一个预设",
    summary:
      "选择设计语言、品牌色、圆角和字体，在真实组件上预览效果，再把结果作为一个预设代码带走。",
    basis: "由 Nebutra 官网提供；create-sailor 和 nebutra CLI 读取的是同一个预设。",
    shortName: "Studio",
    action: "打开 Studio",
  },
  registry: {
    source: "b2c6dbbf",
    name: "组件注册表",
    summary: "每个目录示例都是一个 shadcn 格式的注册表条目，工具可以直接获取示例，而不必去猜写法。",
    basis: "以 JSON 形式由 Nebutra 官网提供；与 Studio 由同一份组件目录生成。",
  },
  icons: {
    source: "32616b78",
    tagline: "搜索、调整并导出每一个图标",
    summary:
      "按名称或同义词搜索 @nebutra/icons 中的每个图标，设置尺寸、颜色，以及描边图标的线宽、端点和拐角样式，然后复制 JSX 或 SVG，或下载 SVG、PNG 与雪碧图。",
    basis: "本站的一个页面，图标数量取自软件包的导出；搜索、设置与导出均有单元测试覆盖。",
    action: "打开 IconBox",
  },
  palette: {
    source: "ee9b2e53",
    tagline: "由一个种子色生成色阶",
    summary:
      "由一个种子色生成 OKLCH 浅色与深色色阶及语义角色，检查 WCAG 与 APCA 对比度，并导出结果。",
    basis:
      "本站的一个页面；生成器、对比度、色域、色觉模拟与导出代码都由 lib/color 中的单元测试覆盖。",
    action: "打开 Palette",
  },
  "motion-lab": {
    source: "e680a614",
    tagline: "把动效 Token 变成行为",
    summary:
      "把动效 Token 当作行为来运行：时长、缓动与预设都作用在真实元素上，而不是停留在一张数值表里。",
    basis: "本站新增的页面，仍在变化。",
    action: "打开 Motion Lab",
  },
  templates: {
    source: "729a6da0",
    name: "Pro 模板",
    shortName: "模板",
    tagline: "可以直接起步的完整页面",
    summary:
      "由组件库组合而成的完整产品页面，让新页面从模板起步，而不是从空白文件开始。它们会套用当前激活的设计语言。",
    basis:
      "注册表已在本地构建并检查：通过了 Schema 测试，对全部 12 个条目运行了 shadcn view，并在一个全新的 Next 16 应用中基于 4.1.0 候选版本的软件包添加了所有模板，tsc 检查无误。@nebutra/ui、icons 和 tokens 4.1.0 发布到 npm 之前，它还不算可用。",
    action: "浏览模板",
  },
  "token-export": {
    source: "7989c925",
    name: "Token 导出",
    tagline: "把 Token 导出为文件",
    summary: "下载组件所读取的设计 Token，作为文件用于其他代码库或设计工具。",
    basis: "本站的一个页面，序列化的是组件读取的同一份 Token 源；新增功能，仍在变化。",
    action: "导出 Token",
  },
  blocks: {
    source: "c1bc6385",
    name: "展示与区块",
    summary: "以产品中的实际尺寸呈现组件和更大的区块，并按产品对它们的依赖程度分组。",
    basis: "展示页已经上线；区块这一层仍在补充。",
  },
  adoption: {
    source: "1dfba912",
    name: "采用情况",
    summary: "Nebutra 各产品实际用到了哪些组件，帮你分清哪些已经稳定、哪些只是提供了而已。",
    basis: "本站新增的页面，仍在变化。",
  },
  skill: {
    source: "a43779fe",
    name: "智能体技能",
    summary: "教编程智能体搭建 Sailor 项目、并通过 Studio 设定外观的技能。",
    basis: "已随代码仓库发布；安装方式和行为仍在演进。",
  },
  llms: {
    source: "c839fe47",
    summary: "本站的纯文本索引：组件、Token 页面、指南，以及供机器读取的端点。",
    basis: "在构建时由与侧边栏相同的数据生成。",
  },
  mcp: {
    source: "070d10b6",
    name: "设计系统 MCP 服务器",
    shortName: "MCP 服务器",
    tagline: "为智能体准备的设计系统",
    summary: "通过 MCP 连接编程智能体，让它直接查询组件和 Token，而不是抓取网页。",
    basis: "由本站在 /mcp 提供只读工具；工具集是新的，仍在变化。",
    action: "连接智能体",
  },
  "figma-plugin": {
    source: "7488a88b",
    name: "Figma 插件",
    summary: "把一种设计语言作为变量导入 Figma 文件，包含浅色与深色模式、作用域和代码语法。",
    basis:
      "可从 apps/figma-plugin 构建，并作为开发版插件加载；已对照模拟的 Figma API 和每一个导出文件测试，尚未在 Figma 中实际运行，也未在社区上架。",
    action: "设置插件",
  },
  figma: {
    source: "023ae72b",
    name: "Figma 组件库",
    summary: "把 Token 和组件做成 Figma 组件库，并与代码保持同步。",
    basis: "尚未开始：目前没有 Figma 文件。Figma 插件可以把变量导入你自己的文件，但不包括组件。",
  },
  "code-connect": {
    source: "d8e169df",
    summary: "在 Figma 的 Dev Mode 中，于每个组件旁显示真实的引入方式与属性。",
    basis: "尚未开始；它依赖 Figma 组件库。",
  },
};

/** An ecosystem item as a page in `locale` shows it; `english` when no current translation exists. */
export function localizeEcosystemItem(
  item: EcosystemItem,
  locale: Locale,
): EcosystemItem & { english?: boolean } {
  if (locale === "en") return item;
  const zh = ZH_ECOSYSTEM[item.id];
  const href = item.href && !item.external ? localizePath(item.href, locale) : item.href;
  const located = href ? { ...item, href } : item;
  if (!zh || zh.source !== fingerprint(ecosystemSource(item))) {
    return { ...located, english: true };
  }
  const { source: _source, ...copy } = zh;
  return { ...located, ...copy };
}

// ─── Patterns ───────────────────────────────────────────────────────────────

/** A pattern's one-line summary in English: the first sentence of its intro. */
export function patternSource(pattern: Pattern): string {
  return pattern.intro.split(/(?<=\.)\s/)[0] ?? pattern.intro;
}

/** Keyed by pattern slug: the first sentence of each intro. */
export const ZH_PATTERNS: Readonly<Record<string, { source: string; text: string }>> = {
  modality: { source: "e4c32533", text: "四种浮层打断页面的程度各不相同。" },
  "empty-states": {
    source: "4d258f00",
    text: "每个数据界面都有这三种状态，而多数界面只做了其中两种。",
  },
  forms: { source: "097c4aa6", text: "什么样的回答，配什么样的控件。" },
  tables: { source: "e3d5fcc8", text: "两套 API，选哪一套取决于由谁掌控标记结构。" },
  navigation: { source: "99afd012", text: "什么样的关系，用什么样的控件来表达。" },
  layout: { source: "9653c5b0", text: "三种容器宽度，而不是六种。" },
  charts: {
    source: "c6b7304b",
    text: "图表组件封装了 Recharts，颜色、网格与提示框都取自 Token。",
  },
};

/** The summary a page in `locale` shows for a pattern; `english` when it has to fall back. */
export function patternBlurb(pattern: Pattern, locale: Locale): { text: string; english?: true } {
  const source = patternSource(pattern);
  if (locale === "en") return { text: source };
  const zh = ZH_PATTERNS[pattern.slug];
  return zh && zh.source === fingerprint(source)
    ? { text: zh.text }
    : { text: source, english: true };
}

// ─── Catalog categories ─────────────────────────────────────────────────────

export const ZH_CATEGORY_TITLES: Readonly<Record<CatalogCategory, string>> = {
  actions: "操作",
  forms: "表单",
  overlays: "浮层",
  navigation: "导航",
  "data-display": "数据展示",
  feedback: "反馈",
  layout: "布局",
  charts: "图表与地图",
  ai: "AI",
  marketing: "营销",
  media: "媒体",
  effects: "背景与特效",
  "text-motion": "文字与动效",
};
