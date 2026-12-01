"use client";

/**
 * On-this-page, read out of the rendered article.
 *
 * Every `Section` gives its heading an id derived from its own title, this
 * finds them after mount, separates any trailing numeric count badge (`<span>`)
 * so `"Core"` and `"38"` never concatenate into `"Core38"`, and hides on pages
 * with fewer than two sections.
 */

import { cn } from "@nebutra/ui/utils";
import { usePathname } from "next/navigation";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";

interface Heading {
  id: string;
  text: string;
  count?: string;
}

export function extractHeading(node: HTMLElement): Heading {
  const id = node.parentElement?.id ?? "";
  const directSpans = [...node.querySelectorAll<HTMLElement>(":scope > span")];
  const lastSpan = directSpans[directSpans.length - 1];
  const trailingCount = lastSpan?.textContent?.trim() ?? "";

  if (lastSpan && /^\d+$/.test(trailingCount)) {
    const clone = node.cloneNode(true) as HTMLElement;
    const cloneSpans = clone.querySelectorAll(":scope > span");
    cloneSpans[cloneSpans.length - 1]?.remove();
    return {
      id,
      text: clone.textContent?.trim() ?? "",
      count: trailingCount,
    };
  }

  return {
    id,
    text: node.textContent?.trim() ?? "",
  };
}

export function PageToc() {
  const pathname = usePathname();
  const { locale, t } = useDesignLocale();
  const [headings, setHeadings] = React.useState<Heading[]>([]);
  const [active, setActive] = React.useState<string>("");

  // Keyed on pathname and locale: re-reads headings when routes or language change.
  React.useEffect(() => {
    const routeKey = `${pathname}:${locale}`;
    const scan = () => {
      if (!routeKey) return;
      const found = [...document.querySelectorAll<HTMLElement>("main section[id] > h2")].map(
        extractHeading,
      );
      const usable = found.filter((heading) => heading.id && heading.text);
      setHeadings(usable);
      setActive((current) =>
        usable.some((heading) => heading.id === current) ? current : (usable[0]?.id ?? ""),
      );
    };

    scan();
    const frame = window.requestAnimationFrame(scan);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, locale]);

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
      aria-label={t("On this page", "本页目录")}
      className="sticky top-16 hidden max-h-[calc(100dvh-4rem)] w-56 shrink-0 flex-col self-start overflow-y-auto py-12 pe-6 xl:flex"
    >
      <span className="pb-3 font-medium text-foreground text-sm">
        {t("On this page", "本页目录")}
      </span>
      <ul className="m-0 flex list-none flex-col border-hairline border-s p-0">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              aria-current={active === heading.id ? "location" : undefined}
              className={cn(
                "-ms-px flex items-baseline justify-between gap-2 border-s-2 py-1.5 ps-3 text-ui no-underline transition-colors duration-micro",
                active === heading.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
              href={`#${heading.id}`}
            >
              <span className="min-w-0 truncate">{heading.text}</span>
              {heading.count ? (
                <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                  {heading.count}
                </span>
              ) : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
