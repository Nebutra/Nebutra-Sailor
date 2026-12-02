import path from "node:path";
import type { NextConfig } from "next";

const monorepoRoot = path.join(__dirname, "../..");
const uiSrc = path.join(monorepoRoot, "packages/design/ui/src");

const RUNTIME_READ_FILES = [
  // ui-source.ts, showcase-source.ts, api-docs.ts (sources + the ui tsconfig)
  "../../packages/design/ui/src/**/*",
  "../../packages/design/ui/tsconfig.json",
  // tokens/model.ts, tokens/pipeline.ts, motion/roles.ts
  "../../packages/design/design-tokens/tokens/**/*",
  "../../packages/design/design-tokens/style-dictionary.config.mjs",
  "../../packages/design/design-tokens/build/css/styles.generated.css",
  // tokens/theme-registry.ts, tokens/pipeline.ts
  "../../packages/design/tokens/styles.css",
  "../../packages/design/tokens/recipe.css",
  // brand-assets.ts
  "../../packages/design/brand/assets/logo/*.svg",
  // site-stats.ts workspacePackage() (develop page)
  "../../packages/design/*/package.json",
  "../../packages/ops/create-sailor/package.json",
  // showcase-source.ts readBlockSource; `*` stands in for the "(showcase)" group
  "./src/app/*/showcase/_blocks/**/*",
];

const nextConfig: NextConfig = {
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: { "/**/*": RUNTIME_READ_FILES },
  outputFileTracingExcludes: {
    "*": ["**/@swc/core/**", "**/@swc/core-*/**", "**/@esbuild/**", "**/esbuild/**"],
  },
  transpilePackages: [
    "@nebutra/health",
    "@nebutra/fonts",
    "@nebutra/theme",
    "@nebutra/ui",
    "@nebutra/tokens",
    "@nebutra/icons",
    "@nebutra/design-tokens",
  ],
  turbopack: { root: monorepoRoot },
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  async redirects() {
    return [
      { source: "/tokens/layers", destination: "/tokens", permanent: true },
      { source: "/tokens/switchability", destination: "/tokens", permanent: true },
      { source: "/tokens/traps", destination: "/tokens", permanent: true },
      { source: "/copywriting", destination: "/design", permanent: true },
      { source: "/adoption", destination: "/components", permanent: true },
    ];
  },
  experimental: {
    webpackBuildWorker: true,
    webpackMemoryOptimizations: true,
    optimizePackageImports: [
      "@nebutra/icons",
      "@nebutra/brand",
      "@nebutra/ui",
      "@nebutra/ui/primitives",
      "@nebutra/ui/components",
      "@nebutra/ui/layout",
      "@nebutra/ui/patterns",
      "@nebutra/ui/hooks",
    ],
  },
  webpack(config) {
    // Resolve @nebutra/ui barrel entrypoints directly to pure TypeScript source barrels
    // rather than pre-bundled monolithic tsup dist/*.js files so Webpack tree-shakes
    // heavy optional primitives (recharts, shiki, mermaid, three, antd) out of the root layout.
    config.resolve.alias = {
      ...config.resolve.alias,
      "@nebutra/ui$": path.join(uiSrc, "index.ts"),
      "@nebutra/ui/primitives$": path.join(uiSrc, "primitives/index.ts"),
      "@nebutra/ui/primitives/canonical$": path.join(uiSrc, "primitives/canonical.ts"),
      "@nebutra/ui/layout$": path.join(uiSrc, "layout/index.ts"),
      "@nebutra/ui/components$": path.join(uiSrc, "components/index.ts"),
      "@nebutra/ui/patterns$": path.join(uiSrc, "patterns/index.ts"),
      "@nebutra/ui/hooks$": path.join(uiSrc, "hooks/index.ts"),
    };
    return config;
  },
};

export default nextConfig;
