<!-- Host navigation shares the canonical multi-tab workspace bar; each tab owns an isolated chart workbench. -->
<script setup lang="ts">
import {
  AlertNotificationStack,
  createSymbolLogoDirectory,
  IconCalendar,
  provideBrowserAppRuntime,
  provideWorkspaceAppearance,
  type SidePanelDefinition,
  SYMBOL_LOGO_DIRECTORY_KEY,
  WorkspaceContent,
  WorkspaceTabBar,
} from "@363045841yyt/klinechart";
import { computed, markRaw, onMounted, provide } from "vue";
import EmptySurface from "./empty-surface.vue";
import HeaderSurface from "./header-surface.vue";
import HelpSurface from "./help-surface.vue";
import CloudAlertsTab from "./pro/cloud-alerts-tab.vue";
import FinancialCalendarPanel from "./pro/financial-calendar-panel.vue";
import { useCloudSync } from "./pro/use-cloud-sync";
import { scheduleScreenshotFont } from "./screenshot-font";
import SourceConnectionsSurface from "./source-connections-surface.vue";
import { useWorkbench, type WorkbenchProps } from "./use-workbench";
import { resolveHostedSymbolLogoBase, wrapHostedMarketFetch } from "./v1-wire-bridge";

const CalendarRailIcon = markRaw(IconCalendar as SidePanelDefinition["icon"]);

const EXTRA_SIDE_PANELS: ReadonlyArray<SidePanelDefinition> = [
  { id: "calendar", label: "财经日历", icon: CalendarRailIcon },
];

const props = defineProps<WorkbenchProps>();
const {
  connections,
  canManage,
  busy: connectionBusy,
  error: connectionError,
  save: saveConnection,
  remove: removeConnection,
  test: testConnection,
  initialize: refreshConnections,
} = props.marketConnections;
const {
  busy,
  tabs,
  activeTabId,
  tabsReady,
  createTab,
  activateTab,
  closeTab,
  reorderTab,
  setTabPresentation,
  chartTheme,
  error,
  onWorkbenchError,
  showEmptySurface,
  dataLoading,
  dataError,
  hasSelection,
  chartReady,
  initialChartSettings,
  quickStart,
  shortcuts,
  retryChart,
  help,
  helpReturnFocus,
  openHelp,
  analyticsConsent,
  setAnalyticsConsent,
  diagnostics,
  signInUrl,
  switchWorkspace,
  signOut,
  activeController,
  onControllerReady,
  onThemeChange,
} = useWorkbench(props);
const { loading: shortcutLoading, error: shortcutError } = quickStart;

const cloudSync = useCloudSync({
  controller: activeController,
  userId: () => props.context?.user?.id,
});

provideWorkspaceAppearance(initialChartSettings.theme);
const runtimeAlerts = provideBrowserAppRuntime(props.marketHost.context, true, onWorkbenchError);
const alerts = computed(() => runtimeAlerts.value);
let logoStorage: Storage | null = null;
try {
  logoStorage = window.sessionStorage;
} catch {
  logoStorage = null;
}
provide(
  SYMBOL_LOGO_DIRECTORY_KEY,
  createSymbolLogoDirectory({
    fetchImpl: wrapHostedMarketFetch(window.fetch.bind(window), window.location.origin),
    storage: logoStorage,
    resolveScannerBase: () => resolveHostedSymbolLogoBase(props.marketHost.context),
  }),
);
onMounted(() => scheduleScreenshotFont());
</script>
<template>
  <div class="workbench" :data-theme="chartTheme" :aria-busy="busy">
    <div v-if="error" role="alert" class="notice">{{ error }}</div>
    <WorkspaceTabBar
      v-if="tabsReady"
      :workspace-id="scope"
      :tabs="tabs"
      :active-tab-id="activeTabId"
      accent="var(--klc-color-ui-accent)"
      @activate="activateTab"
      @create="createTab"
      @close="closeTab"
      @reorder="reorderTab"
    >
      <template #application-menu>
        <HeaderSurface
          :context="context"
          :busy="busy"
          :sign-in-url="signInUrl"
          :on-switch="switchWorkspace"
          :on-sign-out="signOut"
          :on-help="openHelp"
        />
      </template>
    </WorkspaceTabBar>
    <main class="chart-area" :inert="busy || undefined" aria-label="图表与 Agent 工作台">
      <WorkspaceContent
        v-if="tabsReady"
        :tabs="tabs"
        :active-tab-id="activeTabId"
        :workbench="{ chart: { settings: initialChartSettings }, extraPanels: EXTRA_SIDE_PANELS }"
        @presentation-change="setTabPresentation"
        @active-controller="onControllerReady"
        @theme-change="onThemeChange"
        @error="onWorkbenchError"
      >
        <template #source-management>
          <SourceConnectionsSurface
            :signed-in="Boolean(context)"
            :sign-in-url="signInUrl"
            :connections="connections"
            :can-manage="canManage"
            :busy="connectionBusy"
            :error="connectionError"
            :on-save="saveConnection"
            :on-remove="removeConnection"
            :on-test="testConnection"
            :on-retry="refreshConnections"
          />
        </template>
        <template #cloud-alerts="{ controller }">
          <CloudAlertsTab :controller="controller" :sync-key="cloudSync.syncKey.value" />
        </template>
        <template #extra-panel="{ id }">
          <FinancialCalendarPanel
            v-if="id === 'calendar'"
            :on-open-superchart="quickStart.openSuperchart"
          />
        </template>
        <template #chart-overlay="{ active }">
          <EmptySurface
            v-if="active && showEmptySurface"
            :data-loading="dataLoading"
            :shortcut-loading="shortcutLoading"
            :data-error="dataError"
            :shortcut-error="shortcutError"
            :chart-ready="chartReady"
            :has-selection="hasSelection"
            :shortcuts="shortcuts"
            :on-select="quickStart.select"
            :on-cancel="quickStart.cancel"
            :on-retry="retryChart"
            :on-help="(target) => openHelp('guide', target)"
          />
        </template>
      </WorkspaceContent>
      <AlertNotificationStack v-if="alerts" :alerts="alerts" />
    </main>
    <HelpSurface
      :section="help"
      :return-focus="helpReturnFocus"
      :signed-in="Boolean(context)"
      :sign-in-url="signInUrl"
      :analytics-consent="analyticsConsent"
      :diagnostics="diagnostics"
      :sync-key="cloudSync.syncKey.value"
      :cloud-connected="cloudSync.cloudConnected.value"
      :active-symbol="cloudSync.activeSymbol.value"
      :on-push-cloud="cloudSync.pushNow"
      :on-pull-cloud="cloudSync.pullByKey"
      :on-close="() => (help = null)"
      :on-consent-change="setAnalyticsConsent"
    />
  </div>
</template>
