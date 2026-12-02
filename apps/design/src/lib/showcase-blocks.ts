/**
 * The Blocks tier: real product scenes assembled from Core components.
 *
 * Blocks are authored, not derived. Each one is a file in
 * `src/app/(showcase)/showcase/_blocks/`, and the code shown for it on the page
 * is that file, read at build time - so the example you copy is the example that
 * renders, not a second copy that can drift.
 *
 * `uses` names the catalog entry and the symbol the file imports. A test holds
 * both to the truth: the entry must exist in the catalog and the symbol must
 * appear in the source.
 */

export interface BlockUse {
  /** Catalog entry id. */
  id: string;
  /** The exported symbol the block imports. */
  name: string;
}

export interface BlockMeta {
  id: string;
  title: string;
  titleZh: string;
  /** The product workspace the scene originates from. */
  product: string;
  productZh: string;
  /** One sentence: what the scene shows and the decision it encodes. */
  blurb: string;
  blurbZh: string;
  /** File name inside `_blocks/`. */
  file: string;
  uses: readonly BlockUse[];
}

export const BLOCKS_DIR = "src/app/(showcase)/showcase/_blocks";

export const BLOCKS: readonly BlockMeta[] = [
  {
    id: "router-revoke-key",
    title: "Revoke an API key",
    titleZh: "吊销 API 密钥",
    product: "Router",
    productZh: "Router 网关",
    blurb:
      "A destructive action asks once, names the key and says what will break, then confirms with a toast.",
    blurbZh: "高危破坏性操作仅确认一次：点名目标密钥并明确受影响调用方，执行后以轻提示反馈结果。",
    file: "router-revoke-key.tsx",
    uses: [
      { id: "table", name: "Table" },
      { id: "badge", name: "Badge" },
      { id: "button", name: "Button" },
      { id: "confirm-dialog", name: "ConfirmDialog" },
      { id: "toaster", name: "toast" },
    ],
  },
  {
    id: "forge-deploy-list",
    title: "Deployment list",
    titleZh: "部署任务列表",
    product: "Forge",
    productZh: "Forge 工具台",
    blurb: "A state filter over rows where the dot and its label carry status, with a row menu.",
    blurbZh: "顶部状态筛选胶囊配合行内状态指示点、耗时对齐与行级下拉菜单。",
    file: "forge-deploy-list.tsx",
    uses: [
      { id: "filter-pills", name: "FilterPills" },
      { id: "status-dot", name: "StatusDot" },
      { id: "dropdown-menu", name: "DropdownMenu" },
      { id: "badge", name: "Badge" },
      { id: "button", name: "Button" },
      { id: "toaster", name: "toast" },
    ],
  },
  {
    id: "kcq-market-toolbar",
    title: "Market toolbar",
    titleZh: "行情工作台工具栏",
    product: "KCQ",
    productZh: "KCQ 量化",
    blurb: "Market, symbol search, candle interval and feed state in one wrapping row.",
    blurbZh: "市场选择器、标的检索、K 线周期与实时流开关紧凑收束于单行自适应工具栏。",
    file: "kcq-market-toolbar.tsx",
    uses: [
      { id: "select", name: "Select" },
      { id: "input", name: "Input" },
      { id: "kbd", name: "Kbd" },
      { id: "toggle-group", name: "ToggleGroup" },
      { id: "switch", name: "Switch" },
      { id: "tooltip", name: "Tooltip" },
      { id: "button", name: "Button" },
    ],
  },
  {
    id: "settings-form",
    title: "Settings page",
    titleZh: "分区设置表单",
    product: "Platform",
    productZh: "通用平台",
    blurb:
      "One section per setting, each with its own Save that stays off until the value is changed and valid.",
    blurbZh: "每项配置独立成区并配备专属保存按钮，仅在字段发生合法变更后激活。",
    file: "settings-form.tsx",
    uses: [
      { id: "settings-section", name: "SettingsSection" },
      { id: "field", name: "Field" },
      { id: "input", name: "Input" },
      { id: "select", name: "Select" },
      { id: "checkbox", name: "Checkbox" },
      { id: "button", name: "Button" },
      { id: "toaster", name: "toast" },
    ],
  },
  {
    id: "result-states",
    title: "Empty, loading and failed",
    titleZh: "空态、加载与失败反馈",
    product: "Platform",
    productZh: "通用平台",
    blurb: "The three states a list has besides loaded, each with a way forward.",
    blurbZh: "数据列表除就绪态之外的三种核心状态，每种状态均内置明确的恢复或新建动作。",
    file: "result-states.tsx",
    uses: [
      { id: "empty-state", name: "EmptyState" },
      { id: "error-state", name: "ErrorState" },
      { id: "loading-state", name: "LoadingState" },
      { id: "skeleton", name: "Skeleton" },
      { id: "toggle-group", name: "ToggleGroup" },
      { id: "button", name: "Button" },
    ],
  },
  {
    id: "command-palette",
    title: "Command palette",
    titleZh: "全局命令面板",
    product: "Platform",
    productZh: "通用平台",
    blurb: "Grouped commands with shortcut hints; filtering and keyboard movement are built in.",
    blurbZh: "分组指令与快捷键角标提示，内置即时模糊过滤与全键盘方向键导航。",
    file: "command-palette.tsx",
    uses: [
      { id: "command", name: "Command" },
      { id: "kbd", name: "Kbd" },
    ],
  },
  {
    id: "toast-stack",
    title: "Toast stack",
    titleZh: "轻提示消息栈",
    product: "Platform",
    productZh: "通用平台",
    blurb: "Success, warning, error with an action, and a promise toast that settles in place.",
    blurbZh: "涵盖成功、警告、带撤销动作的错误提示，以及原地收敛状态的异步 Promise 提示。",
    file: "toast-stack.tsx",
    uses: [
      { id: "toaster", name: "toast" },
      { id: "button", name: "Button" },
    ],
  },
  {
    id: "table-toolbar",
    title: "Data table toolbar",
    titleZh: "数据表批量操作栏",
    product: "Platform",
    productZh: "通用平台",
    blurb:
      "Search and filter pills until a row is selected; then the toolbar becomes the bulk actions.",
    blurbZh: "常态展示搜索与状态筛选胶囊；勾选任意行后平滑切换为上下文批量操作栏。",
    file: "table-toolbar.tsx",
    uses: [
      { id: "input", name: "Input" },
      { id: "filter-pills", name: "FilterPills" },
      { id: "checkbox", name: "Checkbox" },
      { id: "table", name: "Table" },
      { id: "badge", name: "Badge" },
      { id: "button", name: "Button" },
    ],
  },
];
