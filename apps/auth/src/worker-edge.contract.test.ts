import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(path.join(__dirname, "worker-edge.ts"), "utf8");
const edgeConfig = readFileSync(path.join(__dirname, "..", "wrangler.edge.jsonc"), "utf8");
const deployWorkflow = readFileSync(
  path.join(__dirname, "..", "..", "..", ".github", "workflows", "deploy-auth-cloudflare.yml"),
  "utf8",
);

describe("auth-edge worker contract", () => {
  it("opens a max-1 pg Pool per request and ends it after Better Auth returns", () => {
    expect(source).toContain("max: 1");
    expect(source).toContain("pool.end");
    expect(source).not.toContain("authSingleton");
    expect(source).not.toContain("new Client");
    expect(source).toContain("withConnectRetry");
    expect(source).toContain("attachPoolErrorGuard");
  });

  it("exposes a Hyperdrive probe that runs before Better Auth", () => {
    expect(source).toContain('probe") === "db"');
    expect(source).toMatch(/SELECT\s+1/u);
  });

  it("bumps edgeBuild when the request-path contract changes", () => {
    expect(source).toContain('edgeBuild: "2026-12-29-auth-api-health"');
  });

  it("mounts global phone OTP only when Twilio Verify is fully configured", () => {
    expect(source).toContain("resolveTwilioVerifyConfig");
    expect(source).toContain("createTwilioVerifyProvider");
    expect(source).toContain("phoneNumber({");
    expect(source).toContain("phoneNumberValidator: isE164PhoneNumber");
    expect(source).toContain("signUpOnVerification");
    expect(source).toContain("verifyOTP");
  });

  it("protects SMS sends with Turnstile and syncs every provider secret", () => {
    expect(source).toContain('"/phone-number/send-otp"');
    expect(source).toContain("TURNSTILE_SECRET");
    expect(deployWorkflow).toContain("TWILIO_ACCOUNT_SID");
    expect(deployWorkflow).toContain("TWILIO_AUTH_TOKEN");
    expect(deployWorkflow).toContain("TWILIO_VERIFY_SERVICE_SID");
    expect(deployWorkflow).toContain("TURNSTILE_SECRET");
  });

  it("attaches first-party CORS to every /api/auth response, not only OPTIONS", () => {
    expect(source).toContain("applyEdgeAuthCors");
  });

  it("hands off OAuth through a same-host success page and shows the Google picker", () => {
    expect(source).toContain("finalizeOAuthCallback");
    expect(source).toContain("handleLoginSuccess");
    expect(source).toContain("isOAuthCallbackPath");
    expect(source).toContain("applySessionHint");
    expect(source).toContain('prompt: "select_account"');
  });

  it("keeps UI pass-through on a dedicated auth origin", () => {
    expect(edgeConfig).toContain('"ORIGIN_URL": "https://auth-origin.nebutra.com"');
    expect(edgeConfig).not.toMatch(/"ORIGIN_URL"\s*:\s*"https:\/\/origin\.nebutra\.com"/u);
    expect(source).not.toContain("brand.domains.origin");
  });

  it("probes the deployed API worker without changing DNS or bypassing the UI check", () => {
    expect(source).toContain('url.pathname === "/api/auth/health"');
    expect(source.indexOf('url.pathname === "/api/auth/health"')).toBeLessThan(
      source.indexOf('url.pathname.startsWith("/api/auth/")'),
    );
    expect(deployWorkflow).toContain("https://auth.nebutra.com/api/auth/health");
    expect(deployWorkflow).toContain('data.get("layer") != "edge"');
    expect(deployWorkflow).toContain("features.phoneLogin.enabled");
    expect(deployWorkflow).not.toContain("point-auth-dns");
    expect(deployWorkflow).not.toContain("https://auth.nebutra.com/health");
  });

  it("keeps provider and database probes behind a dedicated release credential", () => {
    expect(deployWorkflow).toContain("put AUTH_PROBE_TOKEN");
    expect(source).toContain("env.AUTH_PROBE_TOKEN");
    expect(source).toContain("timingSafeEqual");
    expect(source).not.toContain("googleErrorDescription");
  });

  it("smokes the sign-in HTML instead of relying on the edge-only health route", () => {
    expect(deployWorkflow).toContain("https://auth.nebutra.com/sign-in");
    expect(deployWorkflow).toContain("content-type");
    expect(deployWorkflow.match(/for i in 1 2 3 4 5 6 7 8; do/gu)).toHaveLength(2);
  });
});
