/**
 * Pure, zero-Node-dependency RFC 6238 (TOTP) / RFC 4226 (HOTP) & RFC 4648 Base32 primitives.
 * Shared by both the server runtime (`node:crypto`) and the browser workbench (Web Crypto API).
 */
import QRCode from "qrcode";

export type TotpAlgorithm = "SHA1" | "SHA256" | "SHA512";
export type TotpDigits = 6 | 8;

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const BASE32_LOOKUP: ReadonlyMap<string, number> = new Map(
  [...BASE32_ALPHABET].map((ch, idx) => [ch, idx]),
);

/** Normalize user-entered Base32 secret (strip spaces, hyphens, underscores, padding; uppercase). */
export function normalizeBase32(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[\s\-_]+/g, "")
    .replace(/=+$/g, "");
}

/** Decode an RFC 4648 Base32 string (with or without `=` padding) into raw key bytes. */
export function decodeBase32(raw: string): Uint8Array {
  const clean = normalizeBase32(raw);
  if (!clean) {
    throw new Error("Base32 secret cannot be empty");
  }
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charAt(i);
    const idx = BASE32_LOOKUP.get(ch);
    if (idx === undefined) {
      throw new Error(
        `Invalid Base32 character "${ch}" at position ${i + 1} (expected A-Z or 2-7)`,
      );
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((value >>> bits) & 0xff);
    }
  }

  if (bytes.length === 0) {
    throw new Error("Base32 secret is too short to contain key bytes");
  }
  return new Uint8Array(bytes);
}

/** Encode raw bytes as unpadded uppercase RFC 4648 Base32 (standard for otpauth:// secrets). */
export function encodeBase32(bytes: Uint8Array): string {
  if (bytes.length === 0) return "";
  let out = "";
  let bits = 0;
  let value = 0;

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += BASE32_ALPHABET.charAt((value >>> bits) & 0x1f);
    }
  }

  if (bits > 0) {
    out += BASE32_ALPHABET.charAt((value << (5 - bits)) & 0x1f);
  }
  return out;
}

/** Format Base32 secret in readable 4-char groups for display (e.g. `JBSW Y3DP EHPK 3PXP`). */
export function formatBase32Groups(secret: string): string {
  const clean = normalizeBase32(secret);
  return clean.replace(/(.{4})(?=.)/g, "$1 ");
}

/** Encode a non-negative integer counter as an 8-byte unsigned big-endian buffer (RFC 4226 §5.1). */
export function encodeCounterBytes(counter: number): Uint8Array {
  if (!Number.isFinite(counter) || counter < 0) {
    throw new Error("TOTP counter must be a non-negative integer");
  }
  const buf = new Uint8Array(8);
  const view = new DataView(buf.buffer);
  view.setBigUint64(0, BigInt(Math.floor(counter)), false);
  return buf;
}

/** RFC 4226 §5.3 dynamic truncation on an HMAC digest. */
export function truncateHmacToOtp(digest: Uint8Array, digits: TotpDigits): string {
  if (digest.length < 20) {
    throw new Error("HMAC digest is too short for dynamic truncation");
  }
  const lastByte = digest[digest.length - 1] ?? 0;
  const offset = lastByte & 0x0f;
  const b0 = digest[offset] ?? 0;
  const b1 = digest[offset + 1] ?? 0;
  const b2 = digest[offset + 2] ?? 0;
  const b3 = digest[offset + 3] ?? 0;
  const binary =
    (((b0 & 0x7f) << 24) | ((b1 & 0xff) << 16) | ((b2 & 0xff) << 8) | (b3 & 0xff)) >>> 0;
  const mod = 10 ** digits;
  return String(binary % mod).padStart(digits, "0");
}

/** Format OTP code with a mid-space for quick visual scanning (`123 456` or `1234 5678`). */
export function formatOtpDisplay(code: string): string {
  const half = Math.floor(code.length / 2);
  return half > 0 ? `${code.slice(0, half)} ${code.slice(half)}` : code;
}

