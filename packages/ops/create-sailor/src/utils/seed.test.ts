import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generateSeedData, resolvePrismaTarget } from "./seed";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../../../..");

describe("seed — resolvePrismaTarget & generateSeedData", () => {
  let targetDir: string | undefined;

  afterEach(() => {
    if (targetDir) {
      fs.rmSync(targetDir, { force: true, recursive: true });
      targetDir = undefined;
    }
  });

  it("finds packages/platform/db/prisma/schema.prisma in the live monorepo", () => {
    const resolved = resolvePrismaTarget(REPO_ROOT);
    expect(resolved).not.toBeNull();
    expect(resolved?.packageDir).toBe(path.join(REPO_ROOT, "packages", "platform", "db"));
    expect(resolved?.seedPath).toBe(
      path.join(REPO_ROOT, "packages", "platform", "db", "prisma", "seed.ts"),
    );
  });

  it("prefers packages/platform/db over legacy packages/db", () => {
    targetDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-sailor-seed-"));
    const categorizedSchema = path.join(
      targetDir,
      "packages",
      "platform",
      "db",
      "prisma",
      "schema.prisma",
    );
    const legacySchema = path.join(targetDir, "packages", "db", "prisma", "schema.prisma");
    fs.mkdirSync(path.dirname(categorizedSchema), { recursive: true });
    fs.mkdirSync(path.dirname(legacySchema), { recursive: true });
    fs.writeFileSync(categorizedSchema, "model User { id String @id }\n");
    fs.writeFileSync(legacySchema, "model User { id String @id }\n");

    const resolved = resolvePrismaTarget(targetDir);
    expect(resolved?.packageDir).toBe(path.join(targetDir, "packages", "platform", "db"));
  });

  it("falls back to packages/db when packages/platform/db is absent", () => {
    targetDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-sailor-seed-legacy-"));
    const legacySchema = path.join(targetDir, "packages", "db", "prisma", "schema.prisma");
    fs.mkdirSync(path.dirname(legacySchema), { recursive: true });
    fs.writeFileSync(legacySchema, "model User { id String @id }\n");

    const resolved = resolvePrismaTarget(targetDir);
    expect(resolved?.packageDir).toBe(path.join(targetDir, "packages", "db"));
  });

  it("writes seed.ts and patches package.json under packages/platform/db", async () => {
    targetDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-sailor-seed-write-"));
    const dbDir = path.join(targetDir, "packages", "platform", "db");
    fs.mkdirSync(path.join(dbDir, "prisma"), { recursive: true });
    fs.writeFileSync(
      path.join(dbDir, "prisma", "schema.prisma"),
      "model Tenant { id String @id }\nmodel User { id String @id }\nmodel Project { id String @id }\n",
    );
    fs.writeFileSync(
      path.join(dbDir, "package.json"),
      `${JSON.stringify({ name: "@nebutra/db", scripts: {} }, null, 2)}\n`,
    );

    await generateSeedData(targetDir);

    const seedSource = fs.readFileSync(path.join(dbDir, "prisma", "seed.ts"), "utf8");
    expect(seedSource).toContain("Detected models at scaffold time: Project, Tenant, User");
    expect(seedSource).toContain("prisma.tenant.create");
    expect(seedSource).toContain("prisma.user.create");

    const pkg = JSON.parse(fs.readFileSync(path.join(dbDir, "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
      prisma?: { seed?: string };
    };
    expect(pkg.scripts?.["db:seed"]).toBe("prisma db seed");
    expect(pkg.prisma?.seed).toBe("tsx prisma/seed.ts");
  });
});
