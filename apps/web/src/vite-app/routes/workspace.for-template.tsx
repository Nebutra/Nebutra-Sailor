import { createRoute, Navigate } from "@tanstack/react-router";
import { rootRoute } from "./__root";

// Where external auth returns to: the production Workspace Overview at `/`.
export const workspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/workspace",
  component: () => <Navigate to="/" replace />,
});