/** Compute time-step counter and remaining seconds for a Unix timestamp (seconds). */
export function totpStepInfo(
  timestampSec: number,
  period: number,
): {
  readonly counter: number;
  readonly remainingSeconds: number;
  readonly validFrom: number;
  readonly validUntil: number;
} {
  const safeTs = Math.max(0, Math.floor(timestampSec));
  const counter = Math.floor(safeTs / period);
  const validFrom = counter * period;
  const validUntil = validFrom + period;
  const remainingSeconds = validUntil - safeTs;
  return { counter, remainingSeconds, validFrom, validUntil };
}

export function normalizeTotpAlgorithm(raw: string | undefined): TotpAlgorithm {
  const cleaned = (raw ?? "SHA1")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (cleaned === "SHA1") return "SHA1";
  if (cleaned === "SHA256") return "SHA256";
  if (cleaned === "SHA512") return "SHA512";
  throw new Error(`Unsupported TOTP algorithm "${raw}" (expected SHA1, SHA256, or SHA512)`);
}

export function normalizeTotpDigits(raw: number | string | undefined): TotpDigits {
  if (raw === undefined || raw === "") return 6;
  const n = typeof raw === "number" ? raw : Number.parseInt(raw, 10);
  if (n === 6 || n === 8) return n;
  throw new Error(`Unsupported TOTP digits "${raw}" (expected 6 or 8)`);
}

export interface ParsedOtpAuthInput {
  readonly kind: "otpauth" | "raw-secret";
  readonly secret: string;
  readonly issuer?: string;
  readonly account?: string;
  readonly algorithm?: TotpAlgorithm;
  readonly digits?: TotpDigits;
  readonly period?: number;
}

/**
 * Parse either a raw Base32 secret OR a full `otpauth://totp/...` URI.
 * Rejects `otpauth://hotp/...` with a clear message and validates the Base32 secret.
 */
export function parseOtpAuthInput(raw: string): ParsedOtpAuthInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Please enter a Base32 secret or otpauth://totp/ URI");
  }

  if (/^otpauth:\/\//i.test(trimmed)) {
    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      throw new Error("Invalid otpauth:// URI format");
    }

    const otpType = url.host.toLowerCase();
    if (otpType !== "totp") {
      throw new Error(`Only otpauth://totp/ URIs are supported here (received "${otpType}")`);
    }

    const rawSecret = url.searchParams.get("secret");
    if (!rawSecret) {
      throw new Error("otpauth:// URI is missing the required secret parameter");
    }
    const secret = normalizeBase32(rawSecret);
    decodeBase32(secret);

    const rawLabel = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    let labelIssuer: string | undefined;
    let account: string | undefined;
    const colonIdx = rawLabel.indexOf(":");
    if (colonIdx !== -1) {
      labelIssuer = rawLabel.slice(0, colonIdx).trim() || undefined;
      account = rawLabel.slice(colonIdx + 1).trim() || undefined;
    } else if (rawLabel.trim()) {
      account = rawLabel.trim();
    }

    const queryIssuer = url.searchParams.get("issuer")?.trim() || undefined;
    const issuer = queryIssuer ?? labelIssuer;

    const rawAlgo = url.searchParams.get("algorithm") ?? undefined;
    const algorithm = rawAlgo ? normalizeTotpAlgorithm(rawAlgo) : undefined;

    const rawDigits = url.searchParams.get("digits") ?? undefined;
    const digits = rawDigits ? normalizeTotpDigits(rawDigits) : undefined;

    const rawPeriod = url.searchParams.get("period");
    let period: number | undefined;
    if (rawPeriod !== null && rawPeriod.trim() !== "") {
      const parsed = Number.parseInt(rawPeriod, 10);
      if (!Number.isFinite(parsed) || parsed < 5 || parsed > 300) {
        throw new Error(`Invalid TOTP period "${rawPeriod}" (expected 5–300 seconds)`);
      }
      period = parsed;
    }

    return {
      kind: "otpauth",
      secret,
      ...(issuer ? { issuer } : {}),
      ...(account ? { account } : {}),
      ...(algorithm ? { algorithm } : {}),
      ...(digits ? { digits } : {}),
      ...(period !== undefined ? { period } : {}),
    };
  }

  const secret = normalizeBase32(trimmed);
  decodeBase32(secret);
  return { kind: "raw-secret", secret };
}

