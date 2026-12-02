import type { Metadata } from "next";
import type { ReactNode } from "react";
import { EcosystemCard, StatusBadge } from "@/components/ecosystem-card";
import { LocaleText } from "@/components/locale-provider";
import { type Audience, ECOSYSTEM, type EcosystemStatus } from "@/lib/ecosystem";
import { SITE_NAME } from "@/lib/site";
import { BAND, PageHeader } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Ecosystem",
  description: `Interactive tools, packages, and agent endpoints around ${SITE_NAME}.`,
};

const AUDIENCES: ReadonlyArray<{
  id: Audience;
  titleEn: string;
  titleZh: string;
  noteEn: string;
  noteZh: string;
}> = [
  {
    id: "design",
    titleEn: "For designers",
    titleZh: "面向设计师",
    noteEn: "Explore design languages, build accessible color scales, and tune motion physics.",
    noteZh: "探索设计语言预设、推演无障碍色阶与调试动效曲线。",
  },
  {
    id: "develop",
    titleEn: "For engineers",
    titleZh: "面向工程师",
    noteEn: "Published packages, shadcn-compatible registry endpoints, and full-scale blocks.",
    noteZh: "已发布源码包、兼容 shadcn 的注册表接口与真实业务区块。",
  },
  {
    id: "agent",
    titleEn: "For coding agents",
    titleZh: "面向编程 Agent",
    noteEn: "Structured plain-text indexes and skills so agents build without scraping HTML.",
    noteZh: "结构化纯文本索引与技能包，让 Agent 直接精准调用而非盲猜。",
  },
];

function HubSection({
  id,
  title,
  titleZh,
  note,
  children,
}: {
  id: string;
  title: string;
  titleZh: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${BAND} scroll-mt-20 border-hairline border-t py-11`} id={id}>
      <h2
        className="m-0 text-2xl text-foreground leading-heading tracking-heading"
        id={`${id}-heading`}
      >
        <LocaleText en={title} zh={titleZh} />
      </h2>
      {note ? (
        <div className="mt-2.5 mb-7 max-w-2xl space-y-2 text-neutral-11 text-sm leading-relaxed sm:text-base [&_p]:m-0">
          {note}
        </div>
      ) : (
        <div className="mb-7" />
      )}
      {children}
    </section>
  );
}

export default function EcosystemPage() {
  const count = (status: EcosystemStatus) =>
    ECOSYSTEM.filter((item) => item.status === status).length;

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/ecosystem" title="Ecosystem" titleZh="生态工具与索引">
        <p>
          <LocaleText
            en="Workbenches, published packages, and machine-readable agent endpoints surrounding the component library."
            zh="围绕核心组件库构建的交互工作台、已发布源码包与机器可读 Agent 接入点。"
          />
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {(["live", "beta", "planned"] as const).map((status) => (
            <span
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card px-3 py-1 text-xs"
              key={status}
            >
              <StatusBadge status={status} />
              <span className="font-mono text-muted-foreground tabular-nums">{count(status)}</span>
            </span>
          ))}
        </div>
      </PageHeader>

      {AUDIENCES.map((audience) => {
        const items = ECOSYSTEM.filter((item) => item.audience[0] === audience.id);
        const colsClass = items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
        const smRemainder = items.length % 2 === 1;
        const lgEmpty = items.length > 2 ? (3 - (items.length % 3)) % 3 : 0;

        return (
          <HubSection
            id={audience.id}
            key={audience.id}
            note={
              <p>
                <LocaleText en={audience.noteEn} zh={audience.noteZh} />
              </p>
            }
            title={audience.titleEn}
            titleZh={audience.titleZh}
          >
            <div
              className={`grid gap-px overflow-hidden rounded-lg border border-hairline bg-hairline ${colsClass}`}
            >
              {items.map((item) => (
                <EcosystemCard item={item} key={item.id} />
              ))}
              {smRemainder && items.length !== 2 ? (
                <div aria-hidden="true" className="hidden bg-background sm:block lg:hidden" />
              ) : null}
              {lgEmpty === 1 ? (
                <div aria-hidden="true" className="hidden bg-background lg:block" />
              ) : null}
              {lgEmpty === 2 ? (
                <div aria-hidden="true" className="hidden bg-background lg:col-span-2 lg:block" />
              ) : null}
            </div>
          </HubSection>
        );
      })}
    </div>
  );
}
