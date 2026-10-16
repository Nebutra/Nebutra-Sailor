/**
 * Where sign-in lands and what `/workspace` opens. A fresh project's product
 * home is its welcome page; point this at your own home once you have one.
 * Exports the same names as the file it replaces.
 */
export const STARTUP_OS_HOME_PATH = "/welcome" as const;
export const FALLBACK_AUTHENTICATED_HOME_PATH = "/welcome" as const;

export type AuthenticatedHomePath =
  | typeof STARTUP_OS_HOME_PATH
  | typeof FALLBACK_AUTHENTICATED_HOME_PATH;

export function resolveAuthenticatedHomePath(
  _env: { readonly NODE_ENV?: string; readonly STARTUP_AGENT_OS_PROTOTYPE?: string } = process.env,
): AuthenticatedHomePath {
  return FALLBACK_AUTHENTICATED_HOME_PATH;
}
