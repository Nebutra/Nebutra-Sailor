import type { SiteCommandEntry } from "@/components/command-palette";
import type { NavItem, NavSection } from "@/components/site-nav";
import { fill } from "./format";
import { isTranslated, type Locale, localizePath } from "./locale";
import type { ShellMessages } from "./messages";

/**
 * The navigation in Chinese, as an overlay on the English tree.
 *
 * The tree itself is built once, in English, from the registry (`lib/nav.ts`);
 * the sidebar, the palette and llms.txt all read that one build. Translating
 * it here, label by label, keeps that property: a page that joins the tree
 * joins the Chinese tree too, and a test fails until its label is translated.
 *
 * Component names are code (Button, Dialog) and are not translated. Product
 * names (Palette, IconBox, Motion Lab) keep their names, as they do in Chinese
 * product docs, and are listed so the test can tell "kept" from "forgotten".
 *
 * Kept free of server imports: the rail, the sheet and the palette are client
 * components and localize on the client from the URL.
 */

/** Item labels, keyed by their English label. */
export const ZH_NAV_LABELS: Readonly<Record<string, string>> = {
  // Design
  Principles: "设计原则",
  Overview: "概览",
  Color: "色彩",
  Type: "字体",
  Shape: "形状",
  Elevation: "阴影",
  Motion: "动效",
  Layers: "层叠",
  Switchability: "可切换性",
  Traps: "常见陷阱",
  "Token export": "Token 导出",
  Accessibility: "无障碍",
  Copywriting: "文案",
  // Patterns (their titles in pattern-data.ts)
  Modality: "模态",
  "Empty, loading, failed": "空、加载与失败",
  Forms: "表单",
  Tables: "表格",
  Navigation: "导航",
  Layout: "布局",
  Charts: "图表",
  // Develop and the site map
  Foundations: "设计基础",
  "Getting started": "快速上手",
  Components: "组件",
  "All components": "全部组件",
  Templates: "模板",
  Showcase: "组件展示",
  Adoption: "采用情况",
  Changelog: "更新日志",
  "MCP server": "MCP 服务器",
  "Figma plugin": "Figma 插件",
  ConfigProvider: "全局配置 ConfigProvider",
  // Ecosystem and resources
  "Pro templates": "Pro 模板",
  "Visual identity": "视觉识别",
  Brand: "品牌",
  "Component registry": "组件注册表",
  "@nebutra/ui on npm": "npm 上的 @nebutra/ui",
  Status: "服务状态",
  // Names, kept as they are.
  Palette: "Palette",
  "Motion Lab": "Motion Lab",
  IconBox: "IconBox",
  "Sailor Studio": "Sailor Studio",
  GitHub: "GitHub",
  "llms.txt": "llms.txt",
};

/** Section labels, keyed by section id; `templates` and `showcase` are the palette's own. */
export const ZH_SECTION_LABELS: Readonly<Record<string, string>> = {
  design: "设计",
  foundations: "设计基础",
  "patterns-nav": "设计模式",
  develop: "开发",
  primitives: "基础组件",
  components: "组合组件",
  patterns: "模式组件",
  layout: "布局组件",
  ecosystem: "生态",
  brand: "品牌",
  downloads: "下载",
  machines: "面向机器与智能体",
  source: "源码",
  "map-design": "设计",
  "map-develop": "开发",
  "map-ecosystem": "生态",
  "map-resources": "资源",
  templates: "Pro 模板",
  showcase: "组件展示",
};

/** A page of this app with no version in `locale`; files and other sites are not pages. */
function englishOnly(href: string, external: boolean | undefined): boolean {
  return !external && !isTranslated(href);
}

function localizeItem(item: NavItem, locale: Locale): NavItem {
  const english = englishOnly(item.href, Boolean(item.kind));
  return {
    ...item,
    href: item.kind ? item.href : localizePath(item.href, locale),
    label: ZH_NAV_LABELS[item.label] ?? item.label,
    ...(english ? { english: true } : {}),
  };
}

/**
 * The rail in `locale`. A section whose pages are all English carries the
 * marker once, on its heading, rather than on every row; a section that mixes
 * the two marks each English row.
 */
export function localizeSections(sections: NavSection[], locale: Locale): NavSection[] {
  if (locale === "en") return sections;
  return sections.map((section) => {
    const items = section.items.map((item) => localizeItem(item, locale));
    const pages = items.filter((item) => !item.kind);
    const allEnglish = pages.length > 0 && pages.every((item) => item.english);
    return {
      ...section,
      label: ZH_SECTION_LABELS[section.id] ?? section.label,
      ...(allEnglish ? { english: true } : {}),
      items: allEnglish ? items.map(({ english: _english, ...item }) => item) : items,
    };
  });
}

/**
 * The palette index in `locale`. Rows and groups are relabelled from their ids,
 * and the English label is kept in the search words, so "button" and "color"
 * still find their pages from a Chinese one.
 */
export function localizeEntries(
  entries: SiteCommandEntry[],
  locale: Locale,
  messages: ShellMessages,
): SiteCommandEntry[] {
  if (locale === "en") return entries;
  return entries.map((entry) => {
    const section = entry.sectionId ? ZH_SECTION_LABELS[entry.sectionId] : undefined;
    const english = englishOnly(entry.href, entry.external);
    return {
      ...entry,
      href: entry.external ? entry.href : localizePath(entry.href, locale),
      label: entry.template
        ? fill(messages.search.template, { title: entry.template })
        : (ZH_NAV_LABELS[entry.label] ?? entry.label),
      group: [messages.groups[entry.groupId], section].filter(Boolean).join(" · "),
      keywords: [entry.label, entry.keywords].filter(Boolean).join(" "),
      ...(english ? { english: true } : {}),
    };
  });
}
