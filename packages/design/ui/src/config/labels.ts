/**
 * Every string @nebutra/ui renders on its own, with the English defaults.
 *
 * A shared component cannot own a product's message catalog, so it used to
 * take a `labels` prop per component and fall back to English — and almost no
 * caller passed one, so a Japanese page got an English colour picker. The
 * contract has four layers, later wins:
 *
 *   DEFAULT_UI_LABELS (English, here; the `enUS` pack)
 *   ← <ConfigProvider locale={zhCN}>   a whole locale pack
 *   ← <ConfigProvider labels={…}>      the app's catalog, any subset
 *     (<UiLabelsProvider labels={…}> is the same thing)
 *   ← a component's own prop             one-off overrides
 *
 * The 34-language catalog lives in packages/platform/i18n/ui-labels/<locale>.json,
 * loaded with `loadUiLabels(locale)` from @nebutra/i18n/ui-labels and filled by
 * the translation workflow. Its en.json must equal DEFAULT_UI_LABELS — the
 * architecture tests compare them — so this file stays the English source.
 *
 * Pure data and types: no React, so a server module (and the architecture
 * tests) can import it without a client boundary.
 *
 * Templates use ICU-style `{name}` placeholders; format with `formatLabel`.
 */

export interface ColorPickerLabels {
  area: string;
  saturation: string;
  brightness: string;
  hue: string;
  alpha: string;
  input: string;
  invalid: string;
  eyeDropper: string;
  format: string;
  swatches: string;
  trigger: string;
}

export interface ThemeToggleLabels {
  /** Announced while the control is in dark mode. */
  light: string;
  /** Announced while the control is in light mode. */
  dark: string;
}

export interface GithubInlineDiffLabels {
  /** `{fileName}` = the diffed file. A function override is still accepted. */
  diff: string | ((fileName: string) => string);
  addComment: string;
  closeThread: string;
}

/** Every visible and accessible string the prompt box renders. */
export interface PromptInputBoxLabels {
  upload: string;
  search: string;
  think: string;
  canvas: string;
  searchPlaceholder: string;
  thinkPlaceholder: string;
  canvasPlaceholder: string;
  stopGeneration: string;
  stopRecording: string;
  sendMessage: string;
  voiceMessage: string;
}

export interface DataTableLabels {
  allFields: string;
  cellCopyError: string;
  cellCopySuccess: string;
  clearFilters: string;
  clearSelection: string;
  columns: string;
  /** `{count}` = visible column count. */
  columnSummary: string;
  copyCellTooltip: string;
  copyError: string;
  copySuccess: string;
  copyUnavailable: string;
  copyView: string;
  coreFields: string;
  /** `{title}` = the filter's column title. */
  filterPlaceholder: string;
  /** `{count}` = copied cell count. */
  multiCellCopySuccess: string;
  noMatches: string;
  pinLeft: string;
  pinRight: string;
  resizeColumn: string;
  presets: string;
  selectAll: string;
  /** `{visible}` / `{total}` = row counts. */
  summary: string;
  tip: string;
  searchPlaceholder: string;
  noResults: string;
}

/** Strings several primitives share. */
export interface CommonLabels {
  close: string;
  previousSlide: string;
  nextSlide: string;
  more: string;
  loadingAvatar: string;
  /** Spinner and LoadingState status when no message is given. */
  loading: string;
}

export interface PaginationLabels {
  previous: string;
  next: string;
  /** The landmark's name. */
  navigation: string;
  /** `{title}` = the previous page's title. */
  goToPrevious: string;
  /** `{title}` = the next page's title. */
  goToNext: string;
}

export interface SelectLabels {
  placeholder: string;
}

export interface ComboboxLabels {
  placeholder: string;
  searchPlaceholder: string;
  empty: string;
  loading: string;
}

export interface MultipleSelectorLabels {
  clearAll: string;
  /** `{label}` = the option being removed. */
  remove: string;
}

export interface CommandLabels {
  /** Visually hidden title of `CommandDialog`. */
  dialogTitle: string;
  /** Announced when the result count is unknown. */
  resultsUpdated: string;
  /** `{count}` = results while the search is empty. */
  results: string;
  /** `{count}` = results, `{search}` = the query. */
  resultsFor: string;
}

export interface InputLabels {
  showPassword: string;
  hidePassword: string;
  clear: string;
}

export interface NumberFieldLabels {
  increase: string;
  decrease: string;
}

export interface DatePickerLabels {
  openCalendar: string;
}

export interface AlertLabels {
  dismiss: string;
}

export interface ConfirmDialogLabels {
  confirm: string;
  cancel: string;
}

