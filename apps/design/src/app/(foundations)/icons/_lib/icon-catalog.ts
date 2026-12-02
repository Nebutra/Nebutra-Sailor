/**
 * The IconBox's catalog: categories, bilingual search synonyms, and copyable snippets.
 *
 * Kept free of React so it can be unit-tested directly. Every icon in `@nebutra/icons`
 * maps to a known category and supports both English and Chinese designer search terms.
 */

export type CategoryId =
  | "arrows"
  | "files"
  | "media"
  | "data"
  | "status"
  | "people"
  | "platform"
  | "layout"
  | "brands"
  | "interface";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  labelZh: string;
  fullLabelZh: string;
}

export const CATEGORIES: readonly CategoryMeta[] = [
  {
    id: "arrows",
    label: "Arrows & navigation",
    shortLabel: "Arrows",
    labelZh: "箭头",
    fullLabelZh: "箭头与导航",
  },
  {
    id: "files",
    label: "Code, files & AI",
    shortLabel: "Code & Files",
    labelZh: "代码与文件",
    fullLabelZh: "代码、文件与 AI",
  },
  {
    id: "media",
    label: "Media & imagery",
    shortLabel: "Media",
    labelZh: "媒体",
    fullLabelZh: "媒体与图形",
  },
  {
    id: "data",
    label: "Data, time & money",
    shortLabel: "Data",
    labelZh: "数据",
    fullLabelZh: "数据、时间与账单",
  },
  {
    id: "status",
    label: "Status & feedback",
    shortLabel: "Status",
    labelZh: "状态",
    fullLabelZh: "状态与反馈",
  },
  {
    id: "people",
    label: "People & messages",
    shortLabel: "People",
    labelZh: "用户",
    fullLabelZh: "用户与消息",
  },
  {
    id: "platform",
    label: "Infrastructure & security",
    shortLabel: "Platform",
    labelZh: "平台安全",
    fullLabelZh: "基础设施与安全",
  },
  {
    id: "layout",
    label: "Layout & text",
    shortLabel: "Layout",
    labelZh: "布局",
    fullLabelZh: "布局与排版",
  },
  {
    id: "brands",
    label: "Brands & logos",
    shortLabel: "Brands",
    labelZh: "品牌",
    fullLabelZh: "品牌与标识",
  },
  {
    id: "interface",
    label: "Interface",
    shortLabel: "Interface",
    labelZh: "通用界面",
    fullLabelZh: "通用界面控件",
  },
];

/** `ArrowUpRight` → `arrow-up-right`; digits stay with their word (`forward10-seconds`). */
export function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/gu, "$1-$2").toLowerCase();
}

/** First match wins, so the order is part of the rule. Anything unmatched is "interface". */
const RULES: readonly [CategoryId, RegExp][] = [
  ["brands", /^(?:logo|browser)-|^(?:codepen|linkedin|postgres)$/u],
  [
    "media",
    /^(?:speaker|microphone|play|pause|stop(?!watch)|skip|rewind|forward|music|musical|video|webcam|camera|picture|shareplay|closed-captions|image|crop|droplet|blend|blob|prism|rainbow|spiral|preview)/u,
  ],
  [
    "files",
    /^(?:acronym|file|folder|code|git|branch|terminal|variable|api$|archive|notes|notebook|clipboard|scroll|bug|agent|agents|robot|brain|sparkles)/u,
  ],
  [
    "data",
    /^(?:chart|bar-chart|line-chart|analytics|gauge|data|percentage|calculator|delta|coins|dollar|credit-card|invoice|cart|store|stopwatch|clock|calendar|kv|cache|traces|logs|monitoring)/u,
  ],
  [
    "status",
    /^(?:check|cross|warning|information|question|status|bell|notification|face|thumb|heart|star|verified|loader|flag|lifebuoy|double-check)/u,
  ],
  [
    "people",
    /^(?:user|users|message|email|envelope|inbox|phone|headset|share|paper-airplane|paperclip|sign-in|logout)/u,
  ],
  [
    "platform",
    /^(?:lock|key|secure|fingerprint|shield|firewall|globe|cloud|servers|cpu|device|display|network|router|route|edge|serverless|middleware|microfrontends|fluid|sandbox|spaces|zero-config|workflow|hook|webhook|function|lambda|botid|canary|isr|vercel-agent|repositories|connection|power|tablet)/u,
  ],
  [
    "arrows",
    /^(?:arrow|chevron|corner|external|sort|compass|location|gps|crosshair|target|fullscreen|cursor)/u,
  ],
  ["layout", /^(?:text|alignment|layout|grid|sidebar|window|header|footer|tab|toolbar|list|menu)/u],
];

