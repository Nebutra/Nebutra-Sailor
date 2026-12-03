import { ArrowRight } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { getTranslations } from "next-intl/server";
import { SITE } from "@/content/site";
import { StarterLink } from "./starter-link";

export async function StarterCta({ locale }: { locale: string }) {
  const { cta } = SITE;
  const t = await getTranslations({ locale, namespace: "site.cta" });
  return (
    <section aria-labelledby="cta-title" className="px-4 py-12 md:px-6 md:py-16">
      <div className="mx-auto flex max-w-content flex-col gap-6 rounded-[var(--radius-xl)] border border-border bg-card p-7 md:flex-row md:items-center md:justify-between md:p-10">
        <div className="max-w-xl">
          <h2
            id="cta-title"
            className="font-heading text-balance text-2xl tracking-tight text-foreground [font-weight:var(--font-weight-heading,500)] md:text-3xl"
          >
            {t("title")}
          </h2>
          <p className="mt-2 text-pretty text-sm text-muted-foreground md:text-base">{t("body")}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Button asChild size="lg" variant="ink">
            <StarterLink href={cta.primary.href}>
              {t("primaryLabel")}
              <ArrowRight aria-hidden="true" />
            </StarterLink>
          </Button>
          <Button asChild size="lg" variant="outline">
            <StarterLink href={cta.secondary.href}>{t("secondaryLabel")}</StarterLink>
          </Button>
        </div>
      </div>
    </section>
  );
}
