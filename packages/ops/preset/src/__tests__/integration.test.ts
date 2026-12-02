import { describe, expect, it } from "vitest";
import { defineConfig, getActiveApps, getFeatureEnvVars, resolveConfig } from "../index";

describe("config → theme integration", () => {
  it("default config resolves to a valid theme", () => {
    const validThemes = [
      "factory",
      "linear",
      "gsap",
      "raycast",
      "vercel",
      "vanta",
      "stripe",
      "notion",
      "custom",
    ];
    const resolved = resolveConfig(defineConfig({}));
    expect(validThemes).toContain(resolved.theme);
  });

  it("full end-to-end: config → resolve → env vars", () => {
    const config = defineConfig({
      apps: { blog: false },
      features: { newsletter: false },
      theme: "factory",
      locales: ["en", "zh"],
    });
    const resolved = resolveConfig(config);
    const envVars = getFeatureEnvVars(resolved);
    const activeApps = getActiveApps(resolved);

    // Theme
    expect(envVars.NEBUTRA_THEME).toBe("factory");

    // Apps
    expect(activeApps).toContain("web");
    expect(activeApps).toContain("landing");
    expect(activeApps).not.toContain("blog");

    // Features
    expect(envVars.FEATURE_FLAG_AI).toBe("true");
    expect(envVars.FEATURE_FLAG_BILLING).toBe("true");
    expect(envVars.FEATURE_FLAG_NEWSLETTER).toBe("false");

    // Locales
    expect(envVars.NEBUTRA_LOCALES).toBe("en,zh");

    // Deploy targets
    expect(envVars.DEPLOY_TARGET_WEB).toBe("fly");
    expect(envVars.DEPLOY_TARGET_DESIGN).toBe("fly");
    expect(envVars.DEPLOY_TARGET_GATEWAY).toBe("cloudflare-workers");
  });

  it("user overrides merge correctly on top of defaults", () => {
    const config = defineConfig({
      apps: { web: false },
      features: { ai: false },
      theme: "vanta",
    });
    const resolved = resolveConfig(config);

    // Default (unchanged): landing=true
    expect(resolved.apps.landing).toBe(true);
    // Override: web=false
    expect(resolved.apps.web).toBe(false);
    // Override: ai=false
    expect(resolved.features.ai).toBe(false);
    // Override: theme=vanta
    expect(resolved.theme).toBe("vanta");
  });

  it("preserves provider-switchable deploy target overrides through config to env vars", () => {
    const config = defineConfig({
      deployTargets: {
        gateway: "k8s",
        "sailor-docs": "cloudflare-workers",
      },
    });
    const resolved = resolveConfig(config);
    const envVars = getFeatureEnvVars(resolved);

    expect(resolved.deployTargets.gateway).toBe("k8s");
    expect(resolved.deployTargets["sailor-docs"]).toBe("cloudflare-workers");
    expect(resolved.deployTargets.web).toBe("fly");
    expect(envVars.DEPLOY_TARGET_GATEWAY).toBe("k8s");
    expect(envVars.DEPLOY_TARGET_SAILOR_DOCS).toBe("cloudflare-workers");
  });
});
