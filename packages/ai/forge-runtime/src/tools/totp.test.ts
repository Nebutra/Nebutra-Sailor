import { describe, expect, it } from "vitest";
import { invokeTool } from "../invoke";
import { ForgeRegistry } from "../registry";
import { totpTool } from "./totp";
import {
  buildOtpAuthUri,
  computeTotpWebCrypto,
  decodeBase32,
  encodeBase32,
  parseOtpAuthInput,
} from "./totp-core";

// RFC 6238 Appendix B official test secrets
const SECRET_SHA1_B32 = encodeBase32(new TextEncoder().encode("12345678901234567890"));
const SECRET_SHA256_B32 = encodeBase32(
  new TextEncoder().encode("12345678901234567890123456789012"),
);
const SECRET_SHA512_B32 = encodeBase32(
  new TextEncoder().encode("1234567890123456789012345678901234567890123456789012345678901234"),
);

const RFC_6238_VECTORS: ReadonlyArray<{
  timestamp: number;
  sha1: string;
  sha256: string;
  sha512: string;
}> = [
  { timestamp: 59, sha1: "94287082", sha256: "46119246", sha512: "90693936" },
  { timestamp: 1111111109, sha1: "07081804", sha256: "68084774", sha512: "25091201" },
  { timestamp: 1111111111, sha1: "14050471", sha256: "67062674", sha512: "99943326" },
  { timestamp: 1234567890, sha1: "89005924", sha256: "91819424", sha512: "93441116" },
  { timestamp: 2000000000, sha1: "69279037", sha256: "90698825", sha512: "38618901" },
  { timestamp: 20000000000, sha1: "65353130", sha256: "77737706", sha512: "47863826" },
];

