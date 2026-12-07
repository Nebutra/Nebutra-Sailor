/**
 * RFC 6238 TOTP (2FA Authenticator) tool — generate live codes, verify codes with
 * clock-skew window, parse/build `otpauth://totp/` URIs, and generate fresh Base32 secrets.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { ForgeToolDefinition } from "../types";
import {
  buildOtpAuthUri,
  decodeBase32,
  encodeBase32,
  encodeCounterBytes,
  formatBase32Groups,
  formatOtpDisplay,
  normalizeTotpDigits,
  parseOtpAuthInput,
  renderOtpAuthQrSvg,
  type TotpAlgorithm,
  type TotpDigits,
  totpStepInfo,
  truncateHmacToOtp,
} from "./totp-core";

function nodeHashName(algorithm: TotpAlgorithm): "sha1" | "sha256" | "sha512" {
  switch (algorithm) {
    case "SHA1":
      return "sha1";
    case "SHA256":
      return "sha256";
    case "SHA512":
      return "sha512";
  }
}

/** Deterministic RFC 4226 / RFC 6238 code for a given Base32 secret and time-step counter. */
export function computeHotpNode(
  secretBytes: Uint8Array,
  counter: number,
  algorithm: TotpAlgorithm,
  digits: TotpDigits,
): string {
  const counterBytes = encodeCounterBytes(counter);
  const digest = createHmac(nodeHashName(algorithm), secretBytes).update(counterBytes).digest();
  return truncateHmacToOtp(
    new Uint8Array(digest.buffer, digest.byteOffset, digest.byteLength),
    digits,
  );
}

/** Constant-time string equality for OTP verification. */
function constantTimeCodeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

const InputSchema = z.object({
  mode: z.enum(["code", "verify", "generate-secret"]).default("code"),
  secret: z.string().max(2048).optional(),
  code: z.string().max(16).optional(),
  window: z.coerce.number().int().min(0).max(5).default(1),
  algorithm: z.enum(["SHA1", "SHA256", "SHA512"]).optional(),
  digits: z.coerce.number().int().min(6).max(8).optional(),
  period: z.coerce.number().int().min(5).max(300).optional(),
  timestamp: z.coerce.number().int().min(0).optional(),
  issuer: z.string().max(128).optional(),
  account: z.string().max(128).optional(),
  secretBytes: z.coerce.number().int().min(10).max(64).default(20),
  includeQr: z.boolean().default(false),
});

export type TotpToolInput = z.infer<typeof InputSchema>;

export interface TotpToolOutput {
  readonly mode: "code" | "verify" | "generate-secret";
  readonly code: string;
  readonly formattedCode: string;
  readonly nextCode: string;
  readonly remainingSeconds: number;
  readonly period: number;
  readonly digits: TotpDigits;
  readonly algorithm: TotpAlgorithm;
  readonly timestamp: number;
  readonly counter: number;
  readonly validFrom: number;
  readonly validUntil: number;
  readonly secret: string;
  readonly formattedSecret: string;
  readonly issuer: string | null;
  readonly account: string | null;
  readonly otpauthUri: string;
  readonly valid?: boolean;
  readonly delta?: number | null;
  readonly qrSvg?: string;
  readonly engine: "rfc6238+node:crypto";
}

