"use client";

/**
 * On-this-page, read out of the rendered article.
 *
 * The colour page is sixteen screens tall and had no way through it but the
 * scrollbar. A table of contents is the obvious fix, and the obvious way to
 * build it — pass each page's sections in as data — is the wrong one: it puts
 * the list and the headings in two places, and they drift the first time
 * somebody renames a section without remembering there is a second copy.
 *
 * So it reads the DOM. Every `Section` gives its heading an id derived from its
 * own title, this finds them after mount, and a page with fewer than two
 * sections renders no rail at all rather than a list of one.
 */

import { cn } from "@nebutra/ui/utils";
import { usePathname } from "next/navigation";
import * as React from "react";
import { useShellMessages } from "@/lib/i18n/use-site-locale";

interface Heading {
  id: string;
  text: string;
}

export function PageToc() {
  const pathname = usePathname();
  const m = useShellMessages();
  const [headings, setHeadings] = React.useState<Heading[]>([]);
  const [active, setActive] = React.useState<string>("");

  // Keyed on pathname: the app router keeps this mounted across routes, so a
  // one-shot read on mount would leave the previous page's sections in the rail.
  React.useEffect(() => {
    const found = [...document.querySelectorAll<HTMLElement>("main section[id] > h2")].map(
      (node) => ({
        id: node.parentElement?.id ?? "",
        text: node.textContent?.trim() ?? "",
      }),
    );
    const usable = found.filter((heading) => heading.id && heading.text);
    setHeadings(usable);
    setActive(usable[0]?.id ?? "");
  }, [pathname]);

  React.useEffect(() => {
    if (headings.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActive(visible[0].target.id);
      },
      // Top-weighted: a section counts as current once its heading is near the
      // top of the viewport, not when its tail happens to still be on screen.
      { rootMargin: "-80px 0px -70% 0px" },
    );
    for (const heading of headings) {
      const node = document.getElementById(heading.id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;

  return (
    <nav
      aria-label={m.onThisPage}
      className="sticky top-16 hidden max-h-[calc(100dvh-4rem)] w-56 shrink-0 flex-col self-start overflow-y-auto py-12 pe-6 xl:flex"
    >
      <span className="pb-3 font-medium text-foreground text-sm">{m.onThisPage}</span>
      {/* A hairline rail with the current section marked on it — position in
          the article, not a second menu competing with the sidebar. */}
      <ul className="m-0 flex list-none flex-col border-hairline border-s p-0">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              aria-current={active === heading.id ? "location" : undefined}
              className={cn(
                "-ms-px block border-s-2 py-1.5 ps-3 text-ui no-underline transition-colors duration-micro",
                active === heading.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
              href={`#${heading.id}`}
            >
              <span dir="auto">{heading.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
