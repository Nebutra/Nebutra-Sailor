import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brand } from "../../../packages/design/brand/src/metadata";
import {
  getBrandOrigin,
  getBrandPublicUrls,
} from "../../../packages/design/brand/src/metadata-helpers";
import { DEFAULT_BRAND } from "../../../scripts/brand-types";

/**
 * Contract lock for carina.nebutra.com — static Astro docs with no parallel
 * `api.carina.*` origin. Fly was retired on 2026-11-30; container/nginx config
 * lives under `infra/carina/` and ECS rsync stays available as rollback.
 */
describe("carina domain closure", () => {
  it("brand SSOT carries carina.nebutra.com", () => {
    expect(DEFAULT_BRAND.domains.carina).toBe("carina.nebutra.com");
    expect(brand.domains.carina).toBe("carina.nebutra.com");
    expect(getBrandOrigin("carina")).toBe("https://carina.nebutra.com");
    expect(getBrandPublicUrls().carinaUrl).toBe("https://carina.nebutra.com");
  });

  it("topology does not list carina as an ECS surface", () => {
    const raw = readFileSync("infra/ops/dns/topology.defaults.yaml", "utf-8");
    const ecsLine = raw.split("\n").find((l) => l.startsWith("ecs_surfaces:"));
    expect(ecsLine ?? "").not.toMatch(/carina/);
    expect(raw).toMatch(/^\s*carina,/m);
  });

  it("DOMAINS.md documents Carina docs and forbids a parallel api.carina.* origin", () => {
    const domains = readFileSync("docs/DOMAINS.md", "utf-8");
    expect(domains).toContain("carina.nebutra.com");
    expect(domains).toMatch(/api\.carina\.\*/);
    expect(domains).toContain("Nebutra/carina");
    expect(domains).toContain("infra/carina/");
  });

  it("keeps static nginx under infra/carina/ and ECS rollback files intact while retiring Fly", () => {
    const carinaConf = join(process.cwd(), "infra/carina/carina.nginx.conf");
    const carinaDocker = join(process.cwd(), "infra/carina/Dockerfile");
    const ecsConf = join(process.cwd(), "infra/runtime/nginx/conf.d/carina.nebutra.com.conf");
    const ecsScript = join(process.cwd(), "infra/ops/scripts/deploy-carina-docs-ecs.sh");
    const ecsWf = join(process.cwd(), ".github/workflows/deploy-carina-ecs.yml");

    expect(existsSync(carinaConf), carinaConf).toBe(true);
    expect(existsSync(carinaDocker), carinaDocker).toBe(true);
    expect(existsSync(ecsConf), ecsConf).toBe(true);
    expect(existsSync(ecsScript), ecsScript).toBe(true);
    expect(existsSync(ecsWf), ecsWf).toBe(true);
    expect(existsSync(join(process.cwd(), "infra/fly/carina.toml"))).toBe(false);
    expect(existsSync(join(process.cwd(), ".github/workflows/deploy-carina-fly.yml"))).toBe(false);

    const nginxBody = readFileSync(carinaConf, "utf-8");
    expect(nginxBody).toContain("listen 8080");
    expect(nginxBody).not.toMatch(/return 301 https:\/\/nebutra\.com/);

    const ecsDeploy = readFileSync(ecsWf, "utf-8");
    expect(ecsDeploy).toContain("rollback-carina-ecs");
  });
});