async function runTotp(input: TotpToolInput): Promise<TotpToolOutput> {
  const mode = input.mode ?? "code";
  const timestamp = input.timestamp ?? Math.floor(Date.now() / 1000);

  let secret: string;
  let parsedIssuer: string | undefined;
  let parsedAccount: string | undefined;
  let parsedAlgorithm: TotpAlgorithm | undefined;
  let parsedDigits: TotpDigits | undefined;
  let parsedPeriod: number | undefined;

  if (mode === "generate-secret" && (!input.secret || !input.secret.trim())) {
    const bytes = randomBytes(input.secretBytes ?? 20);
    secret = encodeBase32(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  } else {
    if (!input.secret || !input.secret.trim()) {
      throw new Error("A Base32 secret or otpauth://totp/ URI is required");
    }
    const parsed = parseOtpAuthInput(input.secret);
    secret = parsed.secret;
    parsedIssuer = parsed.issuer;
    parsedAccount = parsed.account;
    parsedAlgorithm = parsed.algorithm;
    parsedDigits = parsed.digits;
    parsedPeriod = parsed.period;
  }

  const algorithm: TotpAlgorithm = input.algorithm ?? parsedAlgorithm ?? "SHA1";
  const digits: TotpDigits = normalizeTotpDigits(input.digits ?? parsedDigits ?? 6);
  const period = input.period ?? parsedPeriod ?? 30;
  const issuer = input.issuer?.trim() || parsedIssuer || null;
  const account = input.account?.trim() || parsedAccount || null;

  const secretBytes = decodeBase32(secret);
  const step = totpStepInfo(timestamp, period);
  const code = computeHotpNode(secretBytes, step.counter, algorithm, digits);
  const nextCode = computeHotpNode(secretBytes, step.counter + 1, algorithm, digits);

  const otpauthUri = buildOtpAuthUri({
    secret,
    ...(issuer ? { issuer } : {}),
    ...(account ? { account } : {}),
    algorithm,
    digits,
    period,
  });

  let verifyFields: { readonly valid: boolean; readonly delta: number | null } | undefined;
  if (mode === "verify") {
    const candidate = (input.code ?? "").replace(/\s+/g, "");
    if (!candidate) {
      throw new Error("Please provide a code to verify");
    }
    const windowSteps = input.window ?? 1;
    let matchedDelta: number | null = null;
    for (let delta = -windowSteps; delta <= windowSteps; delta++) {
      const targetCounter = step.counter + delta;
      if (targetCounter < 0) continue;
      const expected = computeHotpNode(secretBytes, targetCounter, algorithm, digits);
      if (constantTimeCodeEqual(candidate, expected)) {
        matchedDelta = delta;
        break;
      }
    }
    verifyFields = { valid: matchedDelta !== null, delta: matchedDelta };
  }

  let qrSvg: string | undefined;
  if (input.includeQr) {
    qrSvg = await renderOtpAuthQrSvg(otpauthUri);
  }

  return {
    mode,
    code,
    formattedCode: formatOtpDisplay(code),
    nextCode,
    remainingSeconds: step.remainingSeconds,
    period,
    digits,
    algorithm,
    timestamp,
    counter: step.counter,
    validFrom: step.validFrom,
    validUntil: step.validUntil,
    secret,
    formattedSecret: formatBase32Groups(secret),
    issuer,
    account,
    otpauthUri,
    ...(verifyFields ?? {}),
    ...(qrSvg ? { qrSvg } : {}),
    engine: "rfc6238+node:crypto",
  };
}

export const totpTool: ForgeToolDefinition<TotpToolInput, TotpToolOutput> = {
  id: "hash/totp",
  slug: "totp",
  category: "hash",
  title: { zh: "2FA / TOTP 验证码生成器", en: "2FA / TOTP Authenticator" },
  description: {
    zh: "RFC 6238 动态口令（2FA/TOTP）实时算码、验证码校验、otpauth:// 解析与配置二维码生成，支持全程浏览器本地计算",
    en: "RFC 6238 live 2FA/TOTP codes, code verification, otpauth:// URI parser & setup QR — runs locally in browser or via API",
  },
  tier: "core",
  sideEffect: "pure",
  runtime: ["client", "server"],
  meterId: "forge.hash.totp",
  roots: ["generator", "verifier"],
  compose: {
    next: ["image/qr-generate", "codec/base32", "security/secret-generate"],
  },
  engine: {
    name: "rfc6238-totp",
    upstream: "RFC 6238 / RFC 4226 (Web Crypto & node:crypto)",
    version: "1.0.0",
  },
  seoKeywords: {
    zh: "2fa在线,totp在线生成,谷歌验证器在线,动态口令,双因素认证,otpauth解析,2fa验证码",
    en: "2fa code generator online, totp authenticator, google authenticator online, otpauth parser, rfc 6238",
  },
  inputSchema: InputSchema,
  execute: runTotp,
  unitCost: 0,
};