describe("RFC 6238 TOTP (hash/totp)", () => {
  const registry = ForgeRegistry.openDefault();

  it("is registered in default registry under hash/totp and slug totp", () => {
    expect(registry.has("hash/totp")).toBe(true);
    expect(registry.has("totp")).toBe(true);
    const meta = registry.get("totp");
    expect(meta.id).toBe("hash/totp");
    expect(meta.category).toBe("hash");
    expect(meta.tier).toBe("core");
    expect(meta.roots).toContain("generator");
    expect(meta.roots).toContain("verifier");
  });

  it("matches all RFC 6238 Appendix B test vectors (SHA1, SHA256, SHA512)", async () => {
    for (const v of RFC_6238_VECTORS) {
      const r1 = await totpTool.execute({
        mode: "code",
        secret: SECRET_SHA1_B32,
        algorithm: "SHA1",
        digits: 8,
        period: 30,
        timestamp: v.timestamp,
        window: 1,
        secretBytes: 20,
        includeQr: false,
      });
      expect(r1.code, `SHA1@${v.timestamp}`).toBe(v.sha1);

      const r256 = await totpTool.execute({
        mode: "code",
        secret: SECRET_SHA256_B32,
        algorithm: "SHA256",
        digits: 8,
        period: 30,
        timestamp: v.timestamp,
        window: 1,
        secretBytes: 20,
        includeQr: false,
      });
      expect(r256.code, `SHA256@${v.timestamp}`).toBe(v.sha256);

      const r512 = await totpTool.execute({
        mode: "code",
        secret: SECRET_SHA512_B32,
        algorithm: "SHA512",
        digits: 8,
        period: 30,
        timestamp: v.timestamp,
        window: 1,
        secretBytes: 20,
        includeQr: false,
      });
      expect(r512.code, `SHA512@${v.timestamp}`).toBe(v.sha512);
    }
  });

  it("Web Crypto browser implementation matches Node crypto on RFC 6238 vectors", async () => {
    for (const v of RFC_6238_VECTORS) {
      const web1 = await computeTotpWebCrypto({
        secret: SECRET_SHA1_B32,
        algorithm: "SHA1",
        digits: 8,
        period: 30,
        timestampSec: v.timestamp,
      });
      expect(web1.code).toBe(v.sha1);

      const web256 = await computeTotpWebCrypto({
        secret: SECRET_SHA256_B32,
        algorithm: "SHA256",
        digits: 8,
        period: 30,
        timestampSec: v.timestamp,
      });
      expect(web256.code).toBe(v.sha256);
    }
  });

  it("normalizes spaced, lowercase, hyphenated, and padded Base32 secrets", async () => {
    const res = await invokeTool(registry, {
      toolId: "hash/totp",
      input: {
        secret: "gezd-gnbv gy3t qojq gezd gnbv gy3t qojq====",
        timestamp: 59,
        digits: 6,
      },
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const out = res.output as { code: string; formattedCode: string; remainingSeconds: number };
    expect(out.code).toBe("287082");
    expect(out.formattedCode).toBe("287 082");
    expect(out.remainingSeconds).toBe(1);
  });

  it("parses otpauth://totp/ URIs and builds round-trip URIs", async () => {
    const uri = `otpauth://totp/Nebutra:alice%40example.com?secret=${SECRET_SHA1_B32}&issuer=Nebutra&algorithm=SHA1&digits=8&period=30`;
    const parsed = parseOtpAuthInput(uri);
    expect(parsed.kind).toBe("otpauth");
    expect(parsed.issuer).toBe("Nebutra");
    expect(parsed.account).toBe("alice@example.com");
    expect(parsed.digits).toBe(8);
    expect(parsed.period).toBe(30);

    const res = await invokeTool(registry, {
      toolId: "hash/totp",
      input: { secret: uri, timestamp: 59, includeQr: true },
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const out = res.output as {
      code: string;
      issuer: string;
      account: string;
      otpauthUri: string;
      qrSvg?: string;
    };
    expect(out.code).toBe("94287082");
    expect(out.issuer).toBe("Nebutra");
    expect(out.account).toBe("alice@example.com");
    expect(out.otpauthUri).toBe(
      buildOtpAuthUri({
        secret: SECRET_SHA1_B32,
        issuer: "Nebutra",
        account: "alice@example.com",
        algorithm: "SHA1",
        digits: 8,
        period: 30,
      }),
    );
    expect(out.qrSvg).toContain("<svg");
  });

  it("verifies codes within clock-skew window and rejects invalid codes", async () => {
    // At t=60 (counter=2), code for counter=1 (t=59) is 287082 -> delta = -1
    const okSkew = await invokeTool(registry, {
      toolId: "hash/totp",
      input: {
        mode: "verify",
        secret: SECRET_SHA1_B32,
        code: "287 082",
        timestamp: 60,
        window: 1,
      },
    });
    expect(okSkew.ok).toBe(true);
    if (okSkew.ok) {
      expect(okSkew.output).toMatchObject({ valid: true, delta: -1 });
    }

    const bad = await invokeTool(registry, {
      toolId: "hash/totp",
      input: {
        mode: "verify",
        secret: SECRET_SHA1_B32,
        code: "000000",
        timestamp: 60,
        window: 1,
      },
    });
    expect(bad.ok).toBe(true);
    if (bad.ok) {
      expect(bad.output).toMatchObject({ valid: false, delta: null });
    }
  });

  it("generates fresh 160-bit Base32 secrets in generate-secret mode", async () => {
    const res = await invokeTool(registry, {
      toolId: "hash/totp",
      input: { mode: "generate-secret", issuer: "Nebutra", account: "ops@nebutra.com" },
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const out = res.output as { secret: string; code: string; otpauthUri: string };
    expect(decodeBase32(out.secret).length).toBe(20);
    expect(out.code).toMatch(/^\d{6}$/);
    expect(out.otpauthUri).toContain("otpauth://totp/Nebutra:ops%40nebutra.com");
  });

  it("rejects non-Base32 characters and non-totp otpauth URIs cleanly", () => {
    expect(() => decodeBase32("INVALID0189")).toThrow(/Invalid Base32/);
    expect(() => parseOtpAuthInput("otpauth://hotp/Test?secret=JBSWY3DPEHPK3PXP")).toThrow(
      /Only otpauth:\/\/totp\//,
    );
  });
});
