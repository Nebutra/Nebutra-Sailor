import { EcosystemCard, StatusBadge } from "@/components/ecosystem-card";
import { EcosystemTabs } from "@/components/home-visuals";
import {
  type Audience,
  ECOSYSTEM,
  ECOSYSTEM_PRODUCTS,
  type EcosystemStatus,
  ecosystemItem,
} from "@/lib/ecosystem";
import { localizeEcosystemItem } from "@/lib/i18n/content";
import { fill } from "@/lib/i18n/format";
import { type Locale, localizePath } from "@/lib/i18n/locale";
import { pageMessages, shellMessages } from "@/lib/i18n/messages";
import { measure } from "@/lib/site-stats";
import { PageHeader, sectionId } from "../../(tokens)/tokens/_components/primitives";
import { EnglishGroupMark, HubSection } from "./section";

const STATUSES = ["live", "beta", "planned"] as const satisfies readonly EcosystemStatus[];
const AUDIENCES = ["design", "develop", "agent"] as const satisfies readonly Audience[];

/**
 * Everything around the library, with how finished each piece is. Rendered
 * once per language (`(hub)/ecosystem/page.tsx`, `zh/ecosystem/page.tsx`).
 * Every status badge, the legend's and the cards', says its word in the page's
 * language.
 */
export function EcosystemBody({ locale }: { locale: Locale }) {
  const t = pageMessages(locale).ecosystem;
  const en = pageMessages("en").ecosystem;
  const status = shellMessages(locale).status;
  const items = ECOSYSTEM.map((item) => localizeEcosystemItem(item, locale));
  const count = (value: EcosystemStatus) =>
    ECOSYSTEM.filter((item) => item.status === value).length;
  const products = ECOSYSTEM_PRODUCTS.map((id) => localizeEcosystemItem(ecosystemItem(id), locale));
  // English says "a planned item"; the word is the badge's, lower-cased mid-sentence.
  const planned = locale === "en" ? status.planned.toLowerCase() : status.planned;

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow={localizePath("/ecosystem", locale)} title={t.title}>
        <p>
          {fill(t.lead, { live: count("live"), beta: count("beta"), planned: count("planned") })}
        </p>
      </PageHeader>

      <HubSection
        id={sectionId(en.products.title)}
        note={<p>{fill(t.products.note, { count: products.length })}</p>}
        title={t.products.title}
      >
        <EcosystemTabs iconCount={measure().icons} items={products} label={t.products.title} />
      </HubSection>

      <HubSection id={sectionId(en.labels.title)} title={t.labels.title}>
        <dl className="m-0 grid gap-x-8 gap-y-6 sm:grid-cols-3">
          {STATUSES.map((value) => (
            <div className="flex flex-col gap-2 border-border border-t pt-4" key={value}>
              <dt className="flex flex-wrap items-center gap-2">
                <StatusBadge label={status[value]} status={value} />
                <span className="text-muted-foreground text-xs tabular-nums">
                  {fill(t.labels.count, { count: count(value), total: ECOSYSTEM.length })}
                </span>
              </dt>
              <dd className="m-0 text-neutral-11 text-sm">{t.labels[value]}</dd>
            </div>
          ))}
        </dl>
      </HubSection>

      {AUDIENCES.map((audience) => {
        const copy = t.audiences[audience];
        const group = items.filter((item) => item.audience[0] === audience);
        return (
          <HubSection
            id={sectionId(en.audiences[audience].title)}
            key={audience}
            note={
              <p>
                {copy.note}
                <EnglishGroupMark hrefs={group.map((item) => item.href)} locale={locale} />
              </p>
            }
            title={copy.title}
          >
            {/* Left and top rules here, right and bottom on each cell: a short last row leaves clean space, not a filled-in grey slot. */}
            <div className="grid border-border border-t border-s sm:grid-cols-2 lg:grid-cols-3 [&>*]:border-border [&>*]:border-e [&>*]:border-b">
              {group.map((item) => (
                <EcosystemCard
                  item={item}
                  key={item.id}
                  showBasis
                  statusLabel={status[item.status]}
                />
              ))}
            </div>
          </HubSection>
        );
      })}

      <p className="m-0 max-w-3xl border-border border-t py-8 text-muted-foreground text-sm">
        {fill(t.footnote, { planned })}
      </p>
    </div>
  );
}
