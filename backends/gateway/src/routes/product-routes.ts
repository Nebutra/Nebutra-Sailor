/**
 * Product-line routes — Nebutra's own products, mounted on the gateway.
 *
 * The template strips each of these route directories (.templateignore) and
 * `pnpm template:build` puts `product-routes.for-template.ts` in place of this
 * file, so the scaffold's gateway compiles without them. Add a product's
 * routes here, never directly in app.ts.
 */
import type { OpenAPIHono } from "@hono/zod-openapi";
import { platformSupplyRoutes } from "./admin/platform-supply.js";
import { agentRuntimeRoutes } from "./agent-runtime/index.js";
import { kcqAiRoutes } from "./kcq/ai.js";
import { kcqRoutes } from "./kcq/index.js";
import { startupOsRoutes } from "./startup-os/index.js";

export function mountProductRoutes(app: OpenAPIHono): void {
  app.route("/api/v1/kcq", kcqRoutes);
  // Separate prefix: kcqRoutes' workspace middleware must not run on the AI surface.
  app.route("/api/v1/kcq-ai", kcqAiRoutes);
  app.route("/api/v1/agent-runtime", agentRuntimeRoutes);
  app.route("/api/v1/startup-os", startupOsRoutes);

  // Platform control plane's browser-facing CLIProxyAPI console proxy, for
  // apps/web's /admin/platform (Nebutra's own staff console, stripped from the
  // template with the rest of admin-platform). Gated by Cloudflare Access +
  // PlatformStaff, not X-Admin-Key — a browser tab cannot hold that key.
  // app.ts calls mountProductRoutes() before it mounts adminRoutes on
  // /api/v1/admin, and this must stay that way: adminRoutes' "*" X-Admin-Key
  // guard would otherwise also run in front of this path. See
  // docs/architecture/2026-09-29-admin-into-web.md.
  app.route("/api/v1/admin/platform/supply", platformSupplyRoutes);
}
