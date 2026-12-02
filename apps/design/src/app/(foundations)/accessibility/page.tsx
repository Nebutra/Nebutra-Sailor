import { Badge, Button, Input, StatusDot } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import { aliases, belowReference, failures, scales, semanticRoles } from "@/lib/tokens";
import { Chip, Mono, PageHeader, Section } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Accessibility — Foundations",
  description:
    "Measured WCAG contrast across light and dark modes, optical focus rings, and accessible primitives.",
};

function audit(mode: "light" | "dark") {
  const colours = [
    ...semanticRoles(mode),
    ...scales(mode).flatMap((scale) => scale.steps),
    ...aliases(mode),
  ];
  const pairings = colours.reduce((sum, colour) => sum + colour.pairings.length, 0);
  return {
    colours: colours.length,
    pairings,
    failing: failures(colours),
    soft: belowReference(colours).length,
  };
}

export default function AccessibilityPage() {
  const light = audit("light");
  const dark = audit("dark");
  const totalFailing = light.failing.length + dark.failing.length;

  return (
    <div>
      <PageHeader
        actions={
          <Chip tone={totalFailing === 0 ? "pass" : "fail"}>
            {totalFailing === 0 ? "WCAG AA · Verified" : `${totalFailing} issues`}
          </Chip>
        }
        eyebrow="foundations / accessibility"
        title="Accessibility"
        titleZh="无障碍规范"
      >
        <p>
          <LocaleText
            en="Contrast ratios are computed across every declared foreground and surface pairing in light and dark modes, backed by keyboard-complete headless primitives."
            zh="亮暗双模式下的全部前景色与容器背景配对均经过对比度实测，并由完整支持键盘导航的无头原语保障可达性。"
          />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="Measured directly from the resolved token palette across both modes."
              zh="直接基于亮色与暗色模式的实解色值计算。"
            />
          </p>
        }
        title="Contrast scorecard"
        titleZh="双模式对比度实测"
      >
        <dl className="m-0 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
          {[
            {
              keyEn: "Color tokens",
              keyZh: "色彩令牌数",
              value: `${light.colours}`,
              noteEn: "Per theme mode",
              noteZh: "每个主题模式",
            },
            {
              keyEn: "Verified pairings",
              keyZh: "实测配对组合",
              value: `${light.pairings + dark.pairings}`,
              noteEn: "Light + dark combined",
              noteZh: "亮色与暗色合计",
            },
            {
              keyEn: "Normative failures",
              keyZh: "未达标配对",
              value: String(totalFailing),
              noteEn: "Against WCAG AA 4.5:1 / 3:1",
              noteZh: "基于 WCAG AA 门限",
            },
            {
              keyEn: "Subtle hairlines",
              keyZh: "装饰性弱分割线",
              value: String(light.soft + dark.soft),
              noteEn: "Decorative dividers (< 3:1)",
              noteZh: "非唯一识别边界 (< 3:1)",
            },
          ].map((cell) => (
            <div className="bg-card px-5 py-4" key={cell.keyEn}>
              <dt className="text-muted-foreground text-xs">
                <LocaleText en={cell.keyEn} zh={cell.keyZh} />
              </dt>
              <dd className="m-0 mt-2 font-semibold text-2xl text-foreground tabular-nums tracking-tight">
                {cell.value}
              </dd>
              <p className="m-0 mt-1 text-muted-foreground text-xs">
                <LocaleText en={cell.noteEn} zh={cell.noteZh} />
              </p>
            </div>
          ))}
        </dl>

        {totalFailing > 0 ? (
          <ul className="mt-5 flex flex-col gap-2">
            {[...light.failing, ...dark.failing].map(({ entry, pairing }) => (
              <li
                className="rounded-md bg-destructive/10 px-3 py-2 font-mono text-destructive-strong text-xs"
                key={`${entry.token.cssVar}-${pairing.backdrop.cssVar}`}
              >
                --{entry.token.cssVar} on --{pairing.backdrop.cssVar} — {pairing.basis}
              </li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Built into the base stylesheet and primitives so every product screen inherits them automatically."
              zh="内置于底层样式与基础原语中，所有业务界面默认继承。"
            />
          </p>
        }
        title="Interaction contracts"
        titleZh="三大交互无障碍契约"
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Card 1: Focus ring */}
          <div className="flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-5">
            <div className="flex flex-col gap-2">
              <h3 className="m-0 font-sans text-base text-foreground">
                <LocaleText en="Optical :focus-visible halo" zh="双层光学键盘焦点环" />
              </h3>
              <p className="m-0 text-muted-foreground text-xs leading-relaxed">
                <LocaleText
                  en="A crisp inner background gap paired with a high-contrast outer ring (--shadow-focus) keeps keyboard focus legible on any surface."
                  zh="内层背景色隔离圈配合高对比外层光环（--shadow-focus），在任意底色上均清晰可辨。"
                />
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background p-3">
              <Mono>--shadow-focus</Mono>
              <Button size="sm" variant="outline">
                <LocaleText en="Tab to focus" zh="按 Tab 体验" />
              </Button>
            </div>
          </div>

          {/* Card 2: Form semantics */}
          <div className="flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-5">
            <div className="flex flex-col gap-2">
              <h3 className="m-0 font-sans text-base text-foreground">
                <LocaleText en="Associated form controls" zh="完整语义关联的表单原语" />
              </h3>
              <p className="m-0 text-muted-foreground text-xs leading-relaxed">
                <LocaleText
                  en="Form primitives wire label association, aria-invalid states, and minimum hit targets consistently across desktop and touch."
                  zh="表单原语统一封装标签绑定、错误播报（aria-invalid）与触控热区尺寸。"
                />
              </p>
            </div>
            <div className="rounded-md border border-border bg-background p-3">
              <Input aria-label="Accessible workspace slug" defaultValue="nebutra-prod" size="sm" />
            </div>
          </div>

          {/* Card 3: Multi-modal status */}
          <div className="flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-5">
            <div className="flex flex-col gap-2">
              <h3 className="m-0 font-sans text-base text-foreground">
                <LocaleText en="Color is never the sole signal" zh="绝不只靠颜色传达状态" />
              </h3>
              <p className="m-0 text-muted-foreground text-xs leading-relaxed">
                <LocaleText
                  en="Status indicators pair hue with explicit text labels and iconography so color-vision deficiencies never lose operational state."
                  zh="状态点与徽章始终同时携带文字标签或语义形状，色觉差异用户也能准确识别系统状态。"
                />
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background p-3">
              <StatusDot label state="READY" />
              <Badge size="sm" variant="green-subtle">
                <LocaleText en="Healthy · 99.99%" zh="运行正常 · 99.99%" />
              </Badge>
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
