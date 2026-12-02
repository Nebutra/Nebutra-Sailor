import { Tooltip, TooltipContent, TooltipTrigger } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import {
  aliases,
  failures,
  formatRatio,
  type MeasuredColor,
  type Mode,
  palettes,
  scales,
  semanticRoles,
} from "@/lib/tokens";
import { BothModes, Chip, Mono, PageHeader, Section, Table } from "../_components/primitives";
import { CollapsibleRawDrawer, CopyTokenPill } from "../_components/token-interactive";
import { ColorRow, ColorTableHead, Swatch } from "../_components/token-rows";

export const metadata: Metadata = {
  title: "Color — Foundations",
  description:
    "Semantic surface roles and 12-step functional color scales across light and dark modes.",
};

const SEMANTIC_SHOWCASE: ReadonlyArray<{
  cssVar: string;
  fgVar?: string;
  utility: string;
  labelEn: string;
  labelZh: string;
}> = [
  {
    cssVar: "background",
    fgVar: "foreground",
    utility: "bg-background",
    labelEn: "Page canvas",
    labelZh: "页面画布",
  },
  {
    cssVar: "card",
    fgVar: "card-foreground",
    utility: "bg-card",
    labelEn: "Card surface",
    labelZh: "卡片表面",
  },
  {
    cssVar: "popover",
    fgVar: "popover-foreground",
    utility: "bg-popover",
    labelEn: "Floating overlay",
    labelZh: "浮层菜单",
  },
  {
    cssVar: "muted",
    fgVar: "muted-foreground",
    utility: "bg-muted",
    labelEn: "Recessed fill",
    labelZh: "弱化容器",
  },
  {
    cssVar: "secondary",
    fgVar: "secondary-foreground",
    utility: "bg-secondary",
    labelEn: "Secondary control",
    labelZh: "次级控件",
  },
  {
    cssVar: "primary",
    fgVar: "primary-foreground",
    utility: "bg-primary",
    labelEn: "Primary action",
    labelZh: "主操作强调",
  },
  {
    cssVar: "destructive",
    fgVar: "destructive-foreground",
    utility: "bg-destructive",
    labelEn: "Danger / delete",
    labelZh: "危险与删除",
  },
  {
    cssVar: "border",
    utility: "border-border",
    labelEn: "Default hairline",
    labelZh: "默认分割线",
  },
  {
    cssVar: "ring",
    utility: "ring-ring",
    labelEn: "Focus indicator",
    labelZh: "键盘焦点环",
  },
];

function isNumberedStep(step: MeasuredColor): boolean {
  return /^(?:[1-9]|1[0-2])$/.test(step.token.name.split(".").at(-1) ?? "");
}

function SemanticGrid({ mode }: { mode: Mode }) {
  const roleMap = new Map(
    [...semanticRoles(mode), ...aliases(mode)].map((entry) => [entry.token.cssVar ?? "", entry]),
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {SEMANTIC_SHOWCASE.map((item) => {
        const entry = roleMap.get(item.cssVar);
        const fgEntry = item.fgVar ? roleMap.get(item.fgVar) : undefined;
        const primaryPairing = fgEntry?.pairings.find(
          (pairing) => pairing.backdrop.cssVar === item.cssVar,
        );
        return (
          <div
            className="flex flex-col justify-between gap-3 rounded-md border border-hairline bg-background p-3.5"
            key={item.cssVar}
          >
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="flex h-9 w-11 shrink-0 items-center justify-center rounded-sm border border-hairline font-medium text-xs"
                  style={{
                    backgroundColor: entry?.hex ?? undefined,
                    color: fgEntry?.hex ?? undefined,
                  }}
                >
                  {fgEntry ? "Aa" : ""}
                </div>
                <span className="truncate font-medium text-foreground text-xs">
                  <LocaleText en={item.labelEn} zh={item.labelZh} />
                </span>
              </div>
              {primaryPairing ? (
                <Chip tone={primaryPairing.verdict.passes ? "pass" : "warn"}>
                  {formatRatio(primaryPairing.verdict.ratio)}
                </Chip>
              ) : entry?.hex ? (
                <Mono className="shrink-0 text-muted-foreground">{entry.hex}</Mono>
              ) : null}
            </div>
            <CopyTokenPill className="w-full" value={item.utility} />
          </div>
        );
      })}
    </div>
  );
}

