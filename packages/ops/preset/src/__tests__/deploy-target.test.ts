import { describe, expect, it } from "vitest";
import {
  DEPLOYABLE_SERVICES,
  deployTargetEnvKey,
  getDefaultDeployTargets,
  resolveDeployTarget,
  resolveDeployTargets,
  TARGETS_BY_SURFACE,
} from "../deploy-target";

describe("deploy-target selector", () => {
  it("defaults the production topology to Fly Machines for frontends and Cloudflare Workers for gateway", () => {
    expect(resolveDeployTarget("web", {})).toBe("fly");
    expect(resolveDeployTarget("landing", {})).toBe("fly");
    expect(resolveDeployTarget("design", {})).toBe("fly");
    expect(resolveDeployTarget("studio", {})).toBe("fly");
    expect(resolveDeployTarget("idp", {})).toBe("fly");
    expect(resolveDeployTarget("auth", {})).toBe("fly");
    expect(resolveDeployTarget("kcq", {})).toBe("fly");
    expect(resolveDeployTarget("kcq-docs", {})).toBe("fly");
    expect(resolveDeployTarget("gateway", {})).toBe("cloudflare-workers");
    expect(resolveDeployTarget("python-ai", {})).toBe("fly");
  });

  it("treats the admin control plane as a frontend that ships as a Fly Machine", () => {
    expect(resolveDeployTarget("admin", {})).toBe("fly");
    expect(resolveDeployTarget("admin", { DEPLOY_TARGET_ADMIN: "standalone" })).toBe("standalone");
    expect(() => resolveDeployTarget("admin", { DEPLOY_TARGET_ADMIN: "ecs-docker" })).toThrow(
      /not allowed/,
    );
  });

  it("keeps packages and retired services out of the deployment surface", () => {
    expect(() => resolveDeployTarget("@nebutra/db", {})).toThrow(/Unknown deploy service/);
    expect(() => resolveDeployTarget("packages/platform/db", {})).toThrow(/Unknown deploy service/);
    expect(() => resolveDeployTarget("design-docs", {})).toThrow(/Unknown deploy service/);
  });

  it("honors explicit overrides only when allowed for the service surface", () => {
    expect(resolveDeployTarget("web", { DEPLOY_TARGET_WEB: "standalone" })).toBe("standalone");
    expect(resolveDeployTarget("web", { DEPLOY_TARGET_WEB: "cloudflare-pages" })).toBe(
      "cloudflare-pages",
    );
    expect(resolveDeployTarget("web", { DEPLOY_TARGET_WEB: "railway" })).toBe("railway");
    expect(resolveDeployTarget("web", { DEPLOY_TARGET_WEB: "fly" })).toBe("fly");
    expect(resolveDeployTarget("forge", { DEPLOY_TARGET_FORGE: "fly" })).toBe("fly");
    expect(resolveDeployTarget("design", { DEPLOY_TARGET_DESIGN: "fly" })).toBe("fly");
    expect(resolveDeployTarget("kcq-docs", { DEPLOY_TARGET_KCQ_DOCS: "cloudflare-workers" })).toBe(
      "cloudflare-workers",
    );
    // sailor-docs moved off Fly to Cloudflare Workers 2026-09-29 — a frontend
    // service, so it needed cloudflare-workers added to that surface's
    // allowed targets.
    expect(
      resolveDeployTarget("sailor-docs", { DEPLOY_TARGET_SAILOR_DOCS: "cloudflare-workers" }),
    ).toBe("cloudflare-workers");
    expect(resolveDeployTarget("gateway", { DEPLOY_TARGET_GATEWAY: "ecs-docker" })).toBe(
      "ecs-docker",
    );
    expect(resolveDeployTarget("gateway", { DEPLOY_TARGET_GATEWAY: "railway" })).toBe("railway");
    expect(resolveDeployTarget("gateway", { DEPLOY_TARGET_GATEWAY: "k8s" })).toBe("k8s");
    expect(resolveDeployTarget("gateway", { DEPLOY_TARGET_GATEWAY: "gcp" })).toBe("gcp");

    expect(() => resolveDeployTarget("web", { DEPLOY_TARGET_WEB: "k8s" })).toThrow(/not allowed/);
    expect(() => resolveDeployTarget("design", { DEPLOY_TARGET_DESIGN: "ecs-docker" })).toThrow(
      /not allowed/,
    );
  });

  it("exposes canonical service, target, and env-key contracts", () => {
    expect(DEPLOYABLE_SERVICES).toEqual([
      "web",
      "landing",
      "auth",
      "idp",
      "admin",
      "design",
      "studio",
      "sailor-docs",
      "router",
      "forge",
      "kcq",
      "kcq-docs",
      "gateway",
      "python-ai",
    ]);
    expect(TARGETS_BY_SURFACE.frontend).toEqual([
      "vercel",
      "standalone",
      "cloudflare-pages",
      "cloudflare-workers",
      "railway",
      "fly",
    ]);
    expect(TARGETS_BY_SURFACE.edgeGateway).toEqual([
      "cloudflare-workers",
      "vercel-functions",
      "ecs-docker",
      "k8s",
      "aws",
      "gcp",
      "railway",
      "fly",
    ]);
    expect(TARGETS_BY_SURFACE.originBackend).toEqual([
      "ecs-docker",
      "k8s",
      "aws",
      "gcp",
      "railway",
      "fly",
    ]);
    expect(deployTargetEnvKey("landing")).toBe("DEPLOY_TARGET_LANDING");
    expect(deployTargetEnvKey("design")).toBe("DEPLOY_TARGET_DESIGN");
    expect(deployTargetEnvKey("kcq-docs")).toBe("DEPLOY_TARGET_KCQ_DOCS");
    expect(deployTargetEnvKey("admin")).toBe("DEPLOY_TARGET_ADMIN");
    expect(deployTargetEnvKey("sailor-docs")).toBe("DEPLOY_TARGET_SAILOR_DOCS");
  });

  it("resolves a complete target map for every deployable service", () => {
    expect(resolveDeployTargets({})).toEqual(getDefaultDeployTargets());
    expect(resolveDeployTargets({ DEPLOY_TARGET_WEB: "standalone" })).toMatchObject({
      web: "standalone",
      design: "fly",
      gateway: "cloudflare-workers",
    });
  });
});
