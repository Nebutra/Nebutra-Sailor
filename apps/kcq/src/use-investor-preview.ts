/** 访客工作台复用正式行情源，主题跟随外层页面，卸载时释放行情订阅。 */
import { provideBrowserAppRuntime, provideWorkspaceAppearance } from "@363045841yyt/klinechart";
import type { ChartController } from "@363045841yyt/klinechart-core";
import { useMutationObserver } from "@vueuse/core";
import { onUnmounted, shallowRef } from "vue";
import { createWorkbenchMarketHost } from "./market-connectors";
import { applyThemeMode, type ThemeMode } from "./public/theme";

const symbol = "601360";

/** 预览只允许同源嵌入。直接打开时使用浏览器自己的主题。 */
export function useInvestorPreview() {
  const host = createWorkbenchMarketHost(window.location.origin);
  const page = window.frameElement?.ownerDocument.documentElement;
  const readMode = (): ThemeMode => {
    if (page) return page.dataset.theme === "light" ? "light" : "dark";
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  };
  const settings = { theme: readMode() };
  const appearance = provideWorkspaceAppearance(settings.theme);
  let chart: ChartController | undefined;

  // 初始化和公开页切换颜色时同步，不因切换主题而重新加载行情或丢失用户画线。
  function syncTheme() {
    const theme = readMode();
    if (appearance.mode.value !== theme) appearance.setMode(theme);
    applyThemeMode(document.documentElement, theme);
    chart?.setTheme(theme);
  }

  syncTheme();
  if (page)
    useMutationObserver(page, syncTheme, { attributes: true, attributeFilter: ["data-theme"] });
  provideBrowserAppRuntime(host.context, false, (error) => console.error("KCQ preview", error));
  const failed = shallowRef(false);
  let request: AbortController | undefined;

  // GOTDX 通过代码检索目录，再按完整的交易所品种 ID 确认结果。
  async function retry() {
    if (!chart) return;
    const controller = chart;
    request?.abort();
    const pending = new AbortController();
    request = pending;
    failed.value = false;
    try {
      const instrument = await host.context.resolveInstrument(
        "gotdx",
        `gotdx:stock:1:${symbol}`,
        pending.signal,
        symbol,
      );
      if (
        pending.signal.aborted ||
        controller.symbols.peek().some((spec) => spec.instrument.symbol)
      )
        return;
      await controller.setPrimaryMarket({ instrument, period: "D", adjust: "qfq" });
    } catch (error) {
      if (pending.signal.aborted) return;
      failed.value = true;
      console.error("KCQ preview", error);
    }
  }

  onUnmounted(() => {
    request?.abort();
    host.dispose();
  });

  return {
    retry,
    failed,
    settings,
    onReady(controller: ChartController) {
      chart = controller;
      syncTheme();
      void retry();
    },
  };
}
