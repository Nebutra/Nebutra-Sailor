import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const featureHeroSource = readFileSync(
  path.join(process.cwd(), "src/components/landing/features/FeatureHero.tsx"),
  "utf8",
);

describe("FeatureHero visual governance", () => {
  it("stays free of viewport-overflowing w-screen layers and neon AuroraBackground blobs", () => {
    expect(featureHeroSource).not.toContain("<AuroraBackground");
    expect(featureHeroSource).not.toContain("w-screen");
  });
});
