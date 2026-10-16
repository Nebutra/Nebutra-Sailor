/**
 * The local preview, as `pnpm dev` (scripts/dev/preview.ts) describes it to
 * the product app. Read on the server only — none of it is NEXT_PUBLIC_, so a
 * production build carries nothing of it.
 *
 *   SAILOR_PREVIEW=1               the app runs under `pnpm dev`
 *   SAILOR_PREVIEW_CAPABILITIES    the rows `nebutra status` prints, as JSON
 *   SAILOR_PREVIEW_DEMO_ACCOUNT=1  the local database seeded the demo account
 *   SAILOR_PREVIEW_SITE_URL        the marketing site's local origin
 *   SAILOR_PREVIEW_API_URL         the gateway's origin when it runs on its own
 */

export type CapabilityState = "live" | "local-fallback" | "missing-key";

export interface CapabilityRow {
  name: string;
  state: CapabilityState;
  provider: string[];
  missing: string[];
  next?: string;
}

/** The demo account the preview database seeds (packages/platform/db/scripts/preview-db.mjs). */
export const DEMO_ACCOUNT = {
  email: "admin@example.com",
  password: "preview-demo",
} as const;

export interface PreviewInfo {
  /** Running under `pnpm dev`. */
  active: boolean;
  capabilities: CapabilityRow[] | null;
  demoAccount: typeof DEMO_ACCOUNT | null;
  siteUrl: string | null;
  apiUrl: string | null;
}

const STATES = new Set<CapabilityState>(["live", "local-fallback", "missing-key"]);

function parseCapabilities(raw: string | undefined): CapabilityRow[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.flatMap((row): CapabilityRow[] => {
      if (!row || typeof row !== "object") return [];
      const r = row as Partial<CapabilityRow>;
      if (typeof r.name !== "string" || !STATES.has(r.state as CapabilityState)) return [];
      return [
        {
          name: r.name,
          state: r.state as CapabilityState,
          provider: Array.isArray(r.provider) ? r.provider.map(String) : [],
          missing: Array.isArray(r.missing) ? r.missing.map(String) : [],
          ...(typeof r.next === "string" ? { next: r.next } : {}),
        },
      ];
    });
  } catch {
    return null;
  }
}

const origin = (value: string | undefined) => (value && /^https?:\/\//.test(value) ? value : null);

export function readPreview(env: Record<string, string | undefined> = process.env): PreviewInfo {
  const active = env.SAILOR_PREVIEW === "1" && env.NODE_ENV !== "production";
  return {
    active,
    capabilities: active ? parseCapabilities(env.SAILOR_PREVIEW_CAPABILITIES) : null,
    demoAccount: active && env.SAILOR_PREVIEW_DEMO_ACCOUNT === "1" ? DEMO_ACCOUNT : null,
    siteUrl: active ? origin(env.SAILOR_PREVIEW_SITE_URL) : null,
    apiUrl: active ? origin(env.SAILOR_PREVIEW_API_URL) : null,
  };
}

export function countStates(rows: readonly CapabilityRow[] | null) {
  const count = (state: CapabilityState) => rows?.filter((r) => r.state === state).length ?? 0;
  return { live: count("live"), local: count("local-fallback"), needsKey: count("missing-key") };
}
