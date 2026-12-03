import { useAppCopy } from "@/vite-app/i18n/use-app-copy";

export type CanonicalOrgRole = "owner" | "admin" | "billing_admin" | "member" | "viewer";

const KNOWN_ROLES = new Set<string>(["owner", "admin", "billing_admin", "member", "viewer"]);

/**
 * Strips provider prefixes such as `org:owner` or `ORG:ADMIN` so the UI never
 * renders raw strings like `Org:owner`.
 */
export function normalizeOrgRole(role: string | null | undefined): string {
  if (!role) return "";
  const stripped = role
    .trim()
    .replace(/^org:/i, "")
    .replace(/[\s-]+/g, "_")
    .toLowerCase();
  return stripped;
}

/** Human-readable English fallback for non-hook / unit-test callers. */
export function formatOrgRole(role: string | null | undefined): string {
  const normalized = normalizeOrgRole(role);
  if (!normalized) return "";
  return normalized
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Localized role label for workspace badges. */
export function useOrgRoleLabel(role: string | null | undefined): string | null {
  const t = useAppCopy("roles");
  const normalized = normalizeOrgRole(role);
  if (!normalized) return null;
  if (KNOWN_ROLES.has(normalized)) {
    return t(normalized as CanonicalOrgRole);
  }
  return formatOrgRole(normalized);
}
