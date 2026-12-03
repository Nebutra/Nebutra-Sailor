import { getTranslations } from "next-intl/server";
import { SITE, type SiteTranslator } from "@/content/site";
import { SectionHeading } from "./section-heading";
import { StarterIcon } from "./starter-icon";

export async function StarterFeatures({ locale }: { locale: string }) {
  const { features } = SITE;
  const t = (await getTranslations({
    locale,
    namespace: "site.features",
  })) as unknown as SiteTranslator;
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20"
    >
      <div className="mx-auto max-w-content">
        <SectionHeading id="features-title" align="start" title={t("title")} lead={t("lead")} />
        <div className="mt-10 grid gap-px overflow-hidden rounded-[var(--radius-xl)] border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {features.items.map((item) => (
            <div key={item.icon} className="bg-card p-6 md:p-7">
              <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-md)] border border-border bg-muted/40 text-foreground">
                <StarterIcon name={item.icon} size={18} />
              </span>
              <h3 className="mt-4 text-base text-foreground">{t(`items.${item.icon}.title`)}</h3>
              <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
                {t(`items.${item.icon}.body`)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
