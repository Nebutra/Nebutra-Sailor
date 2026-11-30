import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

/**
 * The python-ai origin persists generated images to nebutra-uploads. The shared GitHub `R2_*`
 * pair is the *assets seeder*: it can read nebutra-assets but holds no Object Write on uploads.
 * The origin owns its own minted key through `ops-origin-r2-uploads.yml`, and Fly staging has
 * been retired.
 */
describe("python-ai origin uploads credentials", () => {
  it("keeps the retired Fly AI origin deployer absent", () => {
    expect(existsSync(resolve(ROOT, ".github/workflows/deploy-ai-origin-fly.yml"))).toBe(false);
  });

  it("mints the origin key through the one canonical provisioning script without flyctl", () => {
    const mint = readFileSync(
      resolve(ROOT, ".github/workflows/ops-origin-r2-uploads.yml"),
      "utf-8",
    );
    expect(mint).toContain("provision-origin-r2-uploads-token.sh");
    expect(mint).toContain("CLOUDFLARE_API_TOKEN");
    expect(mint).not.toContain("FLY_API_TOKEN");
    expect(mint).not.toContain("setup-flyctl");

    const wrapper = readFileSync(
      resolve(ROOT, "infra/ops/scripts/provision-origin-r2-uploads-token.sh"),
      "utf-8",
    );
    expect(wrapper).toContain("provision-r2-uploads-token.sh");
    expect(wrapper).toContain("nebutra-ai");
    // Listing is not the capability this app needs; a list-only token looks healthy and is not.
    expect(wrapper).toContain("R2_VERIFY_PUT=1");
  });

  it("verifies PutObject before it reports success, and never prints the secret", () => {
    const script = readFileSync(
      resolve(ROOT, "infra/ops/scripts/provision-r2-uploads-token.sh"),
      "utf-8",
    );
    expect(script).toContain("nebutra-uploads");
    expect(script).toContain('step("put", "PUT"');
    expect(script).toContain('step("delete", "DELETE"');
    expect(script).not.toContain('echo "$ACCESS_KEY_ID"');
    expect(script).not.toContain('echo "$SECRET_ACCESS_KEY"');
    expect(script).not.toContain("flyctl");
  });
});
