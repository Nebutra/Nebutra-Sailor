/**
 * One section of a component page.
 *
 * Same DOM contract as the token pages' Section — `section[id] > h2` — because
 * the on-this-page rail reads headings out of the rendered article.
 *
 * The heading stays a direct child of the section, so the rail can read it. The
 * body — note and content — comes in through AnimateIn once it scrolls into
 * view: every section on every page enters the same way, and reduced motion
 * falls back to a fade inside the primitive.
 */

import { AnimateIn } from "@nebutra/ui/components";
import type { ReactNode } from "react";
import { LocaleText } from "@/components/locale-provider";

/** Full-bleed band inside the article column: the hairline runs rail to rail. */
export const BAND = "-mx-4 px-4 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12";

const SECTION_TITLES_ZH: Record<string, string> = {
  Playground: "交互演练场",
  States: "状态矩阵",
  Examples: "用法示例",
  API: "API 属性",
};

export function sectionSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ComponentSection({
  title,
  titleZh,
  note,
  children,
}: {
  title: string;
  titleZh?: string | undefined;
  note?: ReactNode;
  children: ReactNode;
}) {
  const id = sectionSlug(title);
  const resolvedZh = titleZh ?? SECTION_TITLES_ZH[title];

  return (
    <section className={`${BAND} scroll-mt-20 border-hairline border-t py-10`} id={id}>
      <h2
        className="m-0 text-balance text-2xl text-foreground leading-heading tracking-heading"
        id={`${id}-heading`}
      >
        {resolvedZh ? <LocaleText en={title} zh={resolvedZh} /> : title}
      </h2>
      <AnimateIn inView preset="fadeUp">
        {note ? (
          <div className="mt-2.5 mb-7 max-w-3xl space-y-3 text-base text-neutral-11 [&_p]:m-0">
            {note}
          </div>
        ) : (
          <div className="mb-7" />
        )}
        {children}
      </AnimateIn>
    </section>
  );
}
