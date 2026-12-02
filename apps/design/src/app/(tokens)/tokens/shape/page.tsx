import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import { assertStillMissing, breakpointSteps, containerSteps, radiusSteps } from "@/lib/tokens";
import { Mono, Note, PageHeader, Section, Table } from "../_components/primitives";
import { CollapsibleRawDrawer, CopyTokenPill } from "../_components/token-interactive";
import { SimpleRow, SimpleTableHead } from "../_components/token-rows";

export const metadata: Metadata = {
  title: "Shape & Space — Foundations",
  description:
    "Concentric corner geometry, semantic radius tokens, container measures, and responsive breakpoints.",
};

export default function ShapePage() {
  assertStillMissing("light");

  const radius = radiusSteps("light");
  const containers = containerSteps("light");
  const breakpoints = breakpointSteps("light");

  return (
    <div>
      <PageHeader eyebrow="tokens / shape" title="Shape & Space" titleZh="圆角与形态">
        <p>
          <LocaleText
            en="Semantic corner roles keep nested surfaces concentric across every design language, paired with content-driven container widths and Tailwind's 4px spatial grid."
            zh="语义圆角角色确保不同设计语言下的嵌套容器始终保持同心几何，配合内容导向的容器宽度与 4px 空间栅格。"
          />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="Use semantic radius utilities (rounded-panel, rounded-card, rounded-button) so outer shells and inner controls scale concentrically."
              zh="优先使用语义圆角类名（rounded-panel、rounded-card、rounded-button），让外层面板与内部控件始终保持内外同心。"
            />
          </p>
        }
        title="Corner geometry & radius ladder"
        titleZh="同心圆角几何与圆角阶梯"
      >
        {/* Live concentric nesting demonstration */}
        <div className="mb-6 rounded-panel border border-hairline bg-muted/50 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground text-xs">
              <LocaleText
                en="Concentric nesting in active design language (R_outer = R_inner + padding)"
                zh="当前设计语言下的同心嵌套示意（外圆角 = 内圆角 + 内边距）"
              />
            </span>
            <CopyTokenPill value="rounded-panel" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-hairline bg-card p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="font-medium text-foreground text-sm">
                <LocaleText en="Inner card surface" zh="内层卡片容器" />
              </span>
              <CopyTokenPill value="rounded-card" />
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 items-center rounded-button bg-primary px-3 font-medium text-primary-foreground text-xs">
                <LocaleText en="Action" zh="按钮圆角" />
              </span>
              <CopyTokenPill value="rounded-button" />
            </div>
          </div>
        </div>

        {/* Visual radius step cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {radius
            .filter((step) => step.token.resolved !== "0")
            .map((step) => {
              const cssVar = step.token.cssVar ?? "";
              const shortName = step.token.name.split(".").at(-1) ?? cssVar;
              const copyTarget = step.use.utility ?? `var(--${cssVar})`;
              return (
                <div
                  className="flex flex-col justify-between gap-3 rounded-lg border border-hairline bg-card p-4"
                  key={cssVar}
                >
                  <div
                    className="h-14 w-full border border-foreground/25 bg-secondary"
                    style={{ borderRadius: step.token.resolved }}
                  />
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium text-foreground text-xs">{shortName}</span>
                      <Mono className="text-muted-foreground">{step.token.resolved}</Mono>
                    </div>
                    <CopyTokenPill className="w-full" value={copyTarget} />
                  </div>
                </div>
              );
            })}
        </div>

        <CollapsibleRawDrawer
          count={radius.length}
          labelEn="Inspect full radius token table"
          labelZh="查看全部圆角令牌参数表"
        >
          <Table>
            <SimpleTableHead />
            <tbody>
              {radius.map((item, index) => (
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
              en="Three container measures sized by reading ergonomics rather than arbitrary viewport fractions."
              zh="按阅读与信息密度体验设定的三级最大容器宽度。"
            />
          </p>
        }
        title="Containers & breakpoints"
        titleZh="容器宽度与响应式断点"
      >
        <div className="space-y-4">
          {containers.map((step) => {
            const cssVar = step.token.cssVar ?? "";
            const copyTarget = step.use.utility ?? `var(--${cssVar})`;
            return (
              <div className="rounded-lg border border-hairline bg-card p-4" key={cssVar}>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <Mono>--{cssVar}</Mono>
                    <span className="font-mono text-muted-foreground text-xs tabular-nums">
                      {step.token.resolved}
                    </span>
                  </div>
                  <CopyTokenPill value={copyTarget} />
                </div>
                <div className="overflow-hidden rounded-sm bg-muted p-1">
                  <div
                    className="h-4 rounded-xs bg-primary/80"
                    style={{ maxWidth: step.token.resolved }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {breakpoints.map((bp) => {
            const cssVar = bp.token.cssVar ?? "";
            const name = bp.token.name.split(".").at(-1) ?? cssVar;
            return (
              <div
                className="flex flex-col gap-1 rounded-lg border border-hairline bg-card p-3.5"
                key={cssVar}
              >
                <span className="font-mono font-semibold text-foreground text-sm">{name}:</span>
                <span className="font-mono text-muted-foreground text-xs tabular-nums">
                  ≥ {bp.token.resolved}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-6">
          <Note>
            <LocaleText
              en={
                <>
                  Padding, gap, and margin follow Tailwind CSS&apos;s standard <Mono>4px</Mono> (
                  <Mono>0.25rem</Mono>) spatial grid (<Mono>gap-2</Mono>, <Mono>p-4</Mono>,{" "}
                  <Mono>py-12</Mono>) so layout spacing stays consistent across packages without a
                  duplicate token scale.
                </>
              }
              zh={
                <>
                  内边距、间距与外边距直接遵循 Tailwind CSS 标准 <Mono>4px</Mono>（
                  <Mono>0.25rem</Mono>）空间栅格（如 <Mono>gap-2</Mono>、<Mono>p-4</Mono>、
                  <Mono>py-12</Mono>），不额外维护冗余间距表。
                </>
              }
            />
          </Note>
        </div>

        <CollapsibleRawDrawer
          count={containers.length + breakpoints.length}
          labelEn="Inspect container & breakpoint raw tokens"
          labelZh="查看容器与断点底层令牌表"
        >
          <Table>
            <SimpleTableHead />
            <tbody>
              {[...containers, ...breakpoints].map((item, index) => (
                <SimpleRow index={index} item={item} key={item.token.cssVar} />
              ))}
            </tbody>
          </Table>
        </CollapsibleRawDrawer>
      </Section>
    </div>
  );
}
