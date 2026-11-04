import path from "node:path";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    passWithNoTests: false,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["node_modules/", "src/test/"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      // Shared client contexts: one module instance however a file reaches them.
      "@nebutra/ui/config": path.resolve(__dirname, "./src/config/index.ts"),
      "@nebutra/ui/utils/portal-container": path.resolve(
        __dirname,
        "./src/utils/portal-container.tsx",
      ),
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
