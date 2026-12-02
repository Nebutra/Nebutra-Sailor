import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import { assertStillMissing, fontStacks, leading, tracking, typeScale } from "@/lib/tokens";
import { PageHeader, Section, Table } from "../_components/primitives";
import { CollapsibleRawDrawer, CopyTokenPill } from "../_components/token-interactive";
import { SimpleRow, SimpleTableHead } from "../_components/token-rows";

export const metadata: Metadata = {
  title: "Type — Foundations",
  description: "Font stacks, optical type scale, letter-spacing, and line-height pairings.",
};

const STACK_LABELS: Record<string, { en: string; zh: string }> = {
  "font-sans": { en: "UI & body sans", zh: "界面与正文无衬线" },
  "font-heading": { en: "Display & headings", zh: "标题与品牌展示" },
  "font-mono": { en: "Code & tabular metrics", zh: "代码与等宽指标" },
  "font-cn": { en: "CJK editorial fallback", zh: "中文排版字体栈" },
};

export default function TypePage() {
  assertStillMissing("light");

  const stacks = fontStacks("light");
  const scale = typeScale("light");
  const trackingSteps = tracking("light");
  const leadingSteps = leading("light");

  return (
    <div>
      <PageHeader eyebrow="tokens / type" title="Type" titleZh="字体排印">
        <p>
          <LocaleText
            en="Four font stacks paired with optical tracking and tabular numerals so Latin UI, CJK prose, and live metrics align on one baseline."
            zh="四套字体栈配合光学字距与等宽数字，让西文界面、中文段落与实时数据在同一基线上清晰对齐。"
          />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="Latin glyphs and numerals render in the primary geometric face first, falling through cleanly to CJK faces for Chinese characters."
              zh="西文与数字优先由几何无衬线字体渲染，中文字符自动回落至匹配的中文黑体栈。"
            />
          </p>
        }
        title="Font stacks"
        titleZh="字体家族栈"
      >
        <div className="grid gap-4 md:grid-cols-2">
          {stacks.map((stack) => {
            const cssVar = stack.token.cssVar ?? "";
            const label = STACK_LABELS[cssVar];
            const copyTarget = stack.use.utility ?? `var(--${cssVar})`;
            return (
              <div
                className="flex flex-col justify-between gap-4 rounded-lg border border-hairline bg-card p-5"
                key={cssVar}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-muted-foreground text-xs">
                    {label ? <LocaleText en={label.en} zh={label.zh} /> : `--${cssVar}`}
                  </span>
                  <CopyTokenPill value={copyTarget} />
                </div>
                <div style={{ fontFamily: `var(--${cssVar})` }}>
                  <p className="m-0 text-2xl text-foreground tracking-tight">
                    Ship calm, legible interfaces
                  </p>
                  <p className="m-0 mt-2 text-muted-foreground text-sm tabular-nums">
                    清晰克制的界面排版 · 0123456789 · 99.98%
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <CollapsibleRawDrawer
          count={stacks.length}
          labelEn="Inspect full font-family declarations"
          labelZh="查看完整字体回退栈声明"
        >
          <Table>
            <SimpleTableHead valueLabel="Font stack" valueLabelZh="字体栈" />
            <tbody>
              {stacks.map((item, index) => (
                <SimpleRow index={index} item={item} key={item.token.cssVar} />
              ))}
            </tbody>
          </Table>
        </CollapsibleRawDrawer>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Each step bundles font-size, line-height, and optical tracking — tightening at display sizes and opening slightly at micro sizes."
              zh="每一级字号同时绑定行高与光学字距——大标题适度收紧字距，微字号适度放宽以保持呼吸感。"
            />
          </p>
        }
        title="Type scale"
        titleZh="字号与行高阶梯"
      >
        <div className="divide-y divide-hairline rounded-lg border border-hairline bg-card">
          {scale.map((step) => (
            <div
              className="grid items-baseline gap-3 px-4 py-3.5 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-6 sm:px-5"
              key={step.step}
            >
              <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-start sm:gap-1">
                <CopyTokenPill value={step.utility} />
                <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                  {step.size.resolved} · {step.leading.resolved} · {step.tracking.resolved}
                </span>
              </div>
              <p
                className="m-0 truncate text-foreground"
                style={{
                  fontSize: `var(--${step.size.cssVar})`,
                  lineHeight: `var(--${step.leading.cssVar})`,
                  letterSpacing: `var(--${step.tracking.cssVar})`,
                }}
              >
                <LocaleText
                  en="Design tokens & headless primitives · 0123"
                  zh="现代设计令牌与无头原语体系 · Type system"
                />
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Dedicated tracking and leading tokens for custom display headers and dense data surfaces."
              zh="用于大尺寸标题与高密度数据面板的独立字距和行高令牌。"
            />
          </p>
        }
        title="Tracking & leading"
        titleZh="字距与行高微调"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            {trackingSteps.map((step) => {
              const cssVar = step.token.cssVar ?? "";
              return (
                <div className="rounded-lg border border-hairline bg-card p-5" key={cssVar}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-muted-foreground text-xs tabular-nums">
                      {step.token.resolved}
                    </span>
                    <CopyTokenPill value={step.use.utility ?? `var(--${cssVar})`} />
                  </div>
                  <p
                    className="m-0 font-semibold text-2xl text-foreground"
                    style={{ letterSpacing: step.token.resolved }}
                  >
                    <LocaleText en="Optical headline tracking" zh="光学标题字距校准" />
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-3">
            {leadingSteps.map((step) => {
              const cssVar = step.token.cssVar ?? "";
              return (
                <div className="rounded-lg border border-hairline bg-card p-5" key={cssVar}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-muted-foreground text-xs tabular-nums">
                      {step.token.resolved}
                    </span>
                    <CopyTokenPill value={step.use.utility ?? `var(--${cssVar})`} />
                  </div>
                  <p
                    className="m-0 font-semibold text-foreground text-xl"
                    style={{ lineHeight: step.token.resolved }}
                  >
                    <LocaleText
                      en={
                        <>
                          Multi-line headings stay cohesive
                          <br />
                          when wrapped across narrow viewports
                        </>
                      }
                      zh={
                        <>
                          多行折行标题在窄视口下依然保持
                          <br />
                          紧凑且舒适的垂直视觉节奏
                        </>
                      }
                    />
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <CollapsibleRawDrawer
          count={trackingSteps.length + leadingSteps.length}
          labelEn="Inspect tracking & leading raw tokens"
          labelZh="查看字距与行高底层令牌表"
        >
          <Table>
            <SimpleTableHead />
            <tbody>
              {[...trackingSteps, ...leadingSteps].map((item, index) => (
                <SimpleRow index={index} item={item} key={item.token.cssVar} />
              ))}
            </tbody>
          </Table>
        </CollapsibleRawDrawer>
      </Section>
    </div>
  );
}
