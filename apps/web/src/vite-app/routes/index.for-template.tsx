import { useAuthContext } from "@nebutra/auth/react/context";
import { createRoute, Navigate } from "@tanstack/react-router";
import { isLocalPreview } from "@/vite-app/preview-capabilities";
import { rootRoute } from "./__root";
import { WorkspaceOverview } from "./workspace-overview";

/**
 * A fresh scaffold opens directly on its production-ready Workspace Overview
 * when signed in. During local `pnpm dev` preview, signed-out first-run
 * visitors land on `/welcome` so they can inspect capabilities or sign in with
 * the seeded demo account in one click.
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