function ScaleMatrix({ mode }: { mode: Mode }) {
  return (
    <div className="flex flex-col gap-3 overflow-x-auto">
      <div className="grid min-w-[38rem] grid-cols-[6rem_repeat(12,minmax(0,1fr))] items-center gap-1.5">
        <span />
        {Array.from({ length: 12 }, (_, index) => (
          <span
            className="text-center font-mono text-2xs text-muted-foreground tabular-nums"
            key={index}
          >
            {index + 1}
          </span>
        ))}
      </div>
      {scales(mode).map((scale) => (
        <div
          className="grid min-w-[38rem] grid-cols-[6rem_repeat(12,minmax(0,1fr))] items-center gap-1.5"
          key={scale.name}
        >
          <span className="truncate font-medium text-foreground text-xs capitalize">
            {scale.name}
          </span>
          {scale.steps.filter(isNumberedStep).map((step) => {
            const stepNum = step.token.name.split(".").at(-1);
            const varLabel = `--${step.token.cssVar}`;
            return (
              <Tooltip key={step.token.cssVar}>
                <TooltipTrigger asChild>
                  <div
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard-accessible swatch inspection
                    tabIndex={0}
                    className="h-9 rounded-sm border border-hairline transition-colors duration-micro ease-out hover:border-foreground/50"
                    style={{ backgroundColor: step.hex ?? undefined }}
                  />
                </TooltipTrigger>
                <TooltipContent className="font-mono text-xs">
                  {scale.name}-{stepNum} · {step.hex ?? varLabel}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function ColorTokensPage() {
  const lightRoles = semanticRoles("light");
  const darkRoles = semanticRoles("dark");
  const lightScales = scales("light");
  const lightAliases = aliases("light");
  const lightPalettes = palettes("light");

  const failingLight = failures([
    ...lightRoles,
    ...lightScales.flatMap((s) => s.steps),
    ...lightAliases,
  ]);
  const failingDark = failures([
    ...darkRoles,
    ...scales("dark").flatMap((s) => s.steps),
    ...aliases("dark"),
  ]);
  const totalFailures = failingLight.length + failingDark.length;

  return (
    <div>
      <PageHeader
        actions={
          <Chip tone={totalFailures === 0 ? "pass" : "fail"}>
            {totalFailures === 0 ? "WCAG AA · 0 failures" : `${totalFailures} contrast warnings`}
          </Chip>
        }
        eyebrow="tokens / color"
        title="Color"
        titleZh="色彩系统"
      >
        <p>
          <LocaleText
            en="Neutral surfaces keep working screens calm while semantic accents signal focus and status — calibrated independently in light and dark modes."
            zh="中性灰阶保持工作台克制清晰，语义色仅用于传达焦点与状态，并在亮色与暗色模式下独立校准。"
          />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="Use semantic utilities in components so surfaces, text, and borders adapt automatically across themes and design languages."
              zh="业务与组件代码统一使用语义类名，使背景、前景文字与分割线随主题及设计语言自动适配。"
            />
          </p>
        }
        title="Semantic roles"
        titleZh="语义表面与角色"
      >
        <BothModes render={(mode) => <SemanticGrid mode={mode} />} />

        <CollapsibleRawDrawer
          count={lightRoles.length + lightAliases.length}
          labelEn="Inspect semantic & status raw OKLCH values"
          labelZh="查看语义色与状态色底层 OKLCH 参数表"
        >
          <div className="space-y-8">
            <div>
              <p className="m-0 mb-3 font-medium text-foreground text-sm">
                <LocaleText en="Light (:root)" zh="亮色模式 (:root)" />
              </p>
              <Table>
                <ColorTableHead />
                <tbody>
                  {[...lightRoles, ...lightAliases].map((entry, index) => (
                    <ColorRow entry={entry} index={index} key={entry.token.cssVar} />
                  ))}
                </tbody>
              </Table>
            </div>
            <div className="dark -mx-4 border-hairline border-t bg-card px-4 pt-5 pb-2 text-foreground sm:-mx-6 sm:px-6">
              <p className="m-0 mb-3 font-medium text-foreground text-sm">
                <LocaleText en="Dark (.dark)" zh="暗色模式 (.dark)" />
              </p>
              <Table>
                <ColorTableHead />
                <tbody>
                  {[...darkRoles, ...aliases("dark")].map((entry, index) => (
                    <ColorRow entry={entry} index={index} key={entry.token.cssVar} />
                  ))}
                </tbody>
              </Table>
            </div>
          </div>
        </CollapsibleRawDrawer>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Steps 1–5 are backgrounds and hover washes, 6–8 are borders, 9–10 are solid fills, and 11–12 are low- and high-contrast text."
              zh="1–5 阶用于背景与悬停底色，6–8 阶用于边框分割，9–10 阶用于实心填充，11–12 阶用于次级与主前景文字。"
            />
          </p>
        }
        title="Functional 12-step scales"
        titleZh="12 阶功能色板"
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-hairline bg-card p-5">
            <p className="m-0 mb-4 flex items-baseline gap-2 text-sm">
              <span className="font-medium text-foreground">
                <LocaleText en="Light" zh="亮色模式" />
              </span>
              <code className="font-mono text-muted-foreground text-xs">:root</code>
            </p>
            <ScaleMatrix mode="light" />
          </div>
          <div className="dark rounded-lg border border-hairline bg-background p-5 text-foreground">
            <p className="m-0 mb-4 flex items-baseline gap-2 text-sm">
              <span className="font-medium text-foreground">
                <LocaleText en="Dark" zh="暗色模式" />
              </span>
              <code className="font-mono text-muted-foreground text-xs">.dark</code>
            </p>
            <ScaleMatrix mode="dark" />
          </div>
        </div>

        <CollapsibleRawDrawer
          count={lightScales.reduce((sum, s) => sum + s.steps.length, 0)}
          labelEn="Inspect 12-step scale & primitive palette tables"
          labelZh="查看 12 阶色板与原始色阶完整参数表"
        >
          <div className="space-y-8">
            {lightScales.map((scale) => (
              <div key={scale.name}>
                <h3 className="m-0 mb-3 font-sans text-base text-foreground capitalize">
                  {scale.name}
                </h3>
                <Table>
                  <ColorTableHead />
                  <tbody>
                    {scale.steps.map((step, index) => (
                      <ColorRow entry={step} index={index} key={step.token.cssVar} />
                    ))}
                  </tbody>
                </Table>
              </div>
            ))}

            <div className="border-hairline border-t pt-6">
              <h3 className="m-0 mb-4 font-sans text-base text-foreground">
                <LocaleText en="Primitive palettes" zh="底层原子色阶" />
              </h3>
              <div className="space-y-6">
                {lightPalettes.map((palette) => (
                  <div key={palette.name}>
                    <p className="m-0 mb-2 font-medium text-foreground text-xs capitalize">
                      {palette.name} ({palette.steps.length})
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {palette.steps.map((step) => (
                        <div
                          className="flex items-center gap-2 rounded-md border border-hairline bg-background px-2.5 py-1.5"
                          key={step.token.name}
                        >
                          <Swatch hex={step.hex} size="sm" />
                          <Mono>{step.token.name.split(".").at(-1)}</Mono>
                          <span className="font-mono text-2xs text-muted-foreground">
                            {step.token.resolved}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CollapsibleRawDrawer>
      </Section>
    </div>
  );
}
