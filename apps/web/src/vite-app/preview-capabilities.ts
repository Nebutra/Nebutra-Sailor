export type CapabilityState = "live" | "local-fallback" | "missing-key";

export interface CapabilityRow {
  name: string;
  state: CapabilityState;
  provider: string[];
  missing: string[];
  next: string;
}

export function isLocalPreview(): boolean {
  return Boolean(import.meta.env.VITE_SAILOR_PREVIEW);
}

export function readPreviewCapabilities(): CapabilityRow[] | null {
  const raw = import.meta.env.VITE_SAILOR_CAPABILITIES;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CapabilityRow[]) : null;
  } catch {
    return null;
  }
}

export function summarizeCapabilities(rows: CapabilityRow[] | null): {
  live: number;
  local: number;
  missing: number;
} {
  if (!rows) return { live: 0, local: 0, missing: 0 };
  let live = 0;
  let local = 0;
  let missing = 0;
  for (const row of rows) {
    if (row.state === "live") live++;
    else if (row.state === "local-fallback") local++;
    else missing++;
  }
  return { live, local, missing };
}