export function categoryOf(name: string): CategoryId {
  const slug = kebab(name);
  for (const [id, rule] of RULES) if (rule.test(slug)) return id;
  return "interface";
}

/**
 * Bilingual designer synonym map (English & Chinese → kebab-case segment fragments).
 * Matched on hyphen-delimited segments so `"lock"` hits `LockClosed` without matching `Clock`.
 */
const SYNONYMS: Record<string, readonly string[]> = {
  // English designer queries
  add: ["plus"],
  back: ["arrow-left", "chevron-left"],
  chat: ["message"],
  close: ["cross"],
  collapse: ["chevron-up", "fullscreen-close"],
  copy: ["copy", "clipboard"],
  dark: ["moon"],
  date: ["calendar"],
  delete: ["trash"],
  download: ["download"],
  edit: ["pen", "pencil"],
  error: ["cross-circle", "warning"],
  expand: ["chevron-down", "fullscreen"],
  eye: ["eye"],
  filter: ["filter", "settings-slider"],
  folder: ["folder"],
  hidden: ["eye-off"],
  home: ["home"],
  light: ["sun"],
  like: ["heart", "thumb-up"],
  link: ["link", "linked", "external"],
  loading: ["loader", "refresh"],
  lock: ["lock", "key", "shield", "secure"],
  mail: ["email", "envelope"],
  next: ["arrow-right", "chevron-right"],
  notification: ["bell"],
  password: ["key", "lock"],
  profile: ["user"],
  refresh: ["refresh"],
  remove: ["trash", "minus"],
  save: ["floppy"],
  search: ["magnifying-glass"],
  settings: ["settings-gear", "settings-slider"],
  sort: ["sort"],
  star: ["star", "sparkles"],
  success: ["check", "verified"],
  theme: ["sun", "moon"],
  time: ["clock"],
  trash: ["trash"],
  upload: ["upload"],
  visible: ["eye"],

  // Chinese designer queries
  关闭: ["cross"],
  取消: ["cross"],
  删除: ["trash", "minus"],
  移除: ["trash", "minus"],
  垃圾桶: ["trash"],
  搜索: ["magnifying-glass"],
  查找: ["magnifying-glass"],
  放大镜: ["magnifying-glass"],
  箭头: ["arrow", "chevron", "corner"],
  方向: ["arrow", "chevron", "compass"],
  导航: ["compass", "location", "arrow", "external"],
  向上: ["arrow-up", "chevron-up"],
  向下: ["arrow-down", "chevron-down"],
  向左: ["arrow-left", "chevron-left"],
  向右: ["arrow-right", "chevron-right"],
  返回: ["arrow-left", "chevron-left"],
  前进: ["arrow-right", "chevron-right"],
  设置: ["settings-gear", "settings-slider"],
  配置: ["settings-gear", "settings-slider"],
  偏好: ["settings-slider", "settings-gear"],
  复制: ["copy", "clipboard"],
  粘贴: ["clipboard"],
  剪贴板: ["clipboard"],
  用户: ["user", "users"],
  个人: ["user"],
  成员: ["users", "user"],
  团队: ["users"],
  日历: ["calendar"],
  日期: ["calendar"],
  时间: ["clock", "stopwatch"],
  时钟: ["clock", "stopwatch"],
  终端: ["terminal"],
  命令行: ["terminal"],
  警告: ["warning"],
  告警: ["warning", "bell"],
  提示: ["information", "question", "bell"],
  信息: ["information"],
  帮助: ["question", "lifebuoy"],
  错误: ["cross-circle", "warning"],
  失败: ["cross-circle"],
  成功: ["check", "verified"],
  完成: ["check", "double-check"],
  勾选: ["check"],
  加载: ["loader", "refresh"],
  等待: ["loader", "clock"],
  文件夹: ["folder"],
  目录: ["folder"],
  文件: ["file", "notes", "notebook"],
  文档: ["file", "notes", "notebook"],
  归档: ["archive"],
  代码: ["code", "git", "branch", "terminal", "variable"],
  分支: ["git", "branch"],
  下载: ["download"],
  上传: ["upload"],
  编辑: ["pencil", "pen", "notes"],
  修改: ["pencil", "pen"],
  眼睛: ["eye"],
  可见: ["eye"],
  隐藏: ["eye-off"],
  预览: ["preview", "eye"],
  锁: ["lock", "key", "shield", "secure"],
  锁定: ["lock"],
  安全: ["shield", "lock", "secure", "fingerprint", "firewall"],
  密码: ["key", "lock"],
  钥匙: ["key"],
  链接: ["link", "linked", "external"],
  外链: ["external", "arrow-up-right"],
  分享: ["share", "paper-airplane", "external"],
  刷新: ["refresh"],
  重试: ["refresh"],
  同步: ["refresh"],
  筛选: ["filter", "settings-slider"],
  过滤: ["filter"],
  排序: ["sort"],
  主题: ["sun", "moon", "droplet", "blend"],
  亮色: ["sun"],
  浅色: ["sun"],
  暗色: ["moon"],
  深色: ["moon"],
  太阳: ["sun"],
  月亮: ["moon"],
  星星: ["star", "sparkles"],
  星标: ["star"],
  收藏: ["star", "heart"],
  喜欢: ["heart", "thumb-up"],
  点赞: ["thumb-up", "heart"],
  AI: ["sparkles", "brain", "robot", "agent", "agents"],
  智能: ["sparkles", "brain", "agent"],
  添加: ["plus"],
  新建: ["plus"],
  加号: ["plus"],
  减少: ["minus"],
  通知: ["bell", "notification"],
  铃铛: ["bell"],
  消息: ["message", "inbox"],
  聊天: ["message"],
  邮件: ["email", "envelope", "inbox"],
  邮箱: ["email", "envelope", "inbox"],
  首页: ["home"],
  主页: ["home"],
  保存: ["floppy"],
  图表: ["chart", "bar-chart", "line-chart", "analytics", "gauge"],
  数据: ["database", "data", "chart", "analytics"],
  数据库: ["database", "kv", "postgres"],
  云: ["cloud"],
  网络: ["globe", "network", "router"],
  地球: ["globe"],
  服务器: ["servers", "cpu"],
  播放: ["play"],
  暂停: ["pause"],
  图片: ["image", "picture", "camera"],
  相机: ["camera", "webcam"],
  麦克风: ["microphone"],
  音量: ["speaker"],
  扬声器: ["speaker"],
  全屏: ["fullscreen"],
  展开: ["chevron-down", "fullscreen"],
  收起: ["chevron-up", "fullscreen-close"],
  菜单: ["menu", "list"],
  列表: ["list"],
  网格: ["grid"],
  布局: ["layout", "sidebar", "window", "grid"],
  侧边栏: ["sidebar"],
};

