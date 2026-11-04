import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { previewHref, TEMPLATES, templatesByCategory } from "@/lib/templates";
import { TemplateThumb } from "./_components/template-thumb";

export const metadata: Metadata = {
  title: `Templates — ${SITE_NAME}`,
  description:
    "Whole product pages built only from the system: dashboards, lists, forms, detail pages, results and account screens, each one file you can copy.",
};

/**
 * The page templates, grouped the way a product needs them. Every thumbnail is
 * the live page in a scaled frame, so it is in whatever language, mode and
 * direction the site is in right now.
 */
export default function TemplatesPage() {
  const groups = templatesByCategory().filter((group) => group.templates.length > 0);

  return (
    <div className="flex flex-col gap-12 pb-12">
      <header className="flex max-w-3xl flex-col gap-4 pt-12">
        <h1 className="text-4xl text-foreground tracking-display [font-weight:var(--font-weight-heading,600)]">
          Templates
        </h1>
        <p className="text-lg text-neutral-11">
          {TEMPLATES.length} whole pages of a product, made only from the components on this site:
          the dashboard, the list with its empty state, the form from its first field to its submit
          bar. Each is one file to copy into your app.
        </p>
        <nav aria-label="Template categories">
          <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm">
            {groups.map(({ category, templates }) => (
              <li key={category.id}>
                <a
                  className="text-muted-foreground underline decoration-border underline-offset-4 transition-colors duration-micro hover:text-foreground hover:decoration-foreground"
                  href={`#${category.id}`}
                >
                  {category.title}
                  <span className="ms-1 text-muted-foreground tabular-nums">
                    {templates.length}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {groups.map(({ category, templates }) => (
        <section
          aria-labelledby={`${category.id}-title`}
          className="flex scroll-mt-24 flex-col gap-5"
          id={category.id}
          key={category.id}
        >
          <div className="flex max-w-2xl flex-col gap-1">
            <h2 className="text-foreground text-lg" id={`${category.id}-title`}>
              {category.title}
            </h2>
            <p className="m-0 text-neutral-11 text-sm">{category.blurb}</p>
          </div>
          {/* Two across: no group holds more than two pages, and a wider
              thumbnail is one you can read. */}
          <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2">
            {templates.map((template) => (
              <li
                className="group relative flex flex-col overflow-hidden rounded-lg border border-hairline bg-card shadow-xs transition-[border-color,box-shadow] duration-micro hover:border-border hover:shadow-sm"
                key={template.slug}
              >
                <TemplateThumb
                  className="border-hairline border-b"
                  src={previewHref(template.slug)}
                  title={template.title}
                />
                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="m-0 text-base text-foreground">
                      <Link
                        className="text-foreground no-underline after:absolute after:inset-0"
                        href={`/templates/${template.slug}`}
                      >
                        {template.title}
                      </Link>
                    </h3>
                    {template.variants ? (
                      <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                        {template.variants.length} variants
                      </span>
                    ) : null}
                  </div>
                  <p className="m-0 text-neutral-11 text-sm">{template.blurb}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
