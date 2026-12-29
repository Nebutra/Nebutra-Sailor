import { brand } from "@nebutra/brand/metadata";
/** Account/workspace actions are separate from chart presentation. */

import { type PersistedMarketDataHost, useWorkspaceTabs } from "@363045841yyt/klinechart";
import { type ChartController, generateUUID } from "@363045841yyt/klinechart-core";
import {
  type BrowserAuthContext,
  buildAuthCenterSignInUrl,
  type createAuthCenterBrowserClient,
} from "@nebutra/auth/browser";
import { computed, onBeforeUnmount, onMounted, shallowRef } from "vue";
import { createActivationAnalytics } from "./activation";
import { APP_PATH } from "./main-route";
import type { MarketConnections } from "./market-connections";
import { initialChartThemeSetting } from "./profile-theme";
import { createQuickStart, MARKET_SHORTCUTS, type SuperchartOpenOptions } from "./quick-start";
import { configureWorkbenchAgent } from "./workbench-agent";
import type { HelpSection } from "./workbench-support";

export interface WorkbenchProps {
  context: BrowserAuthContext | null;
  auth: ReturnType<typeof createAuthCenterBrowserClient>;
  scope: string;
  marketConnections: MarketConnections;
  marketHost: PersistedMarketDataHost;
}
export function useWorkbench(props: WorkbenchProps) {
  const busy = shallowRef(false);
  const error = shallowRef("");
  const controller = shallowRef<ChartController | null>(null);
  const hasData = shallowRef(false);
  const everHadData = shallowRef(false);
  const controllersWithData = new WeakSet<ChartController>();
  const dataLoading = shallowRef(false);
  const dataError = shallowRef<string | null>(null);
  const hasSelection = shallowRef(false);
  const chartReady = shallowRef(false);
  const help = shallowRef<HelpSection | null>(null);
  const helpReturnFocus = shallowRef<HTMLElement | null>(null);
  const chartTheme = shallowRef<"light" | "dark">(
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
  const initialChartSettings = { theme: initialChartThemeSetting() } as const;
  const supportViewport = shallowRef<"compact" | "wide">(
    window.innerWidth < 880 ? "compact" : "wide",
  );
  const analytics = createActivationAnalytics({
    storage: {
      getItem: (key) => window.localStorage.getItem(key),
      setItem: (key, value) => window.localStorage.setItem(key, value),
    },
    doNotTrack: () =>
      navigator.doNotTrack === "1" ||
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true,
    config: import.meta.env.VITE_PUBLIC_POSTHOG_KEY
      ? {
          posthog: {
            apiKey: import.meta.env.VITE_PUBLIC_POSTHOG_KEY,
            host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST ?? `https://${brand.domains.analytics}`,
          },
        }
      : {},
  });
  const analyticsConsent = shallowRef(analytics.getConsent());
  const quickStart = createQuickStart({
    getController: () => controller.value,
    getProvider: (id) => props.marketHost.context.registry.get(id),
    track: analytics.track,
  });
  let chartLoaded = false;
  const preparingTab = shallowRef(false);
  let initialDeepLink: SuperchartOpenOptions | null = null;
  try {
    const params = new URLSearchParams(window.location.search);
    const symbolParam = params.get("symbol");
    if (symbolParam) {
      preparingTab.value = params.get("tab") === "new";
      const indRaw = params.get("indicators");
      const hlineRaw = params.get("hline");
      initialDeepLink = {
        symbol: symbolParam,
        source: params.get("source") ?? undefined,
        exchange: params.get("exchange") ?? undefined,
        period: params.get("period") ?? undefined,
        indicators: indRaw ? indRaw.split(",").filter(Boolean) : undefined,
        hlines: hlineRaw
          ? hlineRaw
              .split(",")
              .map((v) => Number(v))
              .filter((v) => Number.isFinite(v) && v > 0)
          : undefined,
        gotoDate: params.get("goto") ?? undefined,
        forceReplace: Boolean(indRaw || hlineRaw || params.get("goto")),
      };
    }
    const initialSection = params.get("section");
    if (
      initialSection === "guide" ||
      initialSection === "feedback" ||
      initialSection === "sync" ||
      initialSection === "mcp"
    ) {
      help.value = initialSection;
    }
    if (symbolParam || initialSection) {
      for (const key of [
        "symbol",
        "source",
        "exchange",
        "period",
        "indicators",
        "hline",
        "goto",
        "section",
      ]) {
        params.delete(key);
      }
      if (preparingTab.value) params.delete("tab");
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${query ? `?${query}` : ""}`,
      );
    }
  } catch {
    preparingTab.value = false;
    initialDeepLink = null;
  }
  const diagnostics = computed(() => ({
    chartRevision: __KCQ_CHART_REVISION__,
    theme: chartTheme.value,
    viewport: supportViewport.value,
  }));
  function openHelp(section: HelpSection, returnFocus?: HTMLElement) {
    supportViewport.value = window.innerWidth < 880 ? "compact" : "wide";
    helpReturnFocus.value = returnFocus ?? null;
    analyticsConsent.value = analytics.getConsent();
    help.value = section;
    if (section === "guide" || section === "feedback") {
      void analytics.track({ action: section === "guide" ? "guide_opened" : "feedback_opened" });
    }
  }
  function setAnalyticsConsent(enabled: boolean) {
    const saved = analytics.setConsent(enabled);
    analyticsConsent.value = analytics.getConsent();
    return saved;
  }
  function retryChart() {
    const chart = controller.value;
    const spec = chart?.symbols.peek()[0];
    if (chart && spec && !dataLoading.value) {
      void chart.setPrimaryMarket(spec).catch(() => {
        error.value = "行情暂不可用，请重试。";
      });
    }
  }
  let unsubscribeData: (() => void)[] = [];
  const workspace = props.context?.activeWorkspaceId ?? "personal";
  const workspaceTabs = useWorkspaceTabs(props.scope || "guest");
  configureWorkbenchAgent(props.scope, workspace);
  function onWorkbenchError(cause: unknown) {
    error.value = cause instanceof Error ? cause.message : "图表服务无法启动。";
  }
  const signInUrl = buildAuthCenterSignInUrl(window.location.origin + APP_PATH, {
    NEXT_PUBLIC_AUTH_URL: `https://${brand.domains.auth}`,
  });
  async function switchWorkspace(id: string | null) {
    if (busy.value || id === (props.context?.activeWorkspaceId ?? null)) return;
    busy.value = true;
    quickStart.cancel();
    error.value = "";
    try {
      await props.auth.selectWorkspace(id);
      window.location.reload();
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : "工作区切换失败，请重试。";
      busy.value = false;
    }
  }
  async function signOut() {
    busy.value = true;
    quickStart.cancel();
    error.value = "";
    try {
      await props.auth.signOut();
      window.location.reload();
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : "退出失败，请重试。";
      busy.value = false;
    }
  }
  function onControllerReady(value: ChartController) {
    quickStart.cancel();
    unsubscribeData.forEach((unsubscribe) => {
      unsubscribe();
    });
    controller.value = value;
    chartReady.value = true;
    everHadData.value = controllersWithData.has(value) || value.data.peek().length > 0;
    const updateDataState = () => {
      hasData.value = value.data.peek().length > 0;
      hasSelection.value = value.symbols
        .peek()
        .some((spec) => Boolean(spec.instrument.symbol.trim()));
      if (hasData.value) {
        controllersWithData.add(value);
        everHadData.value = true;
      } else if (!hasSelection.value) {
        controllersWithData.delete(value);
        everHadData.value = false;
      }
      if (hasSelection.value && (quickStart.loading.value || quickStart.error.value))
        quickStart.cancel();
      dataLoading.value = value.dataLoading.peek();
      dataError.value = value.dataError.peek();
      if (hasData.value && !chartLoaded) {
        chartLoaded = true;
        void analytics.track({ action: "chart_loaded" });
      }
    };
    updateDataState();
    if (initialDeepLink && (initialDeepLink.forceReplace || !hasSelection.value)) {
      const targetLink = initialDeepLink;
      initialDeepLink = null;
      void quickStart.openSuperchart(targetLink);
    }
    unsubscribeData = [value.data, value.dataLoading, value.dataError, value.symbols].map(
      (signal) => signal.subscribe(updateDataState),
    );
    onThemeChange(value.theme.peek());
  }
  function onThemeChange(theme: "light" | "dark") {
    chartTheme.value = theme;
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }
  /** 在挂载图表之前隔离示例。首次访问直接使用初始标签，已有工作区则保留原布局。 */
  async function restoreWorkspace() {
    const initialId = preparingTab.value ? generateUUID() : "default";
    try {
      await workspaceTabs.restore([{ id: initialId, spec: null }]);
      if (preparingTab.value && workspaceTabs.activeTabId.value !== initialId) {
        await workspaceTabs.createTab();
      }
    } catch (cause) {
      // 建标签失败时仍可使用已有工作区，但不能把链接应用到原图。
      initialDeepLink = null;
      onWorkbenchError(cause);
    } finally {
      preparingTab.value = false;
    }
  }

  onMounted(() => {
    void analytics.track({ action: "workbench_opened" });
    void restoreWorkspace();
  });
  onBeforeUnmount(() => {
    quickStart.cancel();
    controller.value = null;
    unsubscribeData.forEach((unsubscribe) => {
      unsubscribe();
    });
    void workspaceTabs.dispose();
  });
  return {
    busy,
    tabs: computed(() => workspaceTabs.tabs.value),
    activeTabId: computed(() => workspaceTabs.activeTabId.value),
    tabsReady: computed(() => workspaceTabs.ready.value && !preparingTab.value),
    createTab: workspaceTabs.createTab,
    activateTab: workspaceTabs.activate,
    closeTab: workspaceTabs.removeTab,
    reorderTab: workspaceTabs.moveTab,
    setTabPresentation: workspaceTabs.present,
    chartTheme,
    hasData,
    everHadData,
    showEmptySurface: computed(
      () =>
        !hasData.value &&
        (!everHadData.value ||
          !hasSelection.value ||
          Boolean(dataError.value || quickStart.error.value)),
    ),
    dataLoading,
    dataError,
    hasSelection,
    chartReady,
    initialChartSettings,
    quickStart,
    shortcuts: MARKET_SHORTCUTS,
    retryChart,
    help,
    helpReturnFocus,
    openHelp,
    analyticsConsent,
    setAnalyticsConsent,
    diagnostics,
    error,
    onWorkbenchError,
    signInUrl,
    switchWorkspace,
    signOut,
    activeController: controller,
    onControllerReady,
    onThemeChange,
  };
}
