import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { applyComplianceTemplates } from "./compliance";

describe("applyComplianceTemplates", () => {
  let targetDir: string | undefined;

  afterEach(() => {
    if (targetDir) {
      fs.rmSync(targetDir, { force: true, recursive: true });
      targetDir = undefined;
    }
  });

  it("generates a concise cookie banner template", async () => {
    targetDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-sailor-compliance-"));
    fs.mkdirSync(path.join(targetDir, "apps", "web"), { recursive: true });

    await applyComplianceTemplates(targetDir, "global");

    const bannerPath = path.join(
      targetDir,
      "apps",
      "web",
      "src",
      "components",
      "compliance",
      "CookieBanner.tsx",
    );
    const source = fs.readFileSync(bannerPath, "utf8");

    expect(source).toContain("Your Privacy Choices");
    expect(source).toContain("Only Necessary");
    expect(source).toContain("Accept All");
    expect(source).not.toContain("Optional Cookies");
    expect(source).not.toContain("Manage Choices");
    expect(source).not.toContain('role="switch"');
    expect(source).not.toContain("cookie-preferences");
    expect(source).not.toContain("CategoryRow");
    expect(source).not.toContain("grid gap-3 md:grid-cols-2");
  });

  it("ships the mainland pieces in every scaffold, switched at runtime by NEBUTRA_LOCALE", async () => {
    targetDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-sailor-compliance-"));
    fs.mkdirSync(path.join(targetDir, "apps", "web"), { recursive: true });
    fs.writeFileSync(path.join(targetDir, ".env.example"), "# example\n");

    await applyComplianceTemplates(targetDir, "hybrid");

    const dir = path.join(targetDir, "apps", "web", "src", "components", "compliance");
    const footer = fs.readFileSync(path.join(dir, "Footer.tsx"), "utf8");
    expect(footer).toContain('import { isChinaRegion } from "@nebutra/china-compliance"');
    expect(footer).toContain(": isChinaRegion()");

    const aigc = fs.readFileSync(path.join(dir, "AigcDisclaimer.tsx"), "utf8");
    expect(aigc).toContain("if (!always && !isChinaRegion()) return null;");

    const icp = fs.readFileSync(path.join(dir, "IcpFooter.tsx"), "utf8");
    expect(icp).toContain("process.env.NEXT_PUBLIC_ICP_NUMBER");

    const envExample = fs.readFileSync(path.join(targetDir, ".env.example"), "utf8");
    expect(envExample).toContain("NEXT_PUBLIC_ICP_NUMBER=");
    expect(envExample).not.toContain("NEXT_PUBLIC_ICP_BEIAN=");
  });

  it("interpolates all policy placeholders from projectName and leaves zero raw mustache tokens", async () => {
    targetDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-sailor-compliance-vars-"));
    fs.mkdirSync(path.join(targetDir, "apps", "web"), { recursive: true });

    await applyComplianceTemplates(targetDir, "hybrid", { projectName: "acme-rocket" });

    const localeDir = path.join(targetDir, "apps", "web", "src", "app", "[locale]");
    const pages = [
      "privacy/page.mdx",
      "terms/page.mdx",
      "aigc-disclosure/page.mdx",
      "cross-border-data/page.mdx",
      "pii-collection/page.mdx",
    ];

    for (const rel of pages) {
      const content = fs.readFileSync(path.join(localeDir, rel), "utf8");
      expect(content, `${rel} must not contain raw {{...}} tokens`).not.toMatch(
        /\{\{[A-Z0-9_]+\}\}/,
      );
    }

    const privacy = fs.readFileSync(path.join(localeDir, "privacy/page.mdx"), "utf8");
    expect(privacy).toContain("Acme Rocket");
    expect(privacy).toContain("hello@acme-rocket.com");

    const terms = fs.readFileSync(path.join(localeDir, "terms/page.mdx"), "utf8");
    expect(terms).toContain("Acme Rocket");
    expect(terms).toContain("jurisdiction of incorporation");

    const aigc = fs.readFileSync(path.join(localeDir, "aigc-disclosure/page.mdx"), "utf8");
    expect(aigc).toContain("Pending CAC filing");
    expect(aigc).toContain("hello@acme-rocket.com");
  });
});
