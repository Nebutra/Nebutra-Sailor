import createClient, { type Middleware } from "openapi-fetch";

import type { paths } from "./types.generated";

type PublicRuntimeEnv = Partial<
  Record<"NEXT_PUBLIC_API_GATEWAY_URL" | "NEXT_PUBLIC_API_URL", string>
>;

/**
 * The gateway's origin as the browser bundle sees it: the public gateway URL,
 * else the public API URL, else "" — same-origin /api, where the Next app
 * mounts the gateway (GATEWAY_MODE=embedded, the scaffold default).
 */
export function resolveApiBaseUrlFromEnv(env: PublicRuntimeEnv | undefined): string {
  return env?.NEXT_PUBLIC_API_GATEWAY_URL ?? env?.NEXT_PUBLIC_API_URL ?? "";
}

// Literal property reads: Next inlines NEXT_PUBLIC_* only where it sees them.
const publicEnv =
  typeof process === "undefined"
    ? undefined
    : {
        NEXT_PUBLIC_API_GATEWAY_URL: process.env.NEXT_PUBLIC_API_GATEWAY_URL,
        NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      };

export const API_BASE_URL = resolveApiBaseUrlFromEnv(publicEnv);

export function resolveApiUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  if (API_BASE_URL.length === 0) return path.startsWith("/") ? path : `/${path}`;
  const normalizedBase = API_BASE_URL.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

function createAuthMiddleware(token: string): Middleware {
  return {
    async onRequest({ request }) {
      request.headers.set("Authorization", `Bearer ${token}`);
      return request;
    },
  };
}

export const browserApiClient = createClient<paths>({
  baseUrl: API_BASE_URL,
});

export function createBrowserApiClient(token?: string | null) {
  const client = createClient<paths>({
    baseUrl: API_BASE_URL,
  });

  if (token) {
    client.use(createAuthMiddleware(token));
  }

  return client;
}
