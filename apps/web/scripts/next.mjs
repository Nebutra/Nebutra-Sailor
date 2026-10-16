#!/usr/bin/env node
/**
 * `next dev` / `next start` for the product app, on PORT (default 3001).
 *
 * The product app has one runtime: Next.js. `pnpm dev` at the repo root
 * (scripts/dev/preview.ts) picks free ports and passes PORT; run on its own,
 * the app takes 3001 so it never collides with the site on 3000.
 *
 *   node scripts/next.mjs dev     → next dev
 *   node scripts/next.mjs start   → the standalone server production runs
 *                                   (.next/standalone, as the Dockerfile ships
 *                                   it), else `next start`
 *
 * Extra arguments pass through to Next.
 */
import { spawn } from "node:child_process";
import { cpSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const [command = "dev", ...rest] = process.argv.slice(2);
const env = { ...process.env, PORT: process.env.PORT || "3001" };

function run(bin, args, options = {}) {
  const child = spawn(bin, args, { cwd: app, env, stdio: "inherit", ...options });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
  }
  child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
}

const nextBin = createRequire(join(app, "package.json")).resolve("next/dist/bin/next");

if (command === "start") {
  // output: "standalone" — the server Next writes for production. It does not
  // carry .next/static or public/; copy them in, as the Dockerfile does.
  const standalone = join(app, ".next/standalone");
  const server = join(standalone, "apps/web/server.js");
  if (existsSync(server)) {
    const target = join(standalone, "apps/web");
    cpSync(join(app, ".next/static"), join(target, ".next/static"), { recursive: true });
    if (existsSync(join(app, "public"))) {
      cpSync(join(app, "public"), join(target, "public"), { recursive: true });
    }
    env.HOSTNAME ||= "0.0.0.0";
    run(process.execPath, [server, ...rest], { cwd: target });
  } else {
    run(process.execPath, [nextBin, "start", "--port", env.PORT, ...rest]);
  }
} else {
  run(process.execPath, [nextBin, command, "--port", env.PORT, ...rest]);
}
