import { useAuthContext } from "@nebutra/auth/react/context";
import { createRoute, Navigate } from "@tanstack/react-router";
import { isLocalPreview } from "@/vite-app/preview-capabilities";
import { rootRoute } from "./__root";
import { WorkspaceOverview } from "./workspace-overview";

/**
 * Signed-in home opens on the generic Workspace Overview.
 * During local `pnpm dev` preview, signed-out first-run visitors land on `/welcome`.
 */
function IndexRoute() {
  const { isSignedIn } = useAuthContext();
  if (!isSignedIn && isLocalPreview()) {
    return <Navigate to="/welcome" replace />;
  }
  return <WorkspaceOverview />;
}

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: IndexRoute,
});
