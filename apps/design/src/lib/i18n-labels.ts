import type { NavGroupId } from "@/lib/nav-groups";

export const GROUP_LABELS_ZH: Record<NavGroupId, string> = {
  design: "设计",
  develop: "开发",
  ecosystem: "生态",
  resources: "资源",
};

export const SECTION_LABELS_ZH: Record<string, string> = {
  Design: "设计",
  Foundations: "基础规范",
  Patterns: "设计模式",
  Develop: "开发",
  Primitives: "基础原语",
  Components: "复合组件",
  Layout: "页面布局",
  Ecosystem: "生态工具",
  Brand: "品牌资产",
  "For machines and agents": "面向机器与 Agent",
  Source: "源码与服务",
  Resources: "资源",
};

export const NAV_ITEM_LABELS_ZH: Record<string, string> = {
  Principles: "设计原则",
  Overview: "总览",
  Foundations: "基础规范",
  Color: "色彩系统",
  Type: "字体排印",
  Shape: "圆角与形态",
  Elevation: "阴影层级",
  Motion: "微动效令牌",
  Layers: "架构分层",
  Switchability: "多设计语言切换",
  Traps: "常见陷阱",
  Accessibility: "无障碍规范",
  Copywriting: "界面文案规范",
  "Getting started": "快速开始",
  "All components": "全部组件",
  Components: "组件库",
  Showcase: "组件展厅",
  Adoption: "全栈覆盖率",
  Palette: "色彩工作台",
  "Motion Lab": "动效实验室",
  IconBox: "图标库",
  "Visual identity": "视觉识别系统",
  Brand: "品牌资产",
  "Component registry": "组件注册表",
  Docs: "技术文档",
  Status: "服务状态",
  Modality: "浮层与模态",
  "Empty, loading, failed": "空态、加载与异常",
  Forms: "表单与输入选型",
  Tables: "数据表格",
  Navigation: "导航层级",
  Layout: "容器与版式",
  Charts: "数据图表",
};

export const LANGUAGE_TAGLINES_ZH: Record<string, string> = {
  factory: "零皮肤修饰的基准令牌源",
  cosmos: "温暖社论排版与柔和有机圆角",
  gsap: "高饱和表现力与胶囊控件几何",
  linear: "高密度键盘优先工程工作台",
  notion: "纸感画布与克制工具栏层级",
  raycast: "冷峻金属微光与紧凑命令面板",
  stripe: "精准金融级层次、微阴影与清晰度",
  vanta: "柔和圆润表面与现代安全合规气质",
  vercel: "极简高对比黑白发丝线秩序",
};

export function translateLanguageTagline(
  id: string,
  fallback: string | null | undefined,
  isZh: boolean,
): string | null {
  if (!fallback) return null;
  return isZh ? (LANGUAGE_TAGLINES_ZH[id] ?? fallback) : fallback;
}

export function translateNavGroup(id: NavGroupId, fallback: string, isZh: boolean): string {
  return isZh ? (GROUP_LABELS_ZH[id] ?? fallback) : fallback;
}

export function translateSectionLabel(label: string, isZh: boolean): string {
  return isZh ? (SECTION_LABELS_ZH[label] ?? label) : label;
}

export function translateNavItemLabel(label: string, isZh: boolean): string {
  return isZh ? (NAV_ITEM_LABELS_ZH[label] ?? label) : label;
}
