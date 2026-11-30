import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { resolveChartSource } from "./scripts/chart-source.mjs";

const source = resolveChartSource(fileURLToPath(new URL(".", import.meta.url)));

export default defineConfig({
  resolve: {
    alias: {
      "@kcq-test/browser-market": resolve(
        source,
        "packages/vue/src/features/market/impl/persisted-market-data-host.ts",
      ),
      "@363045841yyt/klinechart/agent": resolve(source, "packages/vue/dist/agent.js"),
      "@363045841yyt/klinechart": resolve(source, "packages/vue/dist/index.js"),
      "@363045841yyt/klinechart-agent-runtime/browser": resolve(
        source,
        "packages/agent-runtime/dist/browser.js",
      ),
      "@363045841yyt/klinechart-agent-runtime": resolve(
        source,
        "packages/agent-runtime/dist/index.js",
      ),
      "@363045841yyt/klinechart-script-chart": resolve(
        source,
        "packages/script-chart/dist/index.js",
      ),
      "@363045841yyt/klinechart-core/market-data/sources": resolve(
        source,
        "packages/core/dist/data/provider/impl/sources/index.js",
      ),
      "@363045841yyt/klinechart-core/market-data": resolve(
        source,
        "packages/core/dist/data/provider/index.js",
      ),
      "@363045841yyt/klinechart-core/persistence-scope": resolve(
        source,
        "packages/core/dist/foundation/persistence/persistence-scope.js",
      ),
      "@nebutra/auth/browser": fileURLToPath(
        new URL("../../packages/iam/auth/src/browser.ts", import.meta.url),
      ),
      "@363045841yyt/klinechart-core/config": resolve(
        source,
        "packages/core/dist/foundation/config/chartSettings.js",
      ),
      "@363045841yyt/klinechart-core": resolve(source, "packages/core/dist/index.js"),
    },
  },
  test: { include: ["apps/kcq/src/**/*.test.{ts,tsx}"] },
});
