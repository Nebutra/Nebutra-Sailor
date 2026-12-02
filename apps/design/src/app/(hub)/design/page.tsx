// @brand-exempt: design-system documentation copy; product name flows through brand.name from @nebutra/brand/metadata.
import { brand } from "@nebutra/brand/metadata";
import { ArrowRight } from "@nebutra/icons";
import { Badge, Button } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LocaleText } from "@/components/locale-provider";
import { SITE_NAME } from "@/lib/site";
import {
  aliases,
  durations,
  easings,
  failures,
  formatRatio,
  scales,
  semanticRoles,
} from "@/lib/tokens";
import { BAND, Mono, PageHeader } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Design",
  description: `Core visual principles and live token proof for ${SITE_NAME}.`,
};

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

interface ContrastSample {
  label: string;
  lightRatio: string;
  darkRatio: string;
}

function measuredPairings(): {
  failing: number;
  totalChecked: number;
  samples: ContrastSample[];
} {
  const lightSemantics = semanticRoles("light");
  const darkSemantics = semanticRoles("dark");
  const allLight = [
    ...lightSemantics,
    ...scales("light").flatMap((scale) => scale.steps),
    ...aliases("light"),
  ];
  const allDark = [
    ...darkSemantics,
    ...scales("dark").flatMap((scale) => scale.steps),
    ...aliases("dark"),
  ];

  const failing = failures(allLight).length + failures(allDark).length;
  const totalChecked =
    allLight.reduce((sum, item) => sum + item.pairings.filter((p) => p.normative).length, 0) +
    allDark.reduce((sum, item) => sum + item.pairings.filter((p) => p.normative).length, 0);

  const ratioFor = (entries: typeof lightSemantics, cssVar: string): string => {
    const found = entries.find((entry) => entry.token.cssVar === cssVar);
    const ratio = found?.pairings[0]?.verdict.ratio;
    return ratio !== undefined ? formatRatio(ratio) : "—";
  };

  const samples: ContrastSample[] = [
    {
      label: "foreground / background",
      lightRatio: ratioFor(lightSemantics, "foreground"),
      darkRatio: ratioFor(darkSemantics, "foreground"),
    },
    {
      label: "primary-fg / primary",
      lightRatio: ratioFor(lightSemantics, "primary"),
      darkRatio: ratioFor(darkSemantics, "primary"),
    },
    {
      label: "secondary-fg / secondary",
      lightRatio: ratioFor(lightSemantics, "secondary"),
      darkRatio: ratioFor(darkSemantics, "secondary"),
    },
  ];

  return { failing, totalChecked, samples };
}

function ProofLink({ href, en, zh }: { href: string; en: string; zh: string }) {
  return (
    <Link
      className="group inline-flex w-fit items-center gap-1.5 font-medium text-foreground text-xs no-underline underline-offset-4 hover:underline"
      href={href}
    >
      <LocaleText en={en} zh={zh} />
      <ArrowRight
        aria-hidden="true"
        className="size-3.5 text-muted-foreground transition-[transform,translate] duration-micro ease-out group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 rtl:rotate-180"
      />
    </Link>
  );
}

