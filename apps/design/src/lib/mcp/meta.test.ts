import { brand } from "@nebutra/brand/metadata";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { SITE_ORIGIN } from "@/lib/site";
import { MCP_PATH, MCP_URL, PROMPTS, RESOURCES, SERVER_NAME } from "./meta";

describe("endpoint", () => {
  it("is composed from the site origin, not typed", () => {
    expect(MCP_PATH).toBe("/mcp");
    expect(MCP_URL).toBe(`${SITE_ORIGIN}/mcp`);
  });

  it("names the server after the brand", () => {
    expect(SERVER_NAME).toBe(`${brand.name.toLowerCase()}-design`);
    // Client configs use the name as a key and a TOML table name.
    expect(SERVER_NAME).toMatch(/^[a-z0-9-]+$/u);
  });
});

describe("resources", () => {
  it("has one fixed resource and one template, each with a mime type", () => {
    expect(RESOURCES.llms.uri).toBe("design://llms.txt");
    expect(RESOURCES.llms.mimeType).toBe("text/plain");
    expect(RESOURCES.component.uri).toBe("design://components/{slug}");
    expect(RESOURCES.component.mimeType).toBe("text/markdown");
  });
});

describe("prompts", () => {
  it("bounds every argument", () => {
    for (const prompt of PROMPTS) {
      for (const [name, schema] of Object.entries(prompt.args)) {
        const json = z.toJSONSchema(schema) as { maxLength?: number; description?: string };
        expect(json.maxLength, `${prompt.name}.${name}`).toBeGreaterThan(0);
        expect(json.description, `${prompt.name}.${name}`).toBeTruthy();
      }
    }
  });
});
