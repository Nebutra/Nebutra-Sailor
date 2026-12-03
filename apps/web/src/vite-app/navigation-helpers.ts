/**
 * Validates an in-app return path from a query parameter so sign-in can bring
 * the user back where they started without ever allowing an open redirect.
 */
export function sanitizeReturnTo(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (/[\r\n]/.test(trimmed) || trimmed.includes("://")) return fallback;
  if (trimmed === "/sign-in" || trimmed.startsWith("/sign-in?")) return fallback;
  return trimmed;
}

/** Formats the current location (`pathname` + `searchStr`) as a safe `returnTo` value. */
export function buildReturnToPath(pathname: string, searchStr?: string): string {
  const full = searchStr ? `${pathname}${searchStr}` : pathname;
  return sanitizeReturnTo(full, "/");
}
