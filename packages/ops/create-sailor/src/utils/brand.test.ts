import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { updateComplianceDocs, updatePackageScopes } from "../../../../../scripts/brand-apply";
import { buildBrandConfig, defaultBrandAnswers } from "../../../../../scripts/brand-types";
import { applyScaffoldBrand, brandNameFromProject, PENDING_BRAND_FILE } from "./brand";
import { applyComplianceTemplates } from "./compliance";

describe("brandNameFromProject", () => {
  it("title-cases package-style names", () => {
    expect(brandNameFromProject("acme-rocket")).toBe("Acme Rocket");
    expect(brandNameFromProject("my_app")).toBe("My App");
    expect(brandNameFromProject("my.cool.app")).toBe("My Cool App");
  });

  it("drops an npm scope and keeps inner capitals", () => {
    expect(brandNameFromProject("@acme/rocket")).toBe("Rocket");
    expect(brandNameFromProject("myApp")).toBe("MyApp");
  });

  it("cases known acronyms", () => {
    expect(brandNameFromProject("ai-studio")).toBe("AI Studio");
    expect(brandNameFromProject("hr-saas")).toBe("HR SaaS");
  });

  it("never returns an empty name", () => {
    expect(brandNameFromProject("---")).toBe("My App");
  });
});

describe("applyScaffoldBrand", () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  it("leaves the name for the first pnpm dev when the pipeline cannot run", () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "sailor-brand-"));
    const result = applyScaffoldBrand(dir, "Acme Rocket", "definitely-not-a-package-manager");
    expect(result.applied).toBe(false);
    const pending = JSON.parse(fs.readFileSync(path.join(dir, PENDING_BRAND_FILE), "utf8"));
    expect(pending).toEqual({ name: "Acme Rocket" });
  });
});

describe("brand scripts integration (scopes, compliance sync, defaultBrandAnswers)", () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  it("defaultBrandAnswers omits dead web3/ecommerce/recsys feature flags", () => {
    const answers = defaultBrandAnswers("Acme Rocket");
    expect("features" in answers).toBe(false);
  });

  it("updatePackageScopes rewrites @nebutra across categorized packages, legacy packages, apps, backends, and root", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "sailor-brand-scopes-"));
    dir = root;
    const writeManifest = (rel: string, pkgName: string) => {
      const full = path.join(root, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(
        full,
        JSON.stringify({
          name: pkgName,
          dependencies: { "@nebutra/ui": "workspace:*" },
        }),
      );
    };

    writeManifest("package.json", "acme-monorepo");
    writeManifest("packages/design/ui/package.json", "@nebutra/ui");
    writeManifest("packages/legacy-utils/package.json", "@nebutra/legacy-utils");
    writeManifest("apps/web/package.json", "@nebutra/web");
    writeManifest("backends/gateway/package.json", "@nebutra/gateway");

    const config = buildBrandConfig(defaultBrandAnswers("Acme", { packageScope: "@acme" }));
    updatePackageScopes(config, dir);

    for (const rel of [
      "package.json",
      "packages/design/ui/package.json",
      "packages/legacy-utils/package.json",
      "apps/web/package.json",
      "backends/gateway/package.json",
    ]) {
      const content = fs.readFileSync(path.join(dir, rel), "utf8");
      expect(content, `${rel} should use @acme`).toContain("@acme/ui");
      expect(content, `${rel} should have no @nebutra`).not.toContain("@nebutra/");
    }
  });

  it("updateComplianceDocs syncs company name and email in scaffolded compliance MDX files", async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "sailor-brand-compliance-"));
    fs.mkdirSync(path.join(dir, "apps", "web"), { recursive: true });

    await applyComplianceTemplates(dir, "hybrid", { projectName: "my-app" });

    const config = buildBrandConfig(
      defaultBrandAnswers("Starlight", {
        companyName: "Starlight Labs Inc.",
        email: "legal@starlight.ai",
      }),
    );
    updateComplianceDocs(config, dir);

    const privacy = fs.readFileSync(
      path.join(dir, "apps", "web", "src", "app", "[locale]", "privacy", "page.mdx"),
      "utf8",
    );
    expect(privacy).toContain("Starlight Labs Inc.");
    expect(privacy).toContain("legal@starlight.ai");
    expect(privacy).not.toContain("My App");
    expect(privacy).not.toContain("hello@my-app.com");
  });
});
