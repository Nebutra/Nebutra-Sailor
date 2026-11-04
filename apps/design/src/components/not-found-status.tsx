"use client";

import { FullPageStatus } from "@nebutra/ui/layout";
import { notFoundStatus } from "@/lib/i18n/not-found";
import { useSiteLocale } from "@/lib/i18n/use-site-locale";

/**
 * The 404 body in the language of the URL that missed.
 *
 * There is one not-found for the whole site: a `/zh` URL that matches nothing
 * lands on the root one, like any other. It reads the language from the path,
 * the way the shell around it does, rather than through a `/zh` catch-all that
 * the root loading state would answer with a 200 before `notFound()` ran.
 */
export function NotFoundStatus() {
  return (
    <FullPageStatus
      // Inside the site shell: the header, rail and footer are already there.
      variant="section"
      {...notFoundStatus(useSiteLocale())}
    />
  );
}
