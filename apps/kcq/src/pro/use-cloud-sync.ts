import type { ChartController, DrawingObject, SymbolSpec } from "@363045841yyt/klinechart-core";
import { onBeforeUnmount, onMounted, type Ref, ref, shallowRef, watch } from "vue";
import {
  type CloudWatchlistEntry,
  type CloudWorkspaceSnapshot,
  DEFAULT_CLOUD_WATCHLIST,
  pullCloudWorkspace,
  pushCloudWorkspace,
  resolveOrCreateSyncKey,
  saveCustomSyncKey,
} from "./hub-client";

/**
 * 无感后台云同步：自动同步各品种画线与跨端工作区快照，不在看盘画面额外占位。
 */
export function useCloudSync(options: {
  controller: Readonly<Ref<ChartController | null>>;
  userId: () => string | null | undefined;
}) {
  const syncKey = ref(resolveOrCreateSyncKey(options.userId()));
  const cloudConnected = ref(false);
  const lastSyncedAt = ref<number | null>(null);
  const watchlist = shallowRef<CloudWatchlistEntry[]>([...DEFAULT_CLOUD_WATCHLIST]);
  const drawingsBySymbol = shallowRef<Record<string, ReadonlyArray<DrawingObject>>>({});
  const activeSymbol = ref("");

  let unsubController: Array<() => void> = [];
  let autoPushTimer: ReturnType<typeof setTimeout> | null = null;
  let applyingRemoteDrawings = false;

  function buildSnapshot(): CloudWorkspaceSnapshot {
    const ctrl = options.controller.value;
    const nextDrawingsMap = { ...drawingsBySymbol.value };
    const tabsSummary: Array<{
      id: string;
      symbol: string;
      source: string;
      exchange: string;
      period: string;
    }> = [];
    if (ctrl) {
      const spec: SymbolSpec | undefined = ctrl.symbols.peek()[0];
      if (spec?.instrument.symbol) {
        const userDrawings = ctrl.drawings.peek().filter((d) => !d.ownerId);
        nextDrawingsMap[spec.instrument.symbol] = userDrawings;
        tabsSummary.push({
          id: "active",
          symbol: spec.instrument.symbol,
          source: spec.instrument.source,
          exchange: spec.instrument.exchange,
          period: spec.period ?? "D",
        });
      }
    }
    drawingsBySymbol.value = nextDrawingsMap;
    return {
      updatedAt: Date.now(),
      watchlist: watchlist.value,
      drawingsBySymbol: nextDrawingsMap,
      tabs: tabsSummary,
    };
  }

  async function pushNow(): Promise<boolean> {
    const snap = buildSnapshot();
    const res = await pushCloudWorkspace(syncKey.value, snap);
    cloudConnected.value = res.cloudConnected;
    lastSyncedAt.value = res.updatedAt;
    return res.ok;
  }

  function scheduleDebouncedPush(): void {
    if (applyingRemoteDrawings) return;
    if (autoPushTimer) clearTimeout(autoPushTimer);
    autoPushTimer = setTimeout(() => {
      void pushNow();
    }, 1800);
  }

  function applySavedDrawings(ctrl: ChartController): void {
    const sym = ctrl.symbols.peek()[0]?.instrument.symbol;
    if (!sym) return;
    const saved = drawingsBySymbol.value[sym];
    if (saved && saved.length > 0 && ctrl.drawings.peek().length === 0) {
      applyingRemoteDrawings = true;
      try {
        ctrl.replaceDrawings(saved);
      } catch {
        // Ignore incompatible legacy drawing shape
      } finally {
        applyingRemoteDrawings = false;
      }
    }
  }

  async function pullByKey(targetKey: string): Promise<{ ok: boolean; error?: string }> {
    const trimmed = targetKey.trim();
    if (trimmed !== syncKey.value && !saveCustomSyncKey(trimmed)) {
      return { ok: false, error: "同步码需为 6–64 位字母、数字、下划线或连字符" };
    }
    syncKey.value = trimmed;
    const res = await pullCloudWorkspace(trimmed);
    cloudConnected.value = res.cloudConnected;
    if (!res.snapshot) {
      return { ok: true };
    }
    if (res.snapshot.watchlist && res.snapshot.watchlist.length > 0) {
      watchlist.value = [...res.snapshot.watchlist];
    }
    if (res.snapshot.drawingsBySymbol) {
      drawingsBySymbol.value = { ...res.snapshot.drawingsBySymbol };
    }
    lastSyncedAt.value = res.updatedAt;
    if (options.controller.value) {
      applySavedDrawings(options.controller.value);
    }
    return { ok: true };
  }

  watch(
    () => options.userId(),
    (uid) => {
      const resolved = resolveOrCreateSyncKey(uid);
      if (resolved !== syncKey.value) {
        void pullByKey(resolved);
      }
    },
  );

  watch(
    options.controller,
    (ctrl) => {
      unsubController.forEach((fn) => {
        fn();
      });
      unsubController = [];
      if (!ctrl) {
        activeSymbol.value = "";
        return;
      }
      const onSymbols = () => {
        activeSymbol.value = ctrl.symbols.peek()[0]?.instrument.symbol || "";
        applySavedDrawings(ctrl);
      };
      const onDrawings = () => {
        if (!applyingRemoteDrawings && ctrl.symbols.peek()[0]?.instrument.symbol) {
          scheduleDebouncedPush();
        }
      };
      onSymbols();
      unsubController = [ctrl.symbols.subscribe(onSymbols), ctrl.drawings.subscribe(onDrawings)];
    },
    { immediate: true },
  );

  onMounted(() => {
    void pullByKey(syncKey.value);
  });

  onBeforeUnmount(() => {
    unsubController.forEach((fn) => {
      fn();
    });
    if (autoPushTimer) clearTimeout(autoPushTimer);
  });

  return {
    syncKey,
    cloudConnected,
    lastSyncedAt,
    activeSymbol,
    pushNow,
    pullByKey,
  };
}
