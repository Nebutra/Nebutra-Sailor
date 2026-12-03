export type ParsedDevice =
  | { kind: "unknown" }
  | { kind: "known"; browser: string; os: string | null };

export function parseDevice(userAgent: string | null | undefined): ParsedDevice {
  if (!userAgent) return { kind: "unknown" };
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Firefox\//.test(userAgent)
      ? "Firefox"
      : /Chrome\//.test(userAgent)
        ? "Chrome"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : /curl\//.test(userAgent)
            ? "Command line"
            : "Browser";
  const os = /iPhone|iPad/.test(userAgent)
    ? "iOS"
    : /Android/.test(userAgent)
      ? "Android"
      : /Mac OS X|Macintosh/.test(userAgent)
        ? "macOS"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Linux/.test(userAgent)
            ? "Linux"
            : null;
  return { kind: "known", browser, os };
}

/** "Chrome on macOS" from a user-agent string; good enough to recognise a device. */
export function describeDevice(userAgent: string | null | undefined): string {
  const parsed = parseDevice(userAgent);
  if (parsed.kind === "unknown") return "Unknown device";
  return parsed.os ? `${parsed.browser} on ${parsed.os}` : parsed.browser;
}
