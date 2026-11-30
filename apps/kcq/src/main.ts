import { brand } from "@nebutra/brand/metadata";
/** Verify identity before importing modules that create chart persistence. */

import { configureBrowserPersistenceScope } from "@363045841yyt/klinechart-core/persistence-scope";
import { createAuthCenterBrowserClient } from "@nebutra/auth/browser";
import { createApp, type App as VueApp } from "vue";
import "./styles.css";
import { renderBootError, syncBootRoute } from "./boot-shell";
import { APP_PATH, getKcqRoute } from "./main-route";
import { installPreloadRecovery } from "./preload-recovery";

installPreloadRecovery();
// nginx answers `/` with a redirect; this covers the dev server and stale cached shells.
if (getKcqRoute(window.location.pathname) === "root") {
  window.history.replaceState(null, "", APP_PATH + window.location.search + window.location.hash);
}
syncBootRoute(window.location.pathname);

const auth = createAuthCenterBrowserClient(`https://${brand.domains.auth}`);
async function boot() {
  const context = await auth.getContext();
  const workspace = context?.activeWorkspaceId;
  if (workspace && !context.workspaces.some((org) => org.id === workspace)) {
    throw new Error(`当前工作区已不可访问，请重新登录 ${brand.name}。`);
  }
  const scope = JSON.stringify([
    "nebutra-kcq",
    context?.user.id ?? "guest",
    workspace ?? "personal",
  ]);
  configureBrowserPersistenceScope(scope);
  let app: VueApp;
  if (getKcqRoute(window.location.pathname) === "profile") {
    const { initializeProfileTheme } = await import("./profile-theme");
    await initializeProfileTheme();
    const { default: Profile } = await import("./profile.vue");
    document.title = "个人资料 · KCQ";
    app = createApp(Profile, { context, auth });
  } else {
    const { createWorkbenchMarketHost } = await import("./market-connectors");
    const marketHost = createWorkbenchMarketHost(window.location.origin);
    const { createMarketConnections } = await import("./market-connections");
    const marketConnections = createMarketConnections(
      context,
      window.location.origin,
      marketHost.context.registry,
    );
    await marketConnections.initialize();
    const { default: Workbench } = await import("./workbench.vue");
    app = createApp(Workbench, { context, auth, scope, marketHost, marketConnections });
    app.onUnmount(() => marketHost.dispose());
  }
  app.mount("#app");
  let checking = false;
  async function revalidate() {
    if (document.visibilityState !== "visible" || checking) return;
    checking = true;
    try {
      const latest = await auth.getContext();
      if (
        latest?.user.id !== context?.user.id ||
        latest?.activeWorkspaceId !== context?.activeWorkspaceId ||
        (latest?.activeWorkspaceId &&
          !latest.workspaces.some((org) => org.id === latest.activeWorkspaceId))
      ) {
        app.unmount();
        window.location.reload();
      }
    } catch {
      app.unmount();
      showError(new Error("登录状态验证失败，请刷新后重试。"));
      window.clearInterval(timer);
      window.removeEventListener("focus", revalidate);
    } finally {
      checking = false;
    }
  }
  const timer = window.setInterval(revalidate, 60_000);
  window.addEventListener("focus", revalidate);
}
function showError(error: unknown) {
  const root = document.getElementById("app");
  if (!root) return;
  renderBootError(root, error, { onRetry: () => window.location.reload() });
}
void boot().catch(showError);
