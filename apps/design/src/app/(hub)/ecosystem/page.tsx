import type { Metadata } from "next";
import { EcosystemCard, StatusBadge } from "@/components/ecosystem-card";
import { LocaleText } from "@/components/locale-provider";
import { type Audience, ECOSYSTEM, type EcosystemStatus } from "@/lib/ecosystem";
import { SITE_NAME } from "@/lib/site";
import { PageHeader, Section } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Ecosystem",
  description: `Interactive tools, packages, and agent endpoints around ${SITE_NAME}.`,
};

const MEANING: Record<EcosystemStatus, { en: string; zh: string }> = {
  live: {
    en: "Production-ready and available at its link today.",
    zh: "已正式上线，可直接打开使用。",
  },
  beta: {
    en: "Live and usable today, with active surface refinements.",
    zh: "已在线开放体验，功能细节持续演进。",
  },
  planned: {
    en: "On the roadmap — listed transparently with no placeholder link.",
    zh: "路线图规划中——透明公示，不设空壳占位链接。",
  },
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
    noteEn: "Explore design languages, build accessible colour scales, and tune motion physics.",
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

export default function EcosystemPage() {
  const count = (status: EcosystemStatus) =>
    ECOSYSTEM.filter((item) => item.status === status).length;

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/ecosystem" title="Ecosystem" titleZh="生态工具与状态">
        <p>
          <LocaleText
            en={`Everything surrounding the component library — ${count("live")} live, ${count("beta")} in beta, and ${count("planned")} on the roadmap.`}
            zh={`围绕核心组件库构建的完整工具链——当前 ${count("live")} 项已上线、${count("beta")} 项测试中、${count("planned")} 项规划中。`}
          />
        </p>
      </PageHeader>

      <Section title="Status legend" titleZh="状态说明">
        <dl className="m-0 grid gap-x-8 gap-y-6 sm:grid-cols-3">
          {(["live", "beta", "planned"] as const).map((status) => (
            <div className="flex flex-col gap-2 border-border border-t pt-4" key={status}>
              <dt className="flex items-center gap-2">
                <StatusBadge status={status} />
                <span className="text-muted-foreground text-xs tabular-nums">
                  {count(status)} / {ECOSYSTEM.length}
                </span>
              </dt>
              <dd className="m-0 text-neutral-11 text-sm leading-relaxed">
                <LocaleText en={MEANING[status].en} zh={MEANING[status].zh} />
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      {AUDIENCES.map((audience) => {
        const items = ECOSYSTEM.filter((item) => item.audience[0] === audience.id);
        return (
          <Section
            key={audience.id}
            note={
              <p>
                <LocaleText en={audience.noteEn} zh={audience.noteZh} />
              </p>
            }
            title={audience.titleEn}
            titleZh={audience.titleZh}
          >
            <div className="grid border-border border-t border-s sm:grid-cols-2 lg:grid-cols-3 [&>*]:border-border [&>*]:border-e [&>*]:border-b">
              {items.map((item) => (
                <EcosystemCard item={item} key={item.id} showBasis />
              ))}
            </div>
          </Section>
        );
      })}
    </div>
  );
}