function matchesFragment(slug: string, fragment: string): boolean {
  const parts = slug.split("-");
  const fragParts = fragment.split("-");
  for (let i = 0; i <= parts.length - fragParts.length; i += 1) {
    if (fragParts.every((fp, j) => parts[i + j] === fp)) return true;
  }
  return false;
}

/** Names matching every word of `query` (and, unless "all", the category), in input order. */
export function searchIcons(
  names: readonly string[],
  query: string,
  category: CategoryId | "all",
): string[] {
  const words = query
    .toLowerCase()
    .split(/[\s,，、]+/u)
    .filter(Boolean);

  return names.filter((name) => {
    if (category !== "all" && categoryOf(name) !== category) return false;
    const slug = kebab(name);
    const compact = slug.replaceAll("-", "");
    return words.every((word) => {
      const bare = word.replaceAll("-", "");
      if (slug.includes(word) || compact.includes(bare)) return true;
      const trimmedZh = word.length > 2 ? word.replace(/图标$/u, "") : word;
      const fragments = SYNONYMS[word] ?? SYNONYMS[trimmedZh] ?? [];
      return fragments.some((fragment) => matchesFragment(slug, fragment));
    });
  });
}

// ── what a click copies ─────────────────────────────────────────────────────

export interface IconStyle {
  /** px. 16 is the package default. */
  size: number;
  /** Outline thickening in the glyph's 16-unit space; 0 leaves the Geist drawing as shipped. */
  weight: number;
  tone: ToneId;
}

