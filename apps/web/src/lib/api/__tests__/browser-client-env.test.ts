import { describe, expect, it } from "vitest";
import { resolveApiBaseUrlFromEnv } from "../browser-client";

describe("resolveApiBaseUrlFromEnv", () => {
  it("prefers the public gateway URL", () => {
    expect(
      resolveApiBaseUrlFromEnv({
        NEXT_PUBLIC_API_GATEWAY_URL: "https://api.example.com",
        NEXT_PUBLIC_API_URL: "https://other.example.com",
      }),
    ).toBe("https://api.example.com");
  });

  it("falls back to the public API URL", () => {
    expect(resolveApiBaseUrlFromEnv({ NEXT_PUBLIC_API_URL: "https://api.example.com" })).toBe(
      "https://api.example.com",
    );
  });

  it("keeps API calls same-origin when no gateway URL is set (embedded gateway)", () => {
    expect(resolveApiBaseUrlFromEnv({})).toBe("");
    expect(resolveApiBaseUrlFromEnv(undefined)).toBe("");
  });
});
