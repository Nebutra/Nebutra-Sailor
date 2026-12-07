import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Standalone is for ECS/PM2 only. Vercel builds without output:"standalone".
// Standalone is the only shape that ships (Fly Machines, ECS rollback). The
// Vercel opt-out was retired with the Vercel deploy surface on 2026-09-22;
// NEXT_OUTPUT=standalone stays honoured for callers that set it explicitly.
const useStandalone = process.env.NEXT_OUTPUT !== "vercel";

const nextConfig: NextConfig = {
  ...(useStandalone ? { output: "standalone" as const } : {}),
  // Hard-correct: md-to-pdf dynamically imports Playwright. Keep it external so
  // the Node runtime can resolve the package from standalone node_modules
  // (and so browser binaries are installable next to the release).
  serverExternalPackages: ["playwright", "playwright-core", "sharp"],
  transpilePackages: [
    "@nebutra/health",
    "@nebutra/fonts",
    "@nebutra/auth",
    "@nebutra/billing",
    "@nebutra/brand",
    "@nebutra/ui",
    "@nebutra/tokens",
    "@nebutra/icons",
    "@nebutra/forge-runtime",
    "@nebutra/prepaid-wallet",
    "@nebutra/i18n",
  ],
  experimental: {
    // No source maps for the server bundle — Turbopack emits them, webpack
    // does not, and nobody chose them. Measured on sailor-docs: 138 MB of maps
    // against 50 MB of server JS. They only symbolicate server stack traces and
    // never reach a browser. See apps/sailor-docs/next.config.ts.
    serverSourceMaps: false,
    optimizePackageImports: ["@nebutra/ui", "@nebutra/ui/primitives", "@nebutra/icons"],
  },
  async redirects() {
    return [
      { source: "/t/2fa", destination: "/t/totp", permanent: true },
      { source: "/t/2fa-totp", destination: "/t/totp", permanent: true },
      { source: "/t/authenticator", destination: "/t/totp", permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