export default function DesignPage() {
  const { failing, totalChecked, samples } = measuredPairings();
  const microDuration =
    durations("light").find((d) => d.token.name === "micro")?.token.resolved ?? "120ms";
  const fastDuration =
    durations("light").find((d) => d.token.name === "fast")?.token.resolved ?? "180ms";
  const outCurve = easings("light").find((e) => e.token.name === "out")?.token.resolved ?? "ease";

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/design" title="Design" titleZh="设计原则">
        <p>
          <LocaleText
            en={`How ${brand.name} interfaces earn clarity — four enforceable principles backed by live tokens, measured contrast, and spatial motion.`}
            zh={`定义 ${brand.name} 产品的视觉秩序与交互直觉——四条可验证的核心原则，由实时令牌、对比度实测与空间微动效直接驱动。`}
          />
        </p>
      </PageHeader>

      <HubSection
        id="principles"
        note={
          <p>
            <LocaleText
              en="Every specimen below binds to live CSS variables — switch the design language or theme in the top bar to watch each proof adapt."
              zh="下方每组视觉实证均直接绑定运行时语义令牌——切换顶栏的设计语言或亮暗模式即可实时观察响应。"
            />
          </p>
        }
        title="Core principles"
        titleZh="核心原则与视觉实证"
      >
        <div className="grid gap-px overflow-hidden rounded-lg border border-hairline bg-hairline lg:grid-cols-2">
          {/* 1. Signal vs. Noise neutral hierarchy */}
          <article className="flex min-w-0 flex-col justify-between gap-5 bg-background p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 font-sans text-base text-foreground">
                  <LocaleText en="Quiet surfaces, intentional accent" zh="克制底色，聚焦唯一强调" />
                </h3>
                <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                  01
                </span>
              </div>
              <p className="m-0 text-neutral-11 text-sm leading-relaxed">
                <LocaleText
                  en="Operational screens stay grayscale so user data leads. Accent ink appears once per view — where focus or commitment happens."
                  zh="业务工作台保持安静的中性灰阶让数据成为主角；主强调色在单一视口仅出现一次，锚定焦点状态与核心提交动作。"
                />
              </p>
            </div>

            <div className="bg-dot-matrix flex flex-col gap-3 rounded-md border border-hairline p-4">
              <div className="flex items-center justify-between gap-2 text-2xs text-muted-foreground">
                <span className="font-mono">neutral-1..12 + 1 primary CTA</span>
                <span className="tabular-nums">
                  <LocaleText en="90% neutral · 10% signal" zh="90% 中性灰阶 · 10% 焦点强调" />
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-hairline bg-card px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-success" />
                  <div className="min-w-0">
                    <p className="m-0 truncate font-medium text-foreground text-xs">
                      prod-gateway-ap-east
                    </p>
                    <p className="m-0 font-mono text-2xs text-muted-foreground tabular-nums">
                      99.98% · 18ms p95
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge size="sm" variant="secondary">
                    <LocaleText en="Synced" zh="已同步" />
                  </Badge>
                  <Button size="sm">
                    <LocaleText en="Promote" zh="发布上线" />
                  </Button>
                </div>
              </div>
            </div>

            <ProofLink en="Inspect color system" href="/tokens/color" zh="查看色彩系统" />
          </article>

          {/* 2. Semantic Role vs. Hardcoded Hex skin-switch proof */}
          <article className="flex min-w-0 flex-col justify-between gap-5 bg-background p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 font-sans text-base text-foreground">
                  <LocaleText en="Design language as a live switch" zh="设计语言即切换，而非重写" />
                </h3>
                <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                  02
                </span>
              </div>
              <p className="m-0 text-neutral-11 text-sm leading-relaxed">
                <LocaleText
                  en="Components consume semantic roles, never raw palette stops. Switching the active language updates color, type, and corner radii in one frame."
                  zh="组件严格绑定语义角色而非硬编码色值；切换设计语言即可同步重塑色彩、字体与同心圆角几何，零业务代码改动。"
                />
              </p>
            </div>

            <div className="bg-dot-matrix grid gap-2.5 rounded-md border border-hairline p-4 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col justify-between gap-2.5 rounded-[var(--radius-md)] border border-hairline bg-card p-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <Badge className="shrink-0 whitespace-nowrap" size="sm" variant="green-subtle">
                    <LocaleText en="Semantic role" zh="语义绑定" />
                  </Badge>
                  <Mono className="shrink-0 whitespace-nowrap">--primary</Mono>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-[var(--radius-sm)] bg-primary px-2.5 font-medium text-2xs text-primary-foreground">
                    <LocaleText en="Adapts live" zh="随主题自适应" />
                  </span>
                  <span className="shrink-0 whitespace-nowrap font-mono text-2xs text-muted-foreground">
                    --radius-sm
                  </span>
                </div>
              </div>

              <div className="flex min-w-0 flex-col justify-between gap-2.5 rounded-md border border-hairline border-dashed bg-muted/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <Badge className="shrink-0 whitespace-nowrap" size="sm" variant="secondary">
                    <LocaleText en="Hardcoded" zh="硬编码" />
                  </Badge>
                  <code className="shrink-0 whitespace-nowrap font-mono text-2xs text-muted-foreground line-through">
                    rounded-xl
                  </code>
                </div>
                <p className="m-0 text-muted-foreground text-xs leading-snug">
                  <LocaleText
                    en="Frozen across skins; ignores radius & contrast rules."
                    zh="在皮肤切换时僵死失效，脱离圆角与对比度治理。"
                  />
                </p>
              </div>
            </div>

            <ProofLink en="Explore token architecture" href="/tokens" zh="体验三层令牌传导" />
          </article>

          {/* 3. Measured Contrast pair badge strip */}
          <article className="flex min-w-0 flex-col justify-between gap-5 bg-background p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 font-sans text-base text-foreground">
                  <LocaleText
                    en="Contrast verified, never assumed"
                    zh="对比度经实测保障，而非目测"
                  />
                </h3>
                <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                  03
                </span>
              </div>
              <p className="m-0 text-neutral-11 text-sm leading-relaxed">
                <LocaleText
                  en={
                    failing === 0
                      ? `All ${totalChecked} normative foreground/surface pairings clear WCAG 2.2 AA across light and dark modes.`
                      : `${failing} of ${totalChecked} declared pairings currently require attention on the accessibility report.`
                  }
                  zh={
                    failing === 0
                      ? `全站 ${totalChecked} 组规范前景色与容器配对在亮色与暗色双模式下 100% 通过构建期 WCAG 2.2 对比度实测。`
                      : `全站 ${totalChecked} 组声明配对中当前有 ${failing} 组需在无障碍报告中核查。`
                  }
                />
              </p>
            </div>

            <div className="bg-dot-matrix flex flex-col gap-2 rounded-md border border-hairline p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-2xs text-muted-foreground">
                  <LocaleText en="Computed from DTCG source" zh="由 DTCG 令牌源实时解算" />
                </span>
                <Badge size="sm" variant={failing === 0 ? "green-subtle" : "amber-subtle"}>
                  <span className="tabular-nums">
                    {failing === 0 ? (
                      <LocaleText
                        en={`${totalChecked} / ${totalChecked} WCAG AA`}
                        zh={`${totalChecked} / ${totalChecked} 实测达标`}
                      />
                    ) : (
                      `${failing} flagged`
                    )}
                  </span>
                </Badge>
              </div>
              <div className="divide-y divide-hairline rounded-[var(--radius-md)] border border-hairline bg-card px-3">
                {samples.map((sample) => (
                  <div
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                    key={sample.label}
                  >
                    <code className="min-w-0 truncate font-mono text-2xs text-foreground">
                      {sample.label}
                    </code>
                    <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                      L {sample.lightRatio} · D {sample.darkRatio}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <ProofLink
              en="Read accessibility audit"
              href="/accessibility"
              zh="查看无障碍实测报告"
            />
          </article>

          {/* 4. Causal Spatial Motion principle specimen */}
          <article className="flex min-w-0 flex-col justify-between gap-5 bg-background p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 font-sans text-base text-foreground">
                  <LocaleText
                    en="Motion clarifies spatial continuity"
                    zh="微动效只为交代空间因果"
                  />
                </h3>
                <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                  04
                </span>
              </div>
              <p className="m-0 text-neutral-11 text-sm leading-relaxed">
                <LocaleText
                  en="Transitions explain where an overlay originated or where focus moved — asymmetric ease-out timing, compositor-only properties, and instant reduced-motion calm."
                  zh="过渡仅用于交代浮层锚点来源与焦点位移——非对称出画时序、纯合成器属性动画，并原生尊重减弱动态偏好。"
                />
              </p>
            </div>

            <div className="bg-dot-matrix flex flex-col gap-2.5 rounded-md border border-hairline p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-2xs text-muted-foreground tabular-nums">
                <span>--ease-out: {outCurve}</span>
                <span>transform · opacity</span>
              </div>
              <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-hairline bg-card p-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-foreground">
                    <LocaleText en="Overlay enter (origin 0.96 → 1)" zh="浮层锚点入场 (0.96 → 1)" />
                  </span>
                  <Mono>{fastDuration}</Mono>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-3/4 rounded-full bg-primary" />
                </div>
                <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                  <span className="text-neutral-11">
                    <LocaleText en="Micro press & dismiss exit" zh="微交互反馈与快速收起" />
                  </span>
                  <Mono>{microDuration}</Mono>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-1/2 rounded-full bg-foreground/50" />
                </div>
              </div>
            </div>

            <ProofLink en="Inspect motion tokens" href="/tokens/motion" zh="查看微动效令牌" />
          </article>
        </div>
      </HubSection>

      <HubSection id="next-steps" title="Continue deeper" titleZh="继续深入">
        <div className="grid gap-px overflow-hidden rounded-lg border border-hairline bg-hairline sm:grid-cols-2">
          <Link
            className="group flex flex-col justify-between gap-2 bg-background p-6 no-underline transition-colors duration-micro hover:bg-card"
            href="/tokens"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-base text-foreground">
                <LocaleText en="Foundations & tokens" zh="基础令牌总览" />
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-[transform,translate] duration-micro ease-out group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 rtl:rotate-180"
              />
            </div>
            <p className="m-0 text-neutral-11 text-sm leading-relaxed">
              <LocaleText
                en="Inspect the 3-tier token pipeline across color, typography, concentric shape, elevation, and motion."
                zh="检视色彩、中英字体排印、同心圆角几何、阴影层级与微动效的三层令牌架构。"
              />
            </p>
          </Link>

          <Link
            className="group flex flex-col justify-between gap-2 bg-background p-6 no-underline transition-colors duration-micro hover:bg-card"
            href="/patterns/modality"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-base text-foreground">
                <LocaleText en="Interaction patterns" zh="交互设计模式" />
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-[transform,translate] duration-micro ease-out group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 rtl:rotate-180"
              />
            </div>
            <p className="m-0 text-neutral-11 text-sm leading-relaxed">
              <LocaleText
                en="Selection matrices and live composition sandboxes for modality, forms, data tables, and navigation."
                zh="模态浮层、表单校验、数据视图与导航架构的组件选型准则与交互沙盒。"
              />
            </p>
          </Link>
        </div>
      </HubSection>
    </div>
  );
}
