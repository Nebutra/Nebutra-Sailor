import { ArrowLeft } from "@nebutra/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LocaleText } from "@/components/locale-provider";
import { ShowcaseDemoView } from "@/components/showcase-demo-view";
import { GraduationChecklist } from "@/components/showcase-graduation";
import {
  CATEGORY_TITLE_ZH,
  StatusBadge,
  TIER_TITLE,
  TIER_TITLE_ZH,
} from "@/components/showcase-status";
import { blockedFor, showcaseItem, showcaseItems } from "@/lib/showcase";
import { readDemoSource } from "@/lib/showcase-source";
import { SITE_NAME } from "@/lib/site";

/**
 * Prerendered like the component pages: `readDemoSource` touches the filesystem,
 * so there is no dynamic request API here on purpose.
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return showcaseItems().map((item) => ({ id: item.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const item = showcaseItem(id);
  if (!item) return {};
  return { title: `${item.title} — Showcase — ${SITE_NAME}` };
}

export default async function ShowcaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = showcaseItem(id);
  if (!item) notFound();

  const categoryZh = CATEGORY_TITLE_ZH[item.category] ?? item.category;

  return (
    <div className="flex flex-col gap-10 pb-8">
      <header className="flex flex-col gap-4 border-hairline border-b pt-10 pb-8">
        <Link
          className="inline-flex w-fit items-center gap-1.5 text-muted-foreground text-sm no-underline underline-offset-4 hover:text-foreground hover:underline"
          href={`/showcase?tier=${item.tier}`}
        >
          <ArrowLeft aria-hidden="true" className="rtl:rotate-180" size={14} />
          <LocaleText
            en={`Showcase · ${TIER_TITLE[item.tier]}`}
            zh={`展厅 · ${TIER_TITLE_ZH[item.tier]}`}
          />
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-4xl text-foreground tracking-display [font-weight:var(--font-weight-heading,600)]">
            {item.title}
          </h1>
          <StatusBadge status={item.status} />
        </div>
        <p className="m-0 font-mono text-muted-foreground text-sm">
          {item.import} · <LocaleText en={item.category} zh={categoryZh} />
        </p>
        {item.status === "lab" ? (
          <p className="m-0 max-w-2xl text-neutral-11 text-sm leading-relaxed">
            <LocaleText
              en="Incubating in the Lab — available here at full 1:1 scale for visual evaluation while remaining Expressive readiness checks are completed."
              zh="当前处于孵化实验室（Lab）阶段——在此提供 1:1 独立舞台预览供设计评估，待通过全部表现力门禁后正式晋升生产层。"
            />
          </p>
        ) : null}
      </header>

      {item.audit && item.status === "lab" ? (
        <section className="flex max-w-2xl flex-col gap-3" id="graduation">
          <h2 className="m-0 text-foreground text-lg">
            <LocaleText en="Expressive readiness checks" zh="表现力层晋升门禁" />
          </h2>
          <GraduationChecklist audit={item.audit} />
        </section>
      ) : null}

      <section className="flex flex-col gap-6" id="demos">
        <h2 className="m-0 text-foreground text-lg">
          <LocaleText
            en={item.variants > 1 ? `${item.variants} live specimens` : "Live specimen"}
            zh={item.variants > 1 ? `${item.variants} 组实时示例` : "实时示例"}
          />
        </h2>
        {item.demos.map((demoId) => (
          <ShowcaseDemoView
            blockedReason={
              blockedFor(demoId)?.kind === "global" ? (blockedFor(demoId)?.reason ?? null) : null
            }
            code={readDemoSource(demoId)}
            id={demoId}
            key={demoId}
          />
        ))}
      </section>
    </div>
  );
}
