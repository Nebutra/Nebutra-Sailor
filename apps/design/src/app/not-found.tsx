import { NotFoundStatus } from "@/components/not-found-status";

/**
 * No route matched the address.
 *
 * Stays prerendered on purpose. Rendering it per request (`connection()`)
 * would put the server body in the URL's language, but it then suspends under
 * the root loading state, and a `dynamicParams = false` slug miss such as
 * `/components/nope` streams out as a 200. The cost of staying static: a
 * `/zh/...` miss is served the English prerender and re-renders in Chinese on
 * hydration, which React reports as a recoverable mismatch.
 */
export default function NotFound() {
  return <NotFoundStatus />;
}
