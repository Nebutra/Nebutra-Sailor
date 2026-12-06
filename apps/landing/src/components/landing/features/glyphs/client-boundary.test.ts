import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const glyphDir = path.join(process.cwd(), "src/components/landing/features/glyphs");
const integrationsGlyphModules = [
  "cache-glyph",
  "email-glyph",
  "event-bus-glyph",
  "notifications-glyph",
  "onboarding-glyph",
  "queue-glyph",
  "search-glyph",
  "sms-glyph",
  "uploads-glyph",
  "webhooks-glyph",
] as const;

describe("subpackage glyph client boundary", () => {
  it("keeps every registered glyph as a Client Component", () => {
    for (const moduleName of integrationsGlyphModules) {
      const source = readFileSync(path.join(glyphDir, `${moduleName}.tsx`), "utf8").trimStart();

      expect(source.startsWith('"use client";'), moduleName).toBe(true);
    }
  });
});
