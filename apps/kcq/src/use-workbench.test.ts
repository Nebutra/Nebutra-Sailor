// @vitest-environment jsdom
import type { ChartController } from "@363045841yyt/klinechart-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h } from "vue";
import { useWorkbench, type WorkbenchProps } from "./use-workbench";

const mocks = vi.hoisted(() => ({
  track: vi.fn(),
  restoreTabs: vi.fn(async () => undefined),
  disposeTabs: vi.fn(async () => undefined),
}));
vi.mock("@363045841yyt/klinechart", async () => {
  const { computed, ref } = await import("vue");
  return {
    useWorkspaceTabs: () => ({
      tabs: computed(() => [{ id: "default", spec: null }]),
      activeTabId: computed(() => "default"),
      ready: ref(true),
      restore: mocks.restoreTabs,
      createTab: vi.fn(async () => undefined),
      activate: vi.fn(async () => undefined),
      removeTab: vi.fn(async () => undefined),
      moveTab: vi.fn(async () => undefined),
      setSpec: vi.fn(async () => undefined),
      dispose: mocks.disposeTabs,
    }),
  };
});
vi.mock("./activation", () => ({
  createActivationAnalytics: () => ({
    track: mocks.track,
    getConsent: () => false,
    setConsent: () => true,
  }),
}));
vi.mock("./workbench-agent", () => ({
  configureWorkbenchAgent: vi.fn(),
}));

function signal<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    peek: () => value,
    set: (next: T) => {
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    listeners,
  };
}
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
describe("workbench activation lifecycle", () => {
  it("tracks loaded charts once, retries through the public API and releases subscriptions", () => {
    vi.stubGlobal("__KCQ_CHART_REVISION__", "source-revision");
    const data = signal<unknown[]>([]);
    const symbols = signal([{ instrument: { symbol: "BTCUSDT" } }]);
    const dataLoading = signal(false);
    const dataError = signal<string | null>(null);
    const setPrimaryMarket = vi.fn().mockResolvedValue(undefined);
    let workbench!: ReturnType<typeof useWorkbench>;
    const app = createApp({
      setup: function WorkbenchHarness() {
        workbench = useWorkbench({ context: null } as WorkbenchProps);
        return () => h("div");
      },
    });
    const host = document.createElement("div");
    app.mount(host);
    workbench.onControllerReady({
      data,
      symbols,
      dataLoading,
      dataError,
      theme: signal("dark"),
      agent: {},
      setPrimaryMarket,
    } as unknown as ChartController);
    expect(workbench.hasSelection.value).toBe(true);
    workbench.retryChart();
    expect(setPrimaryMarket).toHaveBeenCalledWith(symbols.peek()[0]);
    dataLoading.set(true);
    workbench.retryChart();
    expect(setPrimaryMarket).toHaveBeenCalledOnce();
    data.set([{}]);
    data.set([{}, {}]);
    expect(
      mocks.track.mock.calls.filter(([event]) => event.action === "chart_loaded"),
    ).toHaveLength(1);
    workbench.openHelp("feedback");
    expect(workbench.help.value).toBe("feedback");
    expect(mocks.track).toHaveBeenCalledWith({ action: "feedback_opened" });
    app.unmount();
    expect(data.listeners.size).toBe(0);
    expect(symbols.listeners.size).toBe(0);
    expect(mocks.restoreTabs).toHaveBeenCalledWith([{ id: "default", spec: null }]);
    expect(mocks.disposeTabs).toHaveBeenCalledOnce();
  });
});