export interface CopyButtonLabels {
  copy: string;
  copied: string;
  /** The toast after a successful copy. */
  copiedToClipboard: string;
  copyFailed: string;
  /** `CopyIdButton`'s tooltip and toast. */
  copyId: string;
  idCopied: string;
  /** `CopyLinkButton`'s tooltip and toast. */
  copyLink: string;
  linkCopied: string;
  /** `CopyCodeButton`'s tooltip and toast. */
  copyCode: string;
  codeCopied: string;
}

export interface CodeBlockLabels {
  copy: string;
  /** `{language}` = the language shown now. */
  switchLanguage: string;
}

export interface DropzoneLabels {
  dropFiles: string;
  dropFile: string;
  progress: string;
  /** `{name}` = the file. */
  rejectedType: string;
  /** `{name}` = the file, `{size}` = the limit, e.g. "2 MB". */
  rejectedSize: string;
  /** `{name}` = the file, when at most one file is allowed. */
  rejectedCountOne: string;
  /** `{name}` = the file, `{count}` = the most files allowed. */
  rejectedCount: string;
  /** `{name}` = the file. */
  selectedFile: string;
  /** `{count}` = files selected. */
  selectedFiles: string;
}

export interface ToasterLabels {
  /** The toast region's name. */
  notifications: string;
  undo: string;
}

export interface BreadcrumbLabels {
  /** The landmark's name. */
  navigation: string;
}

export interface DataListLabels {
  errorTitle: string;
  retry: string;
  emptyTitle: string;
}

export interface ErrorStateLabels {
  title: string;
  retry: string;
}

export interface ShowMoreLabels {
  showMore: string;
  /** `{count}` = hidden items. */
  showCount: string;
  showLess: string;
}

export interface StepperLabels {
  previous: string;
  next: string;
  finish: string;
}

export interface ErrorMessageLabels {
  requestId: string;
}

export interface SliderLabels {
  /** The range input's name when the caller gives it none. */
  value: string;
}

export interface AppShellLabels {
  primaryNavigation: string;
  collapseNavigation: string;
  openNavigationMenu: string;
}

/** StatusDot's state names and the sentence it reads out and shows on hover. */
export interface StatusDotLabels {
  /** Who the sentence is about when the caller passes no `titlePrefix`. */
  subject: string;
  queued: string;
  building: string;
  ready: string;
  error: string;
  canceled: string;
  deleted: string;
  /** `{subject}` = `titlePrefix`, else `subject`; likewise for every `*Title` below. */
  queuedTitle: string;
  buildingTitle: string;
  readyTitle: string;
  errorTitle: string;
  canceledTitle: string;
  deletedTitle: string;
}

export interface UiLabels {
  common: CommonLabels;
  colorPicker: ColorPickerLabels;
  themeToggle: ThemeToggleLabels;
  githubInlineDiff: GithubInlineDiffLabels;
  promptInput: PromptInputBoxLabels;
  dataTable: DataTableLabels;
  pagination: PaginationLabels;
  select: SelectLabels;
  combobox: ComboboxLabels;
  multipleSelector: MultipleSelectorLabels;
  command: CommandLabels;
  input: InputLabels;
  numberField: NumberFieldLabels;
  datePicker: DatePickerLabels;
  alert: AlertLabels;
  confirmDialog: ConfirmDialogLabels;
  copyButton: CopyButtonLabels;
  codeBlock: CodeBlockLabels;
  dropzone: DropzoneLabels;
  toaster: ToasterLabels;
  breadcrumb: BreadcrumbLabels;
  dataList: DataListLabels;
  errorState: ErrorStateLabels;
  showMore: ShowMoreLabels;
  stepper: StepperLabels;
  errorMessage: ErrorMessageLabels;
  slider: SliderLabels;
  appShell: AppShellLabels;
  statusDot: StatusDotLabels;
}

/** What a catalog supplies: any subset of any section, all strings. */
export type UiLabelMessages = {
  [K in keyof UiLabels]?: Partial<Record<keyof UiLabels[K], string>>;
};