export type ToneId = "inherit" | "muted" | "primary" | "success" | "warning" | "danger";

export interface ToneMeta {
  id: ToneId;
  label: string;
  labelZh: string;
  className: string | null;
}

/** Semantic text classes, so a copied snippet follows the theme instead of freezing a colour. */
export const TONES: readonly ToneMeta[] = [
  { id: "inherit", label: "Inherit", labelZh: "跟随正文", className: null },
  { id: "muted", label: "Muted", labelZh: "次级弱化", className: "text-muted-foreground" },
  { id: "primary", label: "Primary", labelZh: "主强调色", className: "text-primary" },
  { id: "success", label: "Success", labelZh: "成功状态", className: "text-success-strong" },
  { id: "warning", label: "Warning", labelZh: "警告状态", className: "text-warning-strong" },
  { id: "danger", label: "Danger", labelZh: "危险状态", className: "text-destructive-strong" },
];

export const DEFAULT_SIZE = 16;

export function importSnippet(name: string): string {
  return `import { ${name} } from "@nebutra/icons";`;
}

/**
 * The JSX element, with only the props that differ from the defaults. Weight is
 * an SVG stroke laid over the filled Geist glyph: `stroke="currentColor"` plus
 * `strokeWidth` thickens the drawing outward, which is why both appear together.
 */
export function jsxSnippet(name: string, style: IconStyle): string {
  const props: string[] = [];
  if (style.size !== DEFAULT_SIZE) props.push(`size={${style.size}}`);
  if (style.weight > 0) props.push('stroke="currentColor"', `strokeWidth={${style.weight}}`);
  const className = TONES.find((tone) => tone.id === style.tone)?.className;
  if (className) props.push(`className="${className}"`);
  return props.length === 0 ? `<${name} />` : `<${name} ${props.join(" ")} />`;
}

/**
 * Serialised `<svg>` (from `outerHTML`) → something worth pasting: no React
 * accessibility hint, no classes or inline styles that only mean something on
 * this page, one element per line, empty paths self-closed.
 */
export function tidySvg(markup: string): string {
  return markup
    .replace(/\s(?:aria-hidden|class|style)="[^"]*"/gu, "")
    .replace(
      /<(path|circle|rect|g|defs|clipPath|mask|ellipse|line|polygon|polyline)\b([^>]*)><\/\1>/gu,
      "<$1$2 />",
    )
    .replace(/>(?=<)/gu, ">\n")
    .replace(/^(<(?!\/|svg)[^\n]*)$/gmu, "  $1");
}
