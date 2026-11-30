import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The Fly deploy surface was retired on 2026-11-30 when Nebutra workloads moved
 * to Xiaojiyun behind Cloudflare Tunnel (`nebutra-xiaojiyun`). Container/nginx
 * runtimes that remain in use live under `infra/kcq/` and `infra/carina/`, and
 * no workflow, script, or config holds Fly manifests, `flyctl`, or `FLY_*` tokens.
 */
const root = process.cwd();

function readText(rel: string): string {
  return readFileSync(resolve(root, rel), "utf8");
}

function walk(dir: string, name: string): string[] {
  const out: string[] = [];
  if (!existsSync(resolve(root, dir))) return out;
  for (const entry of readdirSync(resolve(root, dir), { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...walk(rel, name));
    else if (entry.name === name) out.push(rel);
  }
  return out;
}

describe("Fly deploy surface is retired", () => {
  it("keeps no infra/fly directory or fly.toml anywhere an app or backend could ship from", () => {
    expect(existsSync(resolve(root, "infra/fly"))).toBe(false);
    expect(walk("apps", "fly.toml")).toEqual([]);
    expect(walk("backends", "fly.toml")).toEqual([]);
    expect(walk("infra", "fly.toml")).toEqual([]);
    expect(existsSync(resolve(root, "fly.toml"))).toBe(false);
  });

  it("keeps the Fly workflows and scripts retired", () => {
    for (const file of [
      ".github/workflows/deploy-ai-origin-fly.yml",
      ".github/workflows/deploy-carina-fly.yml",
      ".github/workflows/deploy-cliproxyapi-fly.yml",
      ".github/workflows/deploy-fly-gateway.yml",
      ".github/workflows/deploy-fly.yml",
      ".github/workflows/deploy-kcq-fly.yml",
      ".github/workflows/deploy-new-api-fly.yml",
      ".github/workflows/deploy-redis-fly.yml",
      ".github/workflows/issue-fly-certs.yml",
      ".github/workflows/deploy-acme.yml",
      ".github/workflows/ops-service-secret-parity.yml",
      "infra/ops/scripts/point-fly-dns.sh",
      "infra/ops/scripts/point-host-dns-fly.sh",
      "infra/ops/scripts/point-landing-dns-fly.sh",
      "infra/ops/scripts/point-origin-dns-fly.sh",
      "infra/ops/scripts/resolve-fly-org.sh",
      "infra/ops/scripts/check-service-secret-parity.sh",
      "infra/ops/scripts/bootstrap-inngest.sh",
    ]) {
      expect(existsSync(resolve(root, file)), file).toBe(false);
    }
  });

  it("retains KCQ and Carina container/nginx runtimes under dedicated infra directories", () => {
    for (const file of [
      "infra/kcq/Dockerfile",
      "infra/kcq/kcq.nginx.conf",
      "infra/kcq/kcq.security-headers.conf",
      "infra/kcq/kcq-supervisor.py",
      "infra/kcq/kcq-python-entrypoint.py",
      "infra/kcq/smoke-kcq-connector.sh",
      "infra/carina/Dockerfile",
      "infra/carina/carina.nginx.conf",
      ".github/workflows/build-kcq-xiaojiyun.yml",
    ]) {
      expect(existsSync(resolve(root, file)), file).toBe(true);
    }
  });

  it("has no Fly DNS target left in point-dns.yml", () => {
    const pointDns = readText(".github/workflows/point-dns.yml");
    expect(pointDns).not.toMatch(/^\s+- fly$/m);
    expect(pointDns).not.toContain("point-fly-dns.sh");
    expect(pointDns).not.toContain("point-landing-dns-fly.sh");
    expect(pointDns).not.toContain("FLY_APP");
  });

  it("no workflow holds FLY_API_TOKEN, FLY_ORG, or setup-flyctl", () => {
    const workflows = readdirSync(resolve(root, ".github/workflows")).filter((file) =>
      /\.ya?ml$/.test(file),
    );
    const withFly = workflows.filter((file) => {
      const body = readText(`.github/workflows/${file}`);
      return (
        body.includes("FLY_API_TOKEN") ||
        body.includes("FLY_ORG") ||
        body.includes("setup-flyctl") ||
        /\bflyctl\b/.test(body)
      );
    });
    expect(withFly).toEqual([]);
  });

  it("ships sailor-docs statically to Cloudflare Workers and preserves embedded forge-dns-leak", () => {
    const sailorDocsWf = readText(".github/workflows/deploy-sailor-docs.yml");
    expect(sailorDocsWf).toContain("build:static");
    expect(sailorDocsWf).not.toContain("opennextjs-cloudflare build");
    expect(sailorDocsWf).not.toContain("DEPLOY_TARGET_SAILOR_DOCS");

    const standaloneDockerfile = readText("infra/runtime/docker/Dockerfile.standalone");
    expect(standaloneDockerfile).toContain("ENABLE_NET_BIND_CAP");
    expect(standaloneDockerfile).toContain("ENABLE_FORGE_DNS_LEAK");
    expect(standaloneDockerfile).toContain("forge-dns-leak/src/cli.ts");
  });
});