/** Build a standard `otpauth://totp/...` provisioning URI compatible with Google Authenticator, 1Password, Apple Passwords, and Bitwarden. */
export function buildOtpAuthUri(params: {
  readonly secret: string;
  readonly issuer?: string;
  readonly account?: string;
  readonly algorithm?: TotpAlgorithm;
  readonly digits?: TotpDigits;
  readonly period?: number;
}): string {
  const secret = normalizeBase32(params.secret);
  decodeBase32(secret);
  const issuer = params.issuer?.trim() || "";
  const account = params.account?.trim() || "account";
  const algorithm = params.algorithm ?? "SHA1";
  const digits = params.digits ?? 6;
  const period = params.period ?? 30;

  const label = issuer
    ? `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`
    : encodeURIComponent(account);

  const search = new URLSearchParams();
  search.set("secret", secret);
  if (issuer) search.set("issuer", issuer);
  search.set("algorithm", algorithm);
  search.set("digits", String(digits));
  search.set("period", String(period));

  return `otpauth://totp/${label}?${search.toString()}`;
}

/** Map TOTP algorithm name to Web Crypto API SubtleCrypto hash identifier. */
export function toWebCryptoHash(algorithm: TotpAlgorithm): "SHA-1" | "SHA-256" | "SHA-512" {
  switch (algorithm) {
    case "SHA1":
      return "SHA-1";
    case "SHA256":
      return "SHA-256";
    case "SHA512":
      return "SHA-512";
  }
}

/** Compute TOTP code in any environment that supports standard Web Crypto (`crypto.subtle`). */
export async function computeTotpWebCrypto(params: {
  readonly secret: string;
  readonly algorithm?: TotpAlgorithm;
  readonly digits?: TotpDigits;
  readonly period?: number;
  readonly timestampSec?: number;
}): Promise<{
  readonly code: string;
  readonly nextCode: string;
  readonly counter: number;
  readonly remainingSeconds: number;
  readonly validFrom: number;
  readonly validUntil: number;
}> {
  const algorithm = params.algorithm ?? "SHA1";
  const digits = params.digits ?? 6;
  const period = params.period ?? 30;
  const ts = params.timestampSec ?? Math.floor(Date.now() / 1000);
  const step = totpStepInfo(ts, period);
  const keyBytes = decodeBase32(params.secret);
  const keyBuffer = keyBytes.buffer.slice(
    keyBytes.byteOffset,
    keyBytes.byteOffset + keyBytes.byteLength,
  ) as ArrayBuffer;

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    "raw",
    keyBuffer,
    { name: "HMAC", hash: { name: toWebCryptoHash(algorithm) } },
    false,
    ["sign"],
  );

  const signCounter = async (counter: number): Promise<string> => {
    const counterBytes = encodeCounterBytes(counter);
    const counterBuf = counterBytes.buffer.slice(
      counterBytes.byteOffset,
      counterBytes.byteOffset + counterBytes.byteLength,
    ) as ArrayBuffer;
    const sig = await globalThis.crypto.subtle.sign("HMAC", cryptoKey, counterBuf);
    return truncateHmacToOtp(new Uint8Array(sig), digits);
  };

  const [code, nextCode] = await Promise.all([
    signCounter(step.counter),
    signCounter(step.counter + 1),
  ]);

  return {
    code,
    nextCode,
    counter: step.counter,
    remainingSeconds: step.remainingSeconds,
    validFrom: step.validFrom,
    validUntil: step.validUntil,
  };
}

/** Generate a cryptographically random Base32 secret (default 20 bytes / 160 bits per RFC 6238). */
export function generateRandomBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return encodeBase32(bytes);
}

/** Render an `otpauth://` provisioning URI into an inline SVG QR code locally (no network call). */
export async function renderOtpAuthQrSvg(otpauthUri: string): Promise<string> {
  return QRCode.toString(otpauthUri, {
    type: "svg",
    margin: 2,
    width: 220,
    errorCorrectionLevel: "M",
  });
}
