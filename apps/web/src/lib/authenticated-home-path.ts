export const FALLBACK_AUTHENTICATED_HOME_PATH = "/integrations" as const;

export type AuthenticatedHomePath = typeof FALLBACK_AUTHENTICATED_HOME_PATH;

/**
 * Post-login / `/workspace` landing path for the generic SaaS workspace.
 */
export function resolveAuthenticatedHomePath(): AuthenticatedHomePath {
  return FALLBACK_AUTHENTICATED_HOME_PATH;
}
