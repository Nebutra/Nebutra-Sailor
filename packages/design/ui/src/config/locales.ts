import type { DayPickerLocale } from "react-day-picker/locale";
import { enUS as dayPickerEnUS } from "react-day-picker/locale/en-US";
import { zhCN as dayPickerZhCN } from "react-day-picker/locale/zh-CN";
import { DEFAULT_UI_LABELS, type UiLabels } from "./labels";

/**
 * A complete language for @nebutra/ui. `satisfies Locale` on a pack is the
 * type-level key check: a missing or extra label fails `tsc`.
 */
export interface Locale {
  /** BCP-47 tag handed to `Intl` wherever a component formats numbers, dates or sorts text. */
  code: string;
  /**
   * Month and weekday names, the first day of the week and the calendar's own accessible labels,
   * for Calendar and DatePicker. Any react-day-picker locale (`react-day-picker/locale`).
   */
  dateLocale: DayPickerLocale;
  /** Every string the components render on their own. */
  labels: UiLabels;
}

/** English (United States): the strings the components have always shown. */
export const enUS = {
  code: "en-US",
  dateLocale: dayPickerEnUS,
  labels: DEFAULT_UI_LABELS,
} satisfies Locale;

/** Simplified Chinese (China). */
export const zhCN = {
  code: "zh-CN",
  dateLocale: dayPickerZhCN,
  labels: {
    common: {
      close: "关闭",
      previousSlide: "上一张",
      nextSlide: "下一张",
      more: "更多",
      loadingAvatar: "正在加载头像",
      loading: "加载中",
    },
    colorPicker: {
      area: "饱和度与亮度",
      saturation: "饱和度",
      brightness: "亮度",
      hue: "色相",
      alpha: "不透明度",
      input: "颜色值",
      invalid: "不是有效的颜色",
      eyeDropper: "从屏幕取色",
      format: "颜色格式",
      swatches: "预设颜色",
      trigger: "选择颜色",
    },
    themeToggle: {
      light: "切换到浅色主题",
      dark: "切换到深色主题",
    },
    githubInlineDiff: {
      diff: "{fileName} 的差异",
      addComment: "添加行内评论",
      closeThread: "关闭讨论",
    },
    promptInput: {
      upload: "上传图片",
      search: "搜索",
      think: "深度思考",
      canvas: "画布",
      searchPlaceholder: "搜索网络…",
      thinkPlaceholder: "深入思考…",
      canvasPlaceholder: "在画布上创作…",
      stopGeneration: "停止生成",
      stopRecording: "停止录音",
      sendMessage: "发送消息",
      voiceMessage: "语音消息",
    },
    dataTable: {
      allFields: "全部字段",
      cellCopyError: "无法复制该单元格",
      cellCopySuccess: "已复制单元格",
      clearFilters: "清除筛选",
      clearSelection: "清除选择",
      columns: "列",
      columnSummary: "{count} 列",
      copyCellTooltip: "点击复制",
      copyError: "无法复制",
      copySuccess: "已复制",
      copyUnavailable: "剪贴板不可用",
      copyView: "复制视图",
      coreFields: "核心字段",
      filterPlaceholder: "筛选{title}…",
      multiCellCopySuccess: "已复制 {count} 个单元格",
      noMatches: "无匹配结果",
      pinLeft: "固定在左侧",
      pinRight: "固定在右侧",
      resizeColumn: "调整列宽",
      presets: "预设",
      selectAll: "全选",
      summary: "共 {total} 行，显示 {visible} 行",
      tip: "拖动选择单元格，然后复制",
      searchPlaceholder: "搜索…",
      noResults: "暂无结果",
    },
    pagination: {
      previous: "上一页",
      next: "下一页",
      navigation: "分页导航",
      goToPrevious: "前往上一页：{title}",
      goToNext: "前往下一页：{title}",
    },
    select: {
      placeholder: "请选择",
    },
    combobox: {
      placeholder: "请选择",
      searchPlaceholder: "搜索…",
      empty: "暂无结果",
      loading: "正在加载选项…",
    },
    multipleSelector: {
      clearAll: "全部清除",
      remove: "移除 {label}",
    },
    command: {
      dialogTitle: "命令菜单",
      resultsUpdated: "命令结果已更新。",
      results: "共 {count} 条命令结果。",
      resultsFor: "“{search}”共 {count} 条命令结果。",
    },
    input: {
      showPassword: "显示密码",
      hidePassword: "隐藏密码",
      clear: "清空输入",
    },
    numberField: {
      increase: "增加",
      decrease: "减少",
    },
    datePicker: {
      openCalendar: "打开日历",
    },
    alert: {
      dismiss: "关闭提示",
    },
    confirmDialog: {
      confirm: "确定",
      cancel: "取消",
    },
    copyButton: {
      copy: "复制",
      copied: "已复制",
      copiedToClipboard: "已复制到剪贴板",
      copyFailed: "复制失败，请选中文本后手动复制。",
      copyId: "复制 ID",
      idCopied: "已复制 ID",
      copyLink: "复制链接",
      linkCopied: "已复制链接",
      copyCode: "复制代码",
      codeCopied: "已复制代码",
    },
    codeBlock: {
      copy: "复制代码",
      switchLanguage: "切换语言，当前：{language}",
    },
    dropzone: {
      dropFiles: "将文件拖到此处，或点击选择文件",
      dropFile: "将文件拖到此处，或点击选择",
      progress: "上传进度",
      rejectedType: "{name} 不是支持的文件类型。",
      rejectedSize: "{name} 超过了 {size} 的大小限制。",
      rejectedCountOne: "{name} 未添加：最多只能添加 1 个文件。",
      rejectedCount: "{name} 未添加：最多只能添加 {count} 个文件。",
      selectedFile: "已选择 {name}。",
      selectedFiles: "已选择 {count} 个文件。",
    },
    toaster: {
      notifications: "通知",
      undo: "撤销",
    },
    breadcrumb: {
      navigation: "面包屑导航",
    },
    dataList: {
      errorTitle: "出错了",
      retry: "重试",
      emptyTitle: "暂无数据",
    },
    errorState: {
      title: "无法加载资源",
      retry: "重试",
    },
    showMore: {
      showMore: "显示更多",
      showCount: "再显示 {count} 项",
      showLess: "收起",
    },
    stepper: {
      previous: "上一步",
      next: "下一步",
      finish: "完成",
    },
    errorMessage: {
      requestId: "请求 ID",
    },
    slider: {
      value: "滑块数值",
    },
    appShell: {
      primaryNavigation: "主导航",
      collapseNavigation: "收起导航",
      openNavigationMenu: "打开导航菜单",
    },
    statusDot: {
      subject: "该部署",
      queued: "排队中",
      building: "构建中",
      ready: "已就绪",
      error: "出错",
      canceled: "已取消",
      deleted: "已删除",
      queuedTitle: "{subject}：排队中",
      buildingTitle: "{subject}：构建中",
      readyTitle: "{subject}：已就绪",
      errorTitle: "{subject}：出错",
      canceledTitle: "{subject}：已取消",
      deletedTitle: "{subject}：已删除",
    },
  },
} satisfies Locale;
