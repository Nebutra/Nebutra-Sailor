/**
 * Product composition patterns: interactive sandboxes paired with structured
 * Use / Avoid decision rules and build-verified `@nebutra/ui` component casts.
 */

export interface PatternRow {
  subject: string;
  subjectZh?: string;
  use: string;
  useZh: string;
  not?: string;
  notZh?: string;
}

export interface Pattern {
  slug: string;
  title: string;
  titleZh: string;
  intro: string;
  introZh: string;
  columns: readonly [string, string, string];
  rows: readonly PatternRow[];
  /** Every component the pattern names, verified against `@nebutra/ui` barrels at build time. */
  cast: readonly string[];
  note?: string;
  noteZh?: string;
}

export const PATTERNS: readonly Pattern[] = [
  {
    slug: "modality",
    title: "Modality",
    titleZh: "浮层与模态",
    intro:
      "Choose overlay depth by how much context the user needs to keep and whether the task blocks progress.",
    introZh: "根据任务是否阻断主流程以及所需保留的上下文深度，在四种浮层容器之间精准选型。",
    columns: ["Surface", "Use when", "Avoid when"],
    rows: [
      {
        subject: "Dialog",
        use: "Compact, high-stakes decisions that require explicit confirmation before continuing.",
        useZh: "必须先做出明确决断才能继续的短小确认操作（如删除、撤销发布）。",
        not: "Multi-field forms or content that scrolls — promote those to a Sheet.",
        notZh: "包含长表单或需要纵向滚动的内容——应升级为侧边 Sheet。",
      },
      {
        subject: "Sheet",
        use: "Edge-attached detail inspectors or multi-field creation flows that benefit from vertical room.",
        useZh: "从屏幕边缘滑出的详情抽屉或多字段配置表单，保留主页面背景感知。",
        not: "Single-sentence confirmations that a centered Dialog communicates faster.",
        notZh: "仅有一句话的简单确认（居中 Dialog 视觉动线更短）。",
      },
      {
        subject: "Drawer",
        use: "Touch-friendly, gesture-dismissible bottom sheets tailored for mobile viewports.",
        useZh: "面向移动端触控手势优化、支持下滑关闭的底部抽屉。",
        not: "Desktop-first operational consoles where a side Sheet aligns cleanly with tables.",
        notZh: "桌面端高密度控制台（右侧 Sheet 与数据表格对齐更自然）。",
      },
      {
        subject: "Popover",
        use: "Lightweight contextual controls or quick filters anchored directly to their trigger.",
        useZh: "锚定在触发按钮旁、不打断页面浏览的轻量筛选器或快捷设置。",
        not: "Destructive actions or mandatory prompts — non-blocking overlays can be dismissed accidentally.",
        notZh: "破坏性操作或必答提示——非模态浮层点击外部即关闭，无法形成有效约束。",
      },
    ],
    cast: ["Dialog", "Sheet", "Drawer", "Popover"],
    note: "Destructive dialogs gate their primary button on explicit user input (such as typing the resource slug) so muscle-memory clicks cannot trigger data loss.",
    noteZh: "高危删除弹窗应要求输入资源名称后再解锁确认按钮，防止肌肉记忆误触造成不可逆损失。",
  },
  {
    slug: "empty-states",
    title: "Empty, loading, failed",
    titleZh: "空态、加载与异常",
    intro:
      "Every asynchronous data surface ships four distinct states — never conflate a zero-row result with a failed request.",
    introZh:
      "任何异步数据视图都应区分空结果、首次加载、骨架占位与请求异常，绝不把接口报错伪装成空列表。",
    columns: ["State", "Use when", "Avoid when"],
    rows: [
      {
        subject: "EmptyState",
        use: "The query succeeded with zero items; always pair with the primary creation action.",
        useZh: "查询成功但尚无数据；直接提供创建首条记录的主操作入口。",
        not: "A network or permission error occurred — masking failures as empty hides outages.",
        notZh: "网络超时或权限报错时——将异常显示为空态会掩盖线上故障。",
      },
      {
        subject: "Skeleton",
        use: "Layout geometry is predictable and only cell values are in flight.",
        useZh: "视图骨架已知、仅等待数据填充时，避免加载完成后的版面跳动。",
        not: "Row count or card shape is completely unknown.",
        notZh: "返回结构完全不可预测的场景。",
      },
      {
        subject: "LoadingState",
        use: "Initial bootstrap or indeterminate background work before layout structure is known.",
        useZh: "初始化阶段或结构未知的异步任务等待。",
        not: "Refreshing an already-rendered table where subtle inline indicators preserve context.",
        notZh: "已有数据的后台静默刷新（保持原列表可见并辅以轻量局部指示更佳）。",
      },
      {
        subject: "ErrorState",
        use: "The request failed; surface a clear retry action and request/trace identifier.",
        useZh: "接口请求失败；提供一键重试按钮与便于排障的请求追踪 ID。",
        not: "Field-level form validation errors, which belong inline beneath the offending input.",
        notZh: "表单字段校验未通过——应在对应输入框下方就近提示。",
      },
    ],
    cast: ["EmptyState", "LoadingState", "ErrorState", "Skeleton", "DataTable"],
  },
  {
    slug: "forms",
    title: "Forms",
    titleZh: "表单与输入选型",
    intro:
      "Match each control to the cardinality and immediacy of the answer so users scan options instead of guessing.",
    introZh: "根据候选项数量与生效时机匹配输入控件，让用户一眼看清选项结构。",
    columns: ["Input intent", "Use when", "Avoid when"],
    rows: [
      {
        subject: "Input / Textarea",
        subjectZh: "Input / Textarea（文本输入）",
        use: "Input for single-line identifiers and URLs; Textarea whenever prose can wrap.",
        useZh: "单行标识符、名称与链接用 Input；多行备注或描述用 Textarea。",
        not: "Single-row Textarea for short strings, or horizontal-scrolling Input for paragraphs.",
        notZh: "把 Textarea 压成一行冒充单行框，或让长句在单行 Input 里横向滚动。",
      },
      {
        subject: "RadioGroup",
        subjectZh: "RadioGroup（平铺单选）",
        use: "2–5 mutually exclusive choices where comparing every option side-by-side matters.",
        useZh: "2–5 个互斥选项，且用户需要一眼对比各选项差异（如部署环境、计费档位）。",
        not: "6+ options that push the submit button below the fold.",
        notZh: "超过 6 个选项导致表单被拉得过长。",
      },
      {
        subject: "Select / Combobox",
        subjectZh: "Select / Combobox（下拉与检索）",
        use: "Select for 6–15 known options; Combobox once users benefit from type-ahead filtering.",
        useZh: "6–15 个固定选项用 Select；数量更多或需输入检索时升级为 Combobox。",
        not: "Hiding just 2 or 3 critical choices behind an extra dropdown click.",
        notZh: "只有两三个关键选项却藏进下拉框增加额外点击。",
      },
      {
        subject: "Checkbox / Toggle",
        subjectZh: "Checkbox / Toggle（勾选与即时开关）",
        use: "Checkbox inside submitted forms; Toggle for boolean settings that take effect immediately.",
        useZh:
          "需点击保存统一提交的勾选用 Checkbox；即时生效的布尔开关用 Toggle（Switch 为分段选择器）。",
        not: "Mixing immediate Toggles inside a form that also requires a Save button.",
        notZh: "在带「保存」按钮的表单里混用即时生效的 Toggle 造成预期混乱。",
      },
      {
        subject: "MultipleSelector",
        subjectZh: "MultipleSelector（多选标签）",
        use: "Choosing several items from a large catalog while keeping selected pills visible.",
        useZh: "从大量候选项中挑选多项并以胶囊标签直观展示已选集合。",
        not: "Unbounded checkbox lists that require scrolling just to see what is checked.",
        notZh: "需要反复滚动才能看清勾选状态的超长复选框列表。",
      },
    ],
    cast: [
      "Input",
      "Textarea",
      "RadioGroup",
      "Select",
      "Combobox",
      "Checkbox",
      "Toggle",
      "Switch",
      "MultipleSelector",
      "Field",
    ],
    note: "Wrap controls in Field so label spacing, helper descriptions, and validation messages align across every row.",
    noteZh: "统一使用 Field 包裹控件，确保标签间距、辅助说明与错误提示在整张表单中严格对齐。",
  },
  {
    slug: "tables",
    title: "Tables",
    titleZh: "数据表格",
    intro:
      "Start with semantic Table markup for clean operational lists; reach for DataTable when sorting, filtering, or pagination are required.",
    introZh:
      "轻量业务列表优先使用语义化 Table 原语；需要排序、筛选或大数据分页时升级为 DataTable。",
    columns: ["Surface", "Use when", "Avoid when"],
    rows: [
      {
        subject: "Table",
        use: "Up to ~50 rows with straightforward columns where readable typography and fast rendering matter most.",
        useZh: "50 行以内的清晰配置列表、账单明细或密钥清单，零额外状态心智负担。",
        not: "Multi-column sorting, column pinning, or client/server pagination.",
        notZh: "需要复杂多列排序、列显隐定制或虚拟滚动时。",
      },
      {
        subject: "DataTable",
        use: "High-density datasets needing sorting, filtering, row selection, or pagination.",
        useZh: "需要表头排序、多维过滤、批量勾选或分页浏览的高密度业务数据集。",
        not: "A 4-row summary card where toolbar chrome outweighs the data itself.",
        notZh: "仅有三四行数据的摘要卡片（工具栏比数据本身更沉重）。",
      },
    ],
    cast: ["Table", "DataTable", "EmptyState", "LoadingState", "ErrorState", "DropdownMenu"],
    note: "Right-align numeric columns and apply tabular-nums so latency, currency, and counts scan vertically.",
    noteZh: "数值与金额列统一右对齐并开启 tabular-nums 等宽数字，便于纵向快速扫读比对。",
  },
  {
    slug: "navigation",
    title: "Navigation",
    titleZh: "导航层级",
    intro:
      "Each navigation primitive encodes a specific structural relationship — global area, section rail, peer view, or hierarchy path.",
    introZh: "不同导航控件分别对应全局域切换、区域侧栏、同级视图切换与层级路径定位，切勿混用语义。",
    columns: ["Primitive", "Use when", "Avoid when"],
    rows: [
      {
        subject: "Header",
        use: "Persistent top-level workspace identity, primary domain switcher, and global search.",
        useZh: "全站常驻顶栏：承载产品标识、顶级模块入口与全局搜索。",
        not: "Stacking a second navigation bar directly underneath when a Sidebar fits better.",
        notZh: "在顶栏下方叠放多层横排子导航挤压纵向视口。",
      },
      {
        subject: "Sidebar",
        use: "Multi-section workspaces (consoles, documentation, settings) with 5+ destinations.",
        useZh: "包含 5 个以上二级页面的工作台、管理后台或文档中心。",
        not: "Switching peer tabs of a single detail record.",
        notZh: "单条记录内部的同级面板切换（应使用 Tabs）。",
      },
      {
        subject: "Tabs",
        use: "Switching peer views of the same resource (Overview, Logs, Metrics, Settings).",
        useZh: "同一资源实体的并列视图切换（如概览、日志、监控、设置）。",
        not: "Navigating to completely unrelated product areas.",
        notZh: "跨业务域的页面跳转。",
      },
      {
        subject: "Breadcrumbs",
        use: "Deep hierarchies (3+ levels) so users know where they are and can step upward.",
        useZh: "三层以上深层结构，帮助用户确认当前位置并一键返回上级。",
        not: "Flat two-level apps where the sidebar already highlights the active page.",
        notZh: "侧边栏已清晰高亮当前位置的扁平两级页面。",
      },
      {
        subject: "Pagination / TreeView",
        subjectZh: "Pagination / TreeView（分页与树形）",
        use: "Pagination for ordered result sets; TreeView for nested folders, schemas, or org units.",
        useZh: "有序结果集翻页用 Pagination；目录、Schema 或组织架构用 TreeView。",
        not: "Infinite scroll on operational tables where users need stable URLs and row positions.",
        notZh: "在需要精准回溯位置的管理表格中滥用无限滚动。",
      },
    ],
    cast: [
      "Header",
      "Sidebar",
      "Tabs",
      "Pagination",
      "TreeView",
      "NavList",
      "UnderlineNav",
      "Breadcrumbs",
    ],
  },
  {
    slug: "layout",
    title: "Layout",
    titleZh: "容器与版式",
    intro:
      "Three semantic container widths keep prose readable and dashboards spacious without arbitrary max-width drift.",
    introZh:
      "三级语义容器宽度兼顾长文阅读舒适度与工作台信息密度，消除各页面宽度差几十像素的割裂感。",
    columns: ["Measure", "Use when", "Avoid when"],
    rows: [
      {
        subject: "--container-text",
        use: "Long-form documentation, changelogs, and focused single-column settings.",
        useZh: "长文文档、更新日志与专注型单列设置页，保证最佳单行阅读字数。",
        not: "Multi-column tables or analytics grids that need horizontal breathing room.",
        notZh: "多列数据表或监控大盘。",
      },
      {
        subject: "--container-content",
        use: "Standard product pages, pricing matrices, and two-column overview layouts.",
        useZh: "标准业务详情页、价格矩阵与双栏概览版式。",
        not: "Full-bleed workspace shells or dense multi-pane editors.",
        notZh: "多栏IDE式编辑器或超宽看板。",
      },
      {
        subject: "--container-wide",
        use: "Top navigation shells, multi-column bento grids, and wide operational dashboards (1400px).",
        useZh: "全局导航外框、多列特性网格与宽屏业务监控台（1400px）。",
        not: "Unconstrained body paragraphs spanning the entire 1400px measure.",
        notZh: "让正文段落直接横跨 1400px 导致视线换行迷失。",
      },
    ],
    cast: ["Container", "Section", "PageHeader", "Card"],
  },
  {
    slug: "charts",
    title: "Charts",
    titleZh: "数据图表",
    intro:
      "Token-driven chart wrappers synchronize series palettes, hairlines, and popover tooltips across light, dark, and all nine design languages.",
    introZh:
      "由令牌驱动的图表封装层自动同步序列色阶、网格细线与悬浮提示，无缝适配亮暗主题与九种设计语言。",
    columns: ["Component", "Use when", "Avoid when"],
    rows: [
      {
        subject: "ChartContainer",
        use: "Wrapping every chart so responsive aspect ratios and semantic series colors inject automatically.",
        useZh: "包裹所有图表实例，自动注入响应式宽高比与当前设计语言的语义序列色。",
        not: "Rendering bare third-party chart primitives with hardcoded hex colors.",
        notZh: "裸调底层图表库并硬编码十六进制颜色导致暗色模式失真。",
      },
      {
        subject: "ChartTooltip",
        use: "Hover data inspection styled identically to Popover with tabular-nums alignment.",
        useZh: "与系统 Popover 视觉一致且开启等宽数字对齐的悬停数据读数。",
        not: "Default library tooltips with unstyled inline white boxes and mismatched fonts.",
        notZh: "底层图表库自带的白底黑字默认悬浮框。",
      },
      {
        subject: "ChartLegend",
        use: "Multi-series charts where readers map colors to named metrics.",
        useZh: "包含两条及以上对比序列时展示图例映射。",
        not: "Single-series charts whose card header already names the metric.",
        notZh: "卡片标题已明确说明指标含义的单序列图表。",
      },
    ],
    cast: ["ChartContainer", "ChartTooltip", "ChartLegend"],
  },
];

export const PATTERNS_BY_SLUG = new Map(PATTERNS.map((pattern) => [pattern.slug, pattern]));
