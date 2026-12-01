/**
 * Color Usage Guidelines - 品牌色彩使用规范
 *
 * Based on: 云毓智能品牌视觉识别手册 (Nebutra Brand Visual Identity Manual)
 *
 * SSOT: Color scale values are sourced from `../metadata.ts` (`colors`),
 *       which itself mirrors `@nebutra/design-tokens/tokens/core.json`.
 *       The scale exports below (`nebutraBlueScale`, `nebutraCyanScale`,
 *       `nebutraNeutralScale`) are kept for backwards compatibility and
 *       redirect to `colors.primary`, `colors.accent`, and `colors.neutral`.
 */
import { colors } from "../metadata";

// The VI records below read their colours from `colors` (the brand:apply
// seed). rgb / hsl / gradient stops are computed from it, not restated: a
// restated triple silently disagrees with its hex the day the seed changes.
// CMYK stays literal — it is a print specification with no token.

function rgbOf(hex: string) {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function hslOf(hex: string) {
  const { r, g, b } = rgbOf(hex);
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rr) h = ((gg - bb) / d) % 6;
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
  }
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h: Math.round((h * 60 + 360) % 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** Extract `#RRGGBB NN%` stops from a gradient CSS value; annotates Glacier Silk cushion & midpoint stops. */
function stopsOf(css: string) {
  return [...css.matchAll(/(#[0-9a-fA-F]{6})\s+(\d+)%/g)].map(([, color, position]) => {
    const pos = Number(position);
    if (pos === 50) return { color: color as string, position: 50, note: "Glacier Silk midpoint" };
    if (pos === 14 || pos === 86) {
      return { color: color as string, position: pos, note: "Silk cushion" };
    }
    return { color: color as string, position: pos };
  });
}

/**
 * Brand Primary Color - 云毓蓝 (Nebutra Blue)
 *
 * 云毓蓝是品牌的核心标准色。蓝色象征科技与信任，契合云毓智能在AI-SaaS与云端数据智能领域的专业定位。
 * "云"代表云端平台，"毓"寓意孕育与转化。
 */
export const nebutraBlue = {
  name: "云毓蓝",
  nameEn: "Nebutra Blue",

  /** Color values */
  hex: colors.primary[500],
  rgb: rgbOf(colors.primary[500]),
  hsl: hslOf(colors.primary[500]),

  /** Print color values (if needed) */
  cmyk: { c: 100, m: 80, y: 0, k: 0 },

  /** Semantic meaning */
  meaning: "象征科技与信任，体现创新、可靠与无限潜力",

  /** Usage */
  usage: ["主要品牌色", "标志主色", "重要按钮/CTA", "标题强调", "链接颜色"],
} as const;

/**
 * Brand Secondary Color - 云毓青 (Nebutra Cyan)
 *
 * 品牌主要辅助色定义为"云毓青"。它源于数据流动与智能交互的瞬间，
 * 青色的通透感象征着信息的清晰与算法的灵动。
 */
export const nebutraCyan = {
  name: "云毓青",
  nameEn: "Nebutra Cyan",

  /** Color values */
  hex: colors.accent[500],
  rgb: rgbOf(colors.accent[500]),
  hsl: hslOf(colors.accent[500]),

  /** Print color values (if needed) */
  cmyk: { c: 55, m: 0, y: 35, k: 0 },

  /** Semantic meaning */
  meaning: "象征信息的清晰与算法的灵动，体现从原始数据到智慧产品的转化路径",

  /** Usage */
  usage: ["辅助品牌色", "渐变终止色", "交互反馈", "成功状态", "数据可视化"],
} as const;

/**
 * Brand Gradient - 品牌丝绸琉璃弥散渐变
 *
 * 首尾锁死云毓蓝与云毓青历史商标锚点，中段 72% 经温润冰川丝绸色带平滑过渡，
 * 并叠加斜向冷白折光天窗与深海蓝宝石锚定层，消除传统高饱和线性渐变的荧光刺眼与断层感。
 */
export const brandGradient = {
  /** Primary Silk-Refraction diffuse gradient (135°) - VI 标准弥散渐变 */
  primary: {
    css: colors.gradient.primary,
    angle: 135,
    stops: stopsOf(colors.gradient.primary),
    usage: "Hero 弥散氛围、品牌展示色板、VI 视觉延展（产品 CTA 按钮统一使用 solid primary）",
  },

  /** Reverse Silk-Refraction gradient */
  reverse: {
    css: colors.gradient.primaryReverse,
    angle: 135,
    stops: stopsOf(colors.gradient.primaryReverse),
    usage: "对称展示面、反向视觉延展",
  },

  /** Vertical Silk-Refraction gradient */
  vertical: {
    css: colors.gradient.primaryVertical,
    angle: 180,
    stops: stopsOf(colors.gradient.primaryVertical),
    usage: "纵向品牌分割与背景过渡",
  },

  /** Radial Silk-Refraction gradient */
  radial: {
    css: colors.gradient.primaryRadial,
    type: "radial",
    stops: stopsOf(colors.gradient.primaryRadial),
    usage: "局部柔光光晕、焦点氛围",
  },

  /** Dark-mode signature accent gradient (5%–10% local highlight on obsidian surfaces) */
  signature: {
    css: "linear-gradient(120deg, #4A82FF 0%, #33B6F2 50%, #2EE6CE 100%)",
    angle: 120,
    stops: stopsOf("linear-gradient(120deg, #4A82FF 0%, #33B6F2 50%, #2EE6CE 100%)"),
    usage: `暗色模式 (${colors.neutral[950]}) 标题点睛词 (.signature) 与 1px–2.5px 进度细线（严禁铺满暗色卡片背景）`,
  },
} as const;

/**
 * Neutral Colors - 黑白 (VI标准)
 */
export const neutralColors = {
  white: {
    name: "白",
    nameEn: "White",
    hex: "#FFFFFF",
    rgb: { r: 255, g: 255, b: 255 },
    usage: "背景、文字反白",
  },
  black: {
    name: "黑",
    nameEn: "Black",
    hex: "#000000",
    rgb: { r: 0, g: 0, b: 0 },
    usage: "正文文字、墨稿标志",
  },
} as const;

/**
 * Color Prohibited Uses - 色彩禁用示例
 *
 * 为了使品牌标准色彩在未来的传播中更加科学有效，设置标准色和辅助色的使用规范。
 */
const glacierSilkRibbon = brandGradient.primary.stops
  .slice(1, -1)
  .map((stop) => stop.color)
  .join(" → ");

export const colorProhibitedUses = [
  {
    id: "high-saturation-overlay",
    name: "高饱和度背景与颜色重叠",
    description: "禁用高饱和度背景与颜色重叠，避免颜色过于刺眼，影响品牌形象",
    example: "不要在高饱和度的红、橙、黄等背景上使用品牌色",
  },
  {
    id: "high-brightness-overlay",
    name: "明度过高的重叠颜色",
    description: "禁用明度过高的重叠颜色，避免影响内容的识别性",
    example: "不要将浅色品牌色放在浅色背景上（或将白色小字排在青色浅端）",
  },
  {
    id: "muddy-darkened-cyan-surface",
    name: "暗色模式压暗青绿铺底",
    description: `严禁压暗云毓青或叠加半透明青绿雾面作为暗色背景（低明度青色在 sRGB 下彩度坍塌发脏）；暗色表面须保持 ${colors.neutral[950]} 纯黑曜石无彩色底，仅用 5%–10% 明亮品牌渐变做局部点睛`,
    example: `暗色卡片保持 ${colors.neutral[950]} 纯净底色，点睛渐变仅用于关键词或细线`,
  },
  {
    id: "modify-brand-colors",
    name: "修改品牌标准色",
    description: `禁止篡改云毓蓝 (${colors.primary[500]}) 与云毓青 (${colors.accent[500]}) 双端标准锚点色值`,
    example: "不要将云毓蓝调成紫色或偏离标准色相走廊",
  },
  {
    id: "non-brand-gradient",
    name: "非品牌渐变或双色硬拉",
    description: "禁止脱离冰川丝绸中段缓冲直接做生硬双色直拉或混入非品牌杂色",
    example: `不要跳过 ${glacierSilkRibbon} 缓冲色带直接两色硬拉`,
  },
] as const;

/**
 * Allowed Color Combinations - 允许使用的色彩组合（附实测 WCAG 2.1 对比度）
 */
export const allowedColorCombinations = [
  {
    name: "品牌弥散渐变 + 大号标题反白（限蓝端落字）",
    background: brandGradient.primary.css,
    foreground: neutralColors.white.hex,
    contrast: "Decorative · 蓝端 ≥ 4.5:1（青端禁排白小字）",
  },
  {
    name: "纯白背景 + 云毓蓝文字",
    background: neutralColors.white.hex,
    foreground: colors.primary[500],
    contrast: "AAA · 7.23:1",
  },
  {
    name: "云毓蓝背景 + 纯白文字",
    background: colors.primary[500],
    foreground: neutralColors.white.hex,
    contrast: "AAA · 7.23:1",
  },
  {
    name: "黑曜石暗底 + 纯净亮白主文",
    background: colors.neutral[950],
    foreground: colors.neutral[50],
    contrast: "AAA · 18.73:1",
  },
  {
    name: "黑曜石暗底 + 冰川天青点睛",
    background: colors.neutral[950],
    foreground: "#33B6F2",
    contrast: "AAA · 8.50:1",
  },
  {
    name: "黑曜石暗底 + 云毓青强调",
    background: colors.neutral[950],
    foreground: colors.accent[500],
    contrast: "AAA · 13.41:1",
  },
] as const;

/**
 * Nebutra Blue Color Scale - 云毓蓝色阶
 *
 * Re-exported from `colors.primary` (metadata.ts SSOT).
 * Direct hex literals were removed to eliminate the multi-source drift documented
 * in docs/design-system/token-drift-audit.md.
 */
export const nebutraBlueScale = colors.primary;

/**
 * Nebutra Cyan Color Scale - 云毓青色阶
 *
 * Re-exported from `colors.accent` (metadata.ts SSOT).
 */
export const nebutraCyanScale = colors.accent;

/**
 * Extended Neutral Colors - Slate (cool blue-undertone gray scale)
 *
 * Re-exported from `colors.neutral` (metadata.ts SSOT). Slate, not Zinc.
 * The `0` step (white) is omitted to keep the legacy 50–950 scale shape intact.
 */
export const nebutraNeutralScale = {
  50: colors.neutral[50],
  100: colors.neutral[100],
  200: colors.neutral[200],
  300: colors.neutral[300],
  400: colors.neutral[400],
  500: colors.neutral[500],
  600: colors.neutral[600],
  700: colors.neutral[700],
  800: colors.neutral[800],
  900: colors.neutral[900],
  950: colors.neutral[950],
} as const;

/**
 * Semantic Color Tokens - 语义化颜色
 *
 * Pre-defined combinations for common UI patterns
 */
export const semanticColors = {
  // Surface colors
  surface: {
    light: {
      default: nebutraNeutralScale[50],
      subtle: nebutraNeutralScale[100],
      muted: nebutraNeutralScale[200],
    },
    dark: {
      default: nebutraNeutralScale[950],
      subtle: nebutraNeutralScale[900],
      muted: nebutraNeutralScale[800],
    },
  },

  // Text colors
  text: {
    light: {
      primary: nebutraNeutralScale[900],
      secondary: nebutraNeutralScale[600],
      muted: nebutraNeutralScale[400],
      inverse: "#ffffff",
    },
    dark: {
      primary: nebutraNeutralScale[50],
      secondary: nebutraNeutralScale[300],
      muted: nebutraNeutralScale[500],
      inverse: nebutraNeutralScale[900],
    },
  },

  // Border colors
  border: {
    light: {
      default: nebutraNeutralScale[200],
      subtle: nebutraNeutralScale[100],
      strong: nebutraNeutralScale[300],
    },
    dark: {
      default: nebutraNeutralScale[800],
      subtle: nebutraNeutralScale[900],
      strong: nebutraNeutralScale[700],
    },
  },

  // Brand emphasis
  brand: {
    primary: nebutraBlueScale[500],
    primaryHover: nebutraBlueScale[600],
    primaryActive: nebutraBlueScale[700],
    accent: nebutraCyanScale[500],
    accentHover: nebutraCyanScale[600],
    accentActive: nebutraCyanScale[700],
  },
} as const;

/**
 * Color Scale Generator (legacy - prefer using pre-defined scales)
 */
export const generateColorScale = (baseHex: string) => {
  // For runtime generation, return the appropriate pre-defined scale
  if (baseHex === "#0033FE") return nebutraBlueScale;
  if (baseHex === "#0BF1C3") return nebutraCyanScale;

  // Fallback: return base color for all steps
  return {
    50: baseHex,
    100: baseHex,
    200: baseHex,
    300: baseHex,
    400: baseHex,
    500: baseHex,
    600: baseHex,
    700: baseHex,
    800: baseHex,
    900: baseHex,
    950: baseHex,
  };
};

// Type exports
export type ColorProhibitedUse = (typeof colorProhibitedUses)[number];
export type AllowedColorCombination = (typeof allowedColorCombinations)[number];