export const DEFAULT_UI_LABELS = {
  common: {
    close: "Close",
    previousSlide: "Previous slide",
    nextSlide: "Next slide",
    more: "More",
    loadingAvatar: "Loading avatar",
    loading: "Loading",
  },
  colorPicker: {
    area: "Saturation and brightness",
    saturation: "Saturation",
    brightness: "Brightness",
    hue: "Hue",
    alpha: "Opacity",
    input: "Colour value",
    invalid: "Not a valid colour",
    eyeDropper: "Pick a colour from the screen",
    format: "Colour format",
    swatches: "Preset colours",
    trigger: "Pick a colour",
  },
  themeToggle: {
    light: "Switch to light theme",
    dark: "Switch to dark theme",
  },
  githubInlineDiff: {
    diff: "Diff of {fileName}",
    addComment: "Add inline comment",
    closeThread: "Close thread",
  },
  promptInput: {
    upload: "Upload image",
    search: "Search",
    think: "Think",
    canvas: "Canvas",
    searchPlaceholder: "Search the web...",
    thinkPlaceholder: "Think deeply...",
    canvasPlaceholder: "Create on canvas...",
    stopGeneration: "Stop generation",
    stopRecording: "Stop recording",
    sendMessage: "Send message",
    voiceMessage: "Voice message",
  },
  dataTable: {
    allFields: "All fields",
    cellCopyError: "Couldn't copy the cell",
    cellCopySuccess: "Cell copied",
    clearFilters: "Clear filters",
    clearSelection: "Clear selection",
    columns: "Columns",
    columnSummary: "{count} columns",
    copyCellTooltip: "Click to copy",
    copyError: "Couldn't copy",
    copySuccess: "Copied",
    copyUnavailable: "Clipboard unavailable",
    copyView: "Copy view",
    coreFields: "Core fields",
    filterPlaceholder: "Filter {title}…",
    multiCellCopySuccess: "Copied {count} cells",
    noMatches: "No matches",
    pinLeft: "Pin left",
    pinRight: "Pin right",
    resizeColumn: "Resize column",
    presets: "Presets",
    selectAll: "Select all",
    summary: "{visible} of {total} rows",
    tip: "Drag across cells to select, then copy",
    searchPlaceholder: "Search...",
    noResults: "No results found.",
  },
  pagination: {
    previous: "Previous",
    next: "Next",
    navigation: "Page navigation",
    goToPrevious: "Go to previous page: {title}",
    goToNext: "Go to next page: {title}",
  },
  select: {
    placeholder: "Select…",
  },
  combobox: {
    placeholder: "Select...",
    searchPlaceholder: "Search...",
    empty: "No results found.",
    loading: "Loading options...",
  },
  multipleSelector: {
    clearAll: "Clear all",
    remove: "Remove {label}",
  },
  command: {
    dialogTitle: "Command menu",
    resultsUpdated: "Command results updated.",
    results: "{count} command results available.",
    resultsFor: "{count} command results available for {search}.",
  },
  input: {
    showPassword: "Show password",
    hidePassword: "Hide password",
    clear: "Clear input",
  },
  numberField: {
    increase: "Increase",
    decrease: "Decrease",
  },
  datePicker: {
    openCalendar: "Open calendar",
  },
  alert: {
    dismiss: "Dismiss",
  },
  confirmDialog: {
    confirm: "Confirm",
    cancel: "Cancel",
  },
  copyButton: {
    copy: "Copy",
    copied: "Copied",
    copiedToClipboard: "Copied to clipboard",
    copyFailed: "Couldn't copy. Select the text and copy it manually.",
    copyId: "Copy ID",
    idCopied: "ID copied",
    copyLink: "Copy link",
    linkCopied: "Link copied",
    copyCode: "Copy code",
    codeCopied: "Code copied",
  },
  codeBlock: {
    copy: "Copy code",
    switchLanguage: "Switch language, current: {language}",
  },
  dropzone: {
    dropFiles: "Drop files here or browse",
    dropFile: "Drop a file here or browse",
    progress: "Upload progress",
    rejectedType: "{name} is not an accepted file type.",
    rejectedSize: "{name} is larger than {size}.",
    rejectedCountOne: "{name} was not added: at most 1 file.",
    rejectedCount: "{name} was not added: at most {count} files.",
    selectedFile: "{name} selected.",
    selectedFiles: "{count} files selected.",
  },
  toaster: {
    notifications: "Notifications",
    undo: "Undo",
  },
  breadcrumb: {
    navigation: "breadcrumb",
  },
  dataList: {
    errorTitle: "Something went wrong",
    retry: "Try again",
    emptyTitle: "Nothing here",
  },
  errorState: {
    title: "Couldn’t Load Resource",
    retry: "Try Again",
  },
  showMore: {
    showMore: "Show More",
    showCount: "Show {count} More",
    showLess: "Show Less",
  },
  stepper: {
    previous: "Previous",
    next: "Next",
    finish: "Finish",
  },
  errorMessage: {
    requestId: "Request ID",
  },
  slider: {
    value: "Slider value",
  },
  appShell: {
    primaryNavigation: "Primary",
    collapseNavigation: "Collapse navigation",
    openNavigationMenu: "Open navigation menu",
  },
  statusDot: {
    subject: "This deployment",
    queued: "Queued",
    building: "Building",
    ready: "Ready",
    error: "Error",
    canceled: "Canceled",
    deleted: "Deleted",
    queuedTitle: "{subject} is queued.",
    buildingTitle: "{subject} is building.",
    readyTitle: "{subject} is ready.",
    errorTitle: "{subject} had an error.",
    canceledTitle: "{subject} was canceled.",
    deletedTitle: "{subject} was deleted.",
  },
} as const satisfies UiLabels;

/** `formatLabel("{visible} of {total}", { visible: 3, total: 9 })` */
export function formatLabel(
  template: string,
  values: Record<string, string | number> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}
