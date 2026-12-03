import { brand } from "@nebutra/brand/metadata";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { External as ExternalLink } from "@nebutra/icons";
import { getImageUrl } from "@nebutra/sanity/image";
import { getShowcaseProjects } from "@nebutra/sanity/queries";
import { AnimateIn, AnimateInGroup } from "@nebutra/ui/components";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { type Locale, routing } from "@/i18n/routing";
import { PUBLIC_DOCS_BASE_URL } from "@/lib/docs-links";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { ACME_SITE, ROUTES } from "@/nebutra/routes";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ lang: locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(routing.locales, lang)) return {};
  const t = await getTranslations({ locale: lang, namespace: "showcasePage" });
  return buildPageMetadata({
    title: t("meta.title"),
    description: t("meta.description"),
    path: "/showcase",
    locale: lang as Locale,
  });
}

interface ShowcaseProject {
  _id: string;
  name: string;
  slug: { current: string };
  url: string;
  description?: string;
  logo?: { asset: { _ref: string } };
  screenshot?: { asset: { _ref: string } };
  category?: string;
  featured?: boolean;
}

/** `messages.showcasePage.categories` key for each CMS category slug. */
const CATEGORY_KEYS: Record<string, string> = {
  saas: "saas",
  ecommerce: "ecommerce",
  ai: "ai",
  devtools: "devtools",
  marketing: "marketing",
  other: "other",
};

type BuiltWithSurface = {
  id: "nebutra" | "studio" | "design" | "docs" | "acme";
  href: string;
  host: string;
  external?: true;
};

const BUILT_WITH_SURFACES: readonly BuiltWithSurface[] = [
  {
    id: "nebutra",
    href: ROUTES.home,
    host: brand.domains.landing,
  },
  {
    id: "studio",
    href: ROUTES.studio,
    host: `${brand.domains.landing}/sailor/studio`,
  },
  {
    id: "design",
    href: getBrandOrigin("design"),
    host: new URL(getBrandOrigin("design")).host,
    external: true,
  },
  {
    id: "docs",
    href: PUBLIC_DOCS_BASE_URL,
    host: `${brand.domains.landing}/docs`,
    external: true,
  },
  {
    id: "acme",
    href: ACME_SITE,
    host: new URL(ACME_SITE).host,
    external: true,
  },
];

async function getShowcaseProjectsSafe(): Promise<ShowcaseProject[]> {
  if (process.env.E2E_SKIP_CMS === "1") return [];

  return getShowcaseProjects().catch(() => [] as ShowcaseProject[]);
}

export default async function ShowcasePage({ params }: { params: Promise<{ lang: string }> }) {
  "use cache";
  cacheLife("hours");

  const { lang } = await params;
  if (!hasLocale(routing.locales, lang)) return null;
  setRequestLocale(lang as Locale);

  const t = (await getTranslations({
    locale: lang,
    namespace: "showcasePage",
  })) as unknown as (key: string, values?: Record<string, string>) => string;
  const projects = await getShowcaseProjectsSafe();

  return (
    <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-32 pb-24 sm:px-6">
      <AnimateIn preset="fadeUp" ssrSafe>
        <div className="text-center">
          <h1 className="text-4xl tracking-tight text-foreground sm:text-5xl">{t("title")}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">{t("lead")}</p>
        </div>
      </AnimateIn>

      {projects.length > 0 ? (
        <AnimateInGroup stagger="normal" className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <AnimateIn key={project._id} preset="fadeUp">
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block overflow-hidden rounded-[var(--radius-xl)] border border-border bg-card transition-[border-color,box-shadow] duration-flow ease-out hover:border-foreground/25 hover:shadow-ambient-sm"
              >
                {project.screenshot?.asset ? (
                  <div className="relative aspect-video overflow-hidden bg-muted">
                    <Image
                      src={getImageUrl(project.screenshot, { width: 600, height: 340 })}
                      alt={project.name}
                      fill
                      className="object-cover transition-transform duration-150 group-hover:-translate-y-px"
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-video items-center justify-center bg-muted">
                    {project.logo?.asset ? (
                      <Image
                        src={getImageUrl(project.logo, { width: 120, height: 120 })}
                        alt={project.name}
                        width={60}
                        height={60}
                        className="opacity-60"
                      />
                    ) : (
                      <span className="text-3xl font-bold text-muted-foreground">
                        {project.name[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                )}

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm text-foreground">{project.name}</h2>
                    <ExternalLink
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                    />
                  </div>
                  {project.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                      {project.description}
                    </p>
                  )}
                  <div className="mt-3 flex items-center gap-2">
                    {project.category && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {CATEGORY_KEYS[project.category]
                          ? t(`categories.${CATEGORY_KEYS[project.category]}`)
                          : project.category}
                      </span>
                    )}
                    {project.featured && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {t("featured")}
                      </span>
                    )}
                  </div>
                </div>
              </a>
            </AnimateIn>
          ))}
        </AnimateInGroup>
      ) : null}

      {/* Real live production surfaces built on Sailor */}
      <section className={projects.length > 0 ? "mt-20 border-t border-border pt-16" : "mt-16"}>
        <div className="max-w-2xl">
          <h2 className="font-heading text-2xl tracking-tight text-foreground">
            {t("builtWith.heading")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {t("builtWith.body")}
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {BUILT_WITH_SURFACES.map((surface) => (
            <BuiltWithCard
              key={surface.id}
              surface={surface}
              category={t(`builtWith.items.${surface.id}.category`)}
              name={t(`builtWith.items.${surface.id}.name`)}
              description={t(`builtWith.items.${surface.id}.description`)}
            />
          ))}
        </div>
      </section>
    </main>
  );
}

function BuiltWithCard({
  surface,
  category,
  name,
  description,
}: {
  surface: BuiltWithSurface;
  category: string;
  name: string;
  description: string;
}) {
  const cardClass =
    "group block h-full overflow-hidden rounded-[var(--radius-xl)] border border-border bg-card transition-[border-color,box-shadow] duration-flow ease-out hover:border-foreground/25 hover:shadow-ambient-sm";

  const content = (
    <div className="flex h-full flex-col justify-between p-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {category}
          </span>
          <ExternalLink
            aria-hidden="true"
            className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
          />
        </div>
        <h3 className="mt-4 font-heading text-lg tracking-tight text-foreground">{name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <p
        className="mt-6 border-t border-border/60 pt-4 font-mono text-xs text-muted-foreground transition-colors group-hover:text-foreground"
        translate="no"
      >
        {surface.host}
      </p>
    </div>
  );

  return surface.external ? (
    <a href={surface.href} target="_blank" rel="noopener noreferrer" className={cardClass}>
      {content}
    </a>
  ) : (
    <Link href={surface.href} className={cardClass}>
      {content}
    </Link>
  );
}
