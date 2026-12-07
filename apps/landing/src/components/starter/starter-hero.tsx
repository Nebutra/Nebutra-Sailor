import { brand } from "@nebutra/brand/metadata";
import { ArrowRight } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { getTranslations } from "next-intl/server";
import { SITE } from "@/content/site";
import { MaskedHeadline } from "@/shared/animation/masked-headline";
import { StarterAppWorkspace } from "./starter-app-workspace";
import { StarterLink } from "./starter-link";

/**
 * First screen for the starter template: left-aligned `max-w-wide` editorial
 * headline + actions paired with the real, zero-mock application shell frame
 * directly below so visitors see the exact multi-tenant SaaS workbench they
 * get out of the box across every Sailor Studio design language.
 */
export async function StarterHero({ locale }: { locale: string }) {
  const { hero } = SITE;
  const t = await getTranslations({ locale, namespace: "site.hero" });
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden px-4 pt-14 pb-12 md:px-6 md:pt-20 md:pb-16"
    >
      <div className="mx-auto max-w-wide">
        <div className="max-w-6xl text-start">
          <h1
            id="hero-title"
            className="font-heading text-balance text-4xl leading-tight tracking-tight text-foreground [font-weight:var(--font-weight-heading,500)] sm:text-5xl"
          >
            <MaskedHeadline locale={locale}>{t("pitch")}</MaskedHeadline>
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("body")}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="ink">
              <StarterLink href={hero.primary.href}>
                {t("primaryLabel")}
                <ArrowRight aria-hidden="true" />
              </StarterLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <StarterLink href={hero.secondary.href}>{t("secondaryLabel")}</StarterLink>
            </Button>
          </div>
        </div>

        <div className="mt-10 md:mt-12">
          <StarterAppWorkspace brandName={brand.name} embedded />
        </div>
      </div>
    </section>
  );
}
