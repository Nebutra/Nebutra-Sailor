import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  external: ["react", "react-dom", "motion"],
  // Every export is interactive; keep the module a client boundary for Next.
  banner: { js: '"use client";' },
});
