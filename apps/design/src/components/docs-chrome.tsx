"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LocaleFrame } from "@/components/site-locale";
import { isTemplatePreview } from "@/lib/template-preview";

/**
 * The docs chrome around every page but a template preview.
 *
 * The root layout renders the pieces; this decides whether to draw them, from
 * the path, which a static render knows as well as the browser does. A preview
 * is a whole app screen with its own `<main>`, framed by the gallery and the
 * device viewer, so it gets none of the chrome and no second `<main>`.
 */
export function DocsChrome({
  skipLink,
  header,
  pageBar,
  nav,
  toc,
  footer,
  children,
}: {
  skipLink: ReactNode;
  header: ReactNode;
  pageBar: ReactNode;
  nav: ReactNode;
  toc: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  if (isTemplatePreview(usePathname() ?? "/")) return <div>{children}</div>;

  return (
    <>
      {skipLink}

      {/* One framed column, the way Geist frames its docs: header, rail,
          article and on-this-page all sit inside the same max-w-wide box
          with a hairline on each side, so every horizontal rule in the
          page runs edge to edge of something. The canvas outside the
          frame is the same canvas; the frame is drawn by the two rails. */}
      <LocaleFrame className="mx-auto min-h-screen max-w-wide border-hairline xl:border-x">
        {header}
        {pageBar}

        <div className="flex">
          {nav}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-1">
              <main className="min-w-0 flex-1 px-4 pb-16 md:px-8 lg:px-12" id="content">
                {children}
              </main>
              {toc}
            </div>
            {footer}
          </div>
        </div>
      </LocaleFrame>
    </>
  );
}
