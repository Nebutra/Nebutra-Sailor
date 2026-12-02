import { Badge } from "@nebutra/ui/primitives";
import { LocaleText } from "@/components/locale-provider";
import type { ShowcaseStatus, ShowcaseTier } from "@/lib/showcase-model";

const VARIANT = {
  stable: "green-subtle",
  experimental: "amber-subtle",
  lab: "purple-subtle",
} as const satisfies Record<ShowcaseStatus, string>;

const STATUS_LABEL_EN: Record<ShowcaseStatus, string> = {
  stable: "Stable",
  experimental: "Experimental",
  lab: "Lab",
};

const STATUS_LABEL_ZH: Record<ShowcaseStatus, string> = {
  stable: "稳定",
  experimental: "实验",
  lab: "实验室",
};

export function StatusBadge({ status }: { status: ShowcaseStatus }) {
  return (
    <Badge className="shrink-0 whitespace-nowrap" size="sm" variant={VARIANT[status]}>
      <LocaleText en={STATUS_LABEL_EN[status]} zh={STATUS_LABEL_ZH[status]} />
    </Badge>
  );
}

export const TIER_TITLE: Record<ShowcaseTier, string> = {
  core: "Core",
  patterns: "Patterns",
  blocks: "Blocks",
  expressive: "Expressive",
  lab: "Lab",
};

export const TIER_TITLE_ZH: Record<ShowcaseTier, string> = {
  core: "核心原语",
  patterns: "交互模式",
  blocks: "业务区块",
  expressive: "表现力层",
  lab: "孵化实验室",
};

export const CATEGORY_TITLE_ZH: Record<string, string> = {
  Actions: "操作控件",
  Forms: "表单输入",
  Overlays: "浮层与弹窗",
  Navigation: "导航引导",
  "Data display": "数据展示",
  Feedback: "状态反馈",
  Layout: "页面布局",
  "Charts & maps": "图表与地图",
  AI: "AI 交互",
  Marketing: "营销组件",
  Media: "媒体展示",
  "Backgrounds & effects": "背景与视觉特效",
  "Text & motion": "文字与微动效",
};
