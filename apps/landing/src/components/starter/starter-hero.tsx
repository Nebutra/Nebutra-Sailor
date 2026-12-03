import { brand } from "@nebutra/brand/metadata";
import { ArrowRight } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { getTranslations } from "next-intl/server";
import { SITE } from "@/content/site";
import { MaskedHeadline } from "@/shared/animation/masked-headline";
import { StarterLink } from "./starter-link";
import { StarterProductPreview } from "./starter-product-preview";

/**
 * The first screen: your brand's name, the one-line pitch from
 * messages/en.json → site.hero, two calls to action and a live product frame.
 * Nothing sits above the name.
 *
 * Motion (Landing Motion System): the name rises out of its mask on first
 * paint and the product frame settles in after it — one timeline, CSS only,
 * so the pitch and buttons are readable and clickable from the first frame and
 * the page is complete with JavaScript off. Reduced motion: all at rest.
 */
export async function StarterHero({ locale }: { locale: string }) {
  const { hero } = SITE;
  const t = await getTranslations({ locale, namespace: "site.hero" });
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden px-4 pt-24 pb-12 md:px-6 md:pt-32 md:pb-16"
    >
      <div className="mx-auto flex max-w-text flex-col items-center text-center">
        <h1
          id="hero-title"
          className="font-heading text-balance text-4xl tracking-tight text-foreground [font-weight:var(--font-weight-heading,500)] sm:text-5xl md:text-6xl"
        >
          <MaskedHeadline locale={locale}>{brand.name}</MaskedHeadline>
        </h1>
        <p className="mt-4 max-w-2xl text-balance text-lg text-foreground/85 md:text-xl">
          {t("pitch")}
        </p>
        <p className="mx-auto mt-3 max-w-xl text-pretty text-sm text-muted-foreground md:text-base">
          {t("body")}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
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

      <StarterProductPreview brandName={brand.name} />
    </section>
  );
}
