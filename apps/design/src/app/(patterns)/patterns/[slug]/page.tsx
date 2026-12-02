import { ArrowUpRight } from "@nebutra/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LocaleText } from "@/components/locale-provider";
import { PatternSpecimen } from "@/components/pattern-specimen";
import { COMPONENTS } from "@/lib/components/registry";
import { PATTERNS, PATTERNS_BY_SLUG } from "@/lib/pattern-data";
import { verifyCast } from "@/lib/patterns";
import { Mono, Note, PageHeader, Section } from "../../../(tokens)/tokens/_components/primitives";

export const dynamicParams = false;

export function generateStaticParams() {
  return PATTERNS.map((pattern) => ({ slug: pattern.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pattern = PATTERNS_BY_SLUG.get(slug);
  if (!pattern) return {};
  return { title: `${pattern.title} — Patterns`, description: pattern.intro };
}

function componentHref(exportName: string): string | null {
  const match = COMPONENTS.find(
    (entry) => entry.name === exportName || entry.covers.includes(exportName),
  );
  return match ? `/components/${match.slug}` : null;
}

export default async function PatternPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pattern = PATTERNS_BY_SLUG.get(slug);
  if (!pattern) notFound();

  const cast = verifyCast(pattern.cast);

  return (
    <div>
      <PageHeader
        eyebrow={`patterns / ${pattern.slug}`}
        title={pattern.title}
        titleZh={pattern.titleZh}
      >
        <p>
          <LocaleText en={pattern.intro} zh={pattern.introZh} />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="Interact with the live controls below — every surface responds to the active design language and color mode."
              zh="直接操作下方真实组件沙盒——所有形态、色彩与微动效均实时跟随当前设计语言与亮暗主题。"
            />
          </p>
        }
        title="Interactive sandbox"
        titleZh="实时交互沙盒"
      >
        <PatternSpecimen slug={pattern.slug} />
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Clear boundaries between sibling components so product screens stay predictable."
              zh="明确相邻组件的职责边界，让全产品线的交互体验保持高度一致。"
            />
          </p>
        }
        title="Selection guide"
        titleZh="选型决策指南"
      >
        <div className="grid gap-4 md:grid-cols-2">
          {pattern.rows.map((row) => (
            <div
              className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5"
              key={row.subject}
            >
              <div>
                <h3 className="m-0 font-mono text-base text-foreground">
                  {row.subjectZh ? <LocaleText en={row.subject} zh={row.subjectZh} /> : row.subject}
                </h3>
              </div>

              <div className="flex flex-col gap-3">
                <div className="rounded-md border border-border/70 bg-background p-3">
                  <span className="inline-flex items-center gap-1.5 font-medium text-2xs text-success-strong uppercase tracking-wider">
                    <span className="size-1.5 rounded-full bg-success" />
                    <LocaleText en="Use when" zh="适用场景" />
                  </span>
                  <p className="m-0 mt-1 text-foreground text-xs leading-relaxed">
                    <LocaleText en={row.use} zh={row.useZh} />
                  </p>
                </div>

                {row.not ? (
                  <div className="rounded-md border border-border/60 bg-muted/40 p-3">
                    <span className="inline-flex items-center gap-1.5 font-medium text-2xs text-muted-foreground uppercase tracking-wider">
                      <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                      <LocaleText en="Avoid when" zh="规避误用" />
                    </span>
                    <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
                      <LocaleText en={row.not} zh={row.notZh ?? row.not} />
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {pattern.note ? (
          <div className="mt-5">
            <Note>
              <LocaleText en={pattern.note} zh={pattern.noteZh ?? pattern.note} />
            </Note>
          </div>
        ) : null}
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Verified exports from @nebutra/ui powering this pattern. Click any documented component to inspect its full API."
              zh="支撑本模式的 @nebutra/ui 真实导出组件，点击任意已归档组件可直达其完整 API 与状态页。"
            />
          </p>
        }
        title="Related components"
        titleZh="关联组件原语"
      >
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {cast
            .filter((entry) => entry.exists)
            .map((entry) => {
              const href = componentHref(entry.name);
              return (
                <li key={entry.name}>
                  {href ? (
                    <Link
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 font-mono text-foreground text-xs no-underline transition-colors duration-micro hover:border-input hover:bg-muted"
                      href={href}
                    >
                      {entry.name}
                      <ArrowUpRight aria-hidden className="size-3 text-muted-foreground" />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center rounded-md border border-border/70 bg-muted/50 px-3 py-1.5">
                      <Mono>{entry.name}</Mono>
                    </span>
                  )}
                </li>
              );
            })}
        </ul>
      </Section>
    </div>
  );
}
