import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { brandFacts, DEV_ORIGIN, pluginManifest } from "./manifest.mjs";

describe("pluginManifest", () => {
  const manifest = pluginManifest({ name: "Acme", designOrigin: "https://design.example.com" });

  it("is a Figma design plugin with dynamic page access", () => {
    expect(manifest).toMatchObject({
      name: "Acme Variables",
      api: "1.0.0",
      editorType: ["figma"],
      documentAccess: "dynamic-page",
      main: "code.js",
      ui: "ui.html",
    });
  });

  it("reaches only the design site, and localhost while developing", () => {
    expect(manifest.networkAccess).toEqual({
      allowedDomains: ["https://design.example.com"],
      devAllowedDomains: [DEV_ORIGIN],
      reasoning: expect.stringContaining("token export"),
    });
  });
});

describe("brandFacts", () => {
  it("takes the name and the design origin from @nebutra/brand", async () => {
    const facts = await brandFacts();
    expect(facts.name.length).toBeGreaterThan(0);
    expect(facts.designOrigin).toMatch(/^https:\/\/[a-z0-9.-]+$/);
  });
});

describe("DEV_ORIGIN", () => {
  it("is the port the design site's dev server listens on", () => {
    const site = JSON.parse(
      readFileSync(new URL("../../design/package.json", import.meta.url), "utf8"),
    );
    const port = new URL(DEV_ORIGIN).port;
    expect(site.scripts.dev).toContain(`--port ${port}`);
  });
});
