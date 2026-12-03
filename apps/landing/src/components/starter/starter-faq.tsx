import { getTranslations } from "next-intl/server";
import { SITE, type SiteTranslator } from "@/content/site";
import { SectionHeading } from "./section-heading";
import { StarterFaqList } from "./starter-faq-list";

/** The questions from messages/en.json → site.faq, rendered with the shared Accordion primitive. */
export async function StarterFaq({ locale, level = 2 }: { locale: string; level?: 1 | 2 }) {
  const { faq } = SITE;
  const t = (await getTranslations({ locale, namespace: "site.faq" })) as unknown as SiteTranslator;
  const items = faq.items.map((item) => ({
    id: item.id,
    question: t(`items.${item.id}.q`),
    answer: t(`items.${item.id}.a`),
  }));

  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20"
    >
      <div className="mx-auto grid max-w-content gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <SectionHeading
          id="faq-title"
          level={level}
          align="start"
          title={t("title")}
          lead={t("lead")}
        />
        <StarterFaqList items={items} />
      </div>
    </section>
  );
}
