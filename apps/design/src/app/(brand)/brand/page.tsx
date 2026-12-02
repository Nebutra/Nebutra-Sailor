// @brand-exempt: this page IS the brand — the swatch labels are the colours' Chinese names, and a page that shows the identity cannot source it from a token
import {
  allowedColorCombinations,
  brand,
  brandEasing,
  brandGradient,
  colorProhibitedUses,
  colors,
  logoColorUsage,
  logoEditions,
  logoMinSize,
  logoProhibitedUses,
  logoSafetyZone,
  logoVariants,
} from "@nebutra/brand";
import { publicAssetUrl } from "@nebutra/brand/metadata-helpers";
import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import { type LogoAsset, logoMarkup } from "@/lib/brand-assets";
import { Mono, PageHeader, Section } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Brand — Visual Identity",
  description:
    "Official marks, clear-space geometry, color scales, Silk-Refraction gradient, and brand usage rules rendered live from @nebutra/brand.",
};

const SAFETY_DEMO_HEIGHT = 64;
const CDN_COLOR_ASSETS = new Set<LogoAsset>([
  "logo-color",
  "logo-horizontal-en",
  "logo-horizontal-zh",
]);

function Asset({ asset, height }: { asset: LogoAsset; height: number }) {
  if (CDN_COLOR_ASSETS.has(asset)) {
    return (
      // Full-color multi-path artworks (100KB–450KB each) load from immutable CDN SVGs
      // rather than bloating /brand's RSC JSON payload by 1MB on link prefetch.
      <img
        alt=""
        aria-hidden="true"
        decoding="async"
        height={height}
        loading="lazy"
        src={publicAssetUrl(`brand/logo/${asset}.svg`)}
        style={{ height: `${height}px`, width: "auto" }}
      />
    );
  }
  const markup = logoMarkup(asset, height);
  if (!markup) {
    return <span className="font-mono text-2xs text-muted-foreground">{asset}.svg missing</span>;
  }
  return <span dangerouslySetInnerHTML={{ __html: markup }} />;
}

function Swatches({ scale, name }: { scale: Record<string, string>; name: string }) {
  const steps = Object.entries(scale);
  return (
    <div className="mb-8 last:mb-0">
      <div className="mb-2.5 flex items-baseline gap-3">
        <Mono>{name}</Mono>
        <span className="text-muted-foreground text-xs tabular-nums">{steps.length} steps</span>
      </div>
      <div className="grid grid-cols-6 gap-px overflow-hidden rounded-md border border-border bg-border/60 sm:grid-cols-11">
        {steps.map(([step, hex]) => (
          <div className="flex flex-col bg-card" key={step}>
            <span className="h-12" style={{ backgroundColor: hex }} />
            <span className="pt-1.5 text-center font-mono text-2xs text-muted-foreground tabular-nums">
              {step}
            </span>
            <span className="pb-1.5 text-center font-mono text-2xs text-muted-foreground/75">
              {hex}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BrandPage() {
  const zone = logoSafetyZone.calculate(SAFETY_DEMO_HEIGHT);

  return (
    <div>
      <PageHeader eyebrow="brand" title="Visual identity" titleZh="品牌视觉识别">
        <p>
          <LocaleText
            en={
              <>
                Official marks, clear-space geometry, brand color scales, and gradients rendered
                directly from <Mono>@nebutra/brand</Mono>.
              </>
            }
            zh={
              <>
                直接由 <Mono>@nebutra/brand</Mono>{" "}
                唯一事实源实时渲染的品牌标志、安全间距几何、专属色阶与丝绸折射渐变。
              </>
            }
          />
        </p>
      </PageHeader>

      <Section title="Identity" titleZh="品牌核心元数据">
        <dl className="m-0 grid max-w-2xl grid-cols-[9rem_minmax(0,1fr)] gap-y-2.5 text-sm">
          <dt className="text-muted-foreground">
            <LocaleText en="Name" zh="品牌名称" />
          </dt>
          <dd className="m-0 text-foreground">{brand.name}</dd>
          <dt className="text-muted-foreground">
            <LocaleText en="Primary domain" zh="主域名" />
          </dt>
          <dd className="m-0 text-foreground">
            <Mono>{brand.domains.landing.replace(/^https?:\/\//, "")}</Mono>
          </dd>
          <dt className="text-muted-foreground">
            <LocaleText en="Tagline" zh="品牌主张" />
          </dt>
          <dd className="m-0 text-foreground">{brand.tagline}</dd>
        </dl>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Primary horizontal lockups in English and Chinese, accompanied by app-icon, monochrome, and inverted variants."
              zh="中英文标准横版组合标志，以及产品导航栏图标、单色印刷稿与反白稿变体。"
            />
          </p>
        }
        title="Logo system"
        titleZh="标志与组合规范"
      >
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="flex min-h-40 items-center justify-center rounded-lg border border-border bg-card p-8">
            <span className="text-foreground">
              <Asset asset="logo-horizontal-en" height={56} />
            </span>
          </div>
          <div className="flex min-h-40 items-center justify-center rounded-lg border border-border bg-card p-8">
            <span className="text-foreground">
              <Asset asset="logo-horizontal-zh" height={56} />
            </span>
          </div>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="flex min-h-36 flex-col items-center justify-center gap-4 rounded-lg border border-border bg-card p-6">
            <span className="text-foreground">
              <Asset asset="logo-app" height={52} />
            </span>
            <div className="text-center">
              <Mono>logo-app</Mono>
              <p className="m-0 mt-1 text-muted-foreground text-xs">
                <LocaleText
                  en="App navigation & favicon mark"
                  zh="应用侧导航栏与 Favicon 纯矢量标志"
                />
              </p>
            </div>
          </div>
          <div className="flex min-h-36 flex-col items-center justify-center gap-4 rounded-lg border border-border bg-card p-6">
            <span className="text-foreground">
              <Asset asset="logo-mono" height={52} />
            </span>
            <div className="text-center">
              <Mono>logo-mono</Mono>
              <p className="m-0 mt-1 text-muted-foreground text-xs">{logoColorUsage.rules.print}</p>
            </div>
          </div>
          <div className="flex min-h-36 flex-col items-center justify-center gap-4 rounded-lg bg-foreground p-6">
            <span className="text-background">
              <Asset asset="logo-inverse" height={52} />
            </span>
            <div className="text-center">
              <code className="font-mono text-background/75 text-xs">logo-inverse</code>
              <p className="m-0 mt-1 text-background/75 text-xs">
                {logoColorUsage.rules.darkBackground}
              </p>
            </div>
          </div>
        </div>

        {/* Clear-space geometry */}
        <div className="mb-8 grid gap-6 lg:grid-cols-[auto_1fr] lg:items-center">
          <div>
            <div className="mb-2 flex items-baseline gap-2.5">
              <Mono>logoSafetyZone</Mono>
              <span className="text-muted-foreground text-xs tabular-nums">
                {logoSafetyZone.ratio} × H ({zone.margin}px @ {SAFETY_DEMO_HEIGHT}px)
              </span>
            </div>
            <div className="inline-block rounded-lg border border-border bg-muted p-0.5">
              <div
                className="flex items-center justify-center rounded-md bg-card"
                style={{ padding: zone.margin }}
              >
                <Asset asset="logo-color" height={SAFETY_DEMO_HEIGHT} />
              </div>
            </div>
          </div>

          <dl className="m-0 grid max-w-xl grid-cols-[9.5rem_minmax(0,1fr)] gap-y-2 text-sm">
            <dt className="text-muted-foreground">
              <LocaleText en="Digital minimum" zh="数字端最小高度" />
            </dt>
            <dd className="m-0 text-foreground tabular-nums">
              {logoMinSize.digital.minHeightPx}px
            </dd>
            <dt className="text-muted-foreground">
              <LocaleText en="Print minimum" zh="印刷品最小高度" />
            </dt>
            <dd className="m-0 text-foreground tabular-nums">{logoMinSize.print.minHeightMm}mm</dd>
            <dt className="text-muted-foreground">
              <LocaleText en="Lockup variants" zh="标准版式" />
            </dt>
            <dd className="m-0 text-foreground">{Object.keys(logoVariants).join(" · ")}</dd>
          </dl>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {Object.values(logoEditions).map((edition) => (
            <div className="rounded-lg border border-border bg-card p-5" key={edition.version}>
              <p className="m-0 font-medium text-foreground text-sm">
                {edition.name} · {edition.nameEn} v{edition.version}
              </p>
              <p className="m-0 mt-1.5 text-muted-foreground text-xs leading-relaxed">
                {edition.description}
              </p>
              <p className="m-0 mt-3 text-muted-foreground text-xs">
                {edition.useCases.join(" · ")}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Canonical brand scales feeding the design token generator."
              zh="作为全站设计令牌上游输入的三组核心品牌色阶。"
            />
          </p>
        }
        title="Brand palette"
        titleZh="品牌标准色阶"
      >
        <Swatches name="colors.primary — 云毓蓝" scale={colors.primary} />
        <Swatches name="colors.accent — 云毓青" scale={colors.accent} />
        <Swatches name="colors.neutral — House gray" scale={colors.neutral} />
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Silk-Refraction gradient for light hero surfaces, paired with restrained local signature highlights on dark obsidian canvases."
              zh="亮色首屏采用丝绸折射渐变，暗色黑曜石画布仅在局部关键词与细线上点缀品牌高光。"
            />
          </p>
        }
        title="Brand gradients"
        titleZh="丝绸折射与暗色签名渐变"
      >
        <div
          className="mb-4 flex h-32 items-end rounded-lg p-4"
          style={{ background: brandGradient.primary.css }}
        >
          {/* allow-palette: ink pinned to read on an arbitrary computed brand gradient swatch */}
          <span className="font-medium text-sm text-white">
            {brandGradient.primary.angle}° · Silk-Refraction
          </span>
        </div>
        <div className="flex flex-wrap gap-4">
          {brandGradient.primary.stops.map((stop) => (
            <div className="flex items-center gap-2" key={`${stop.color}-${stop.position}`}>
              <span
                className="size-5 rounded-xs border border-border/50"
                style={{ backgroundColor: stop.color }}
              />
              <span className="font-mono text-muted-foreground text-xs tabular-nums">
                {stop.color} · {stop.position}%
              </span>
            </div>
          ))}
        </div>

        {/* allow-palette: canonical obsidian specimen demonstrating dark signature accent */}
        <div
          className="mt-6 flex flex-col justify-between gap-3 rounded-lg p-5"
          style={{ backgroundColor: colors.neutral[950], color: colors.neutral[50] }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono opacity-70">
              brandGradient.signature · {brandGradient.signature.angle}° on {colors.neutral[950]}
            </span>
            <span className="font-mono opacity-60">5%–10% local highlight</span>
          </div>
          <p className="m-0 font-semibold text-lg tracking-tight">
            Ship{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: brandGradient.signature.css }}
            >
              AI products
            </span>
            , not boilerplate.
          </p>
          <div className="h-0.5 w-full overflow-hidden rounded-full bg-current/10">
            <div
              className="h-full w-2/3 rounded-full"
              style={{ backgroundImage: brandGradient.signature.css }}
            />
          </div>
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Pre-verified foreground and background pairings with measured contrast ratios."
              zh="经对比度核验的官方前景色与背景色推荐组合。"
            />
          </p>
        }
        title="Approved pairings"
        titleZh="核准色彩配对"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {allowedColorCombinations.map((combo) => (
            <div
              className="flex min-h-24 flex-col justify-between rounded-lg border border-border/40 p-4"
              key={combo.name}
              style={{ background: combo.background, color: combo.foreground }}
            >
              <span className="font-medium text-sm">{combo.name}</span>
              <span className="font-mono text-2xs opacity-80">{combo.contrast}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Usage guardrails" titleZh="禁止误用规范">
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="m-0 mb-3 font-sans text-base text-foreground">
              <LocaleText
                en={`Logo guardrails (${logoProhibitedUses.length})`}
                zh={`标志禁用项 (${logoProhibitedUses.length})`}
              />
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {logoProhibitedUses.map((rule) => (
                <li className="rounded-md border border-border bg-card p-3.5" key={rule.id}>
                  <span className="font-medium text-foreground text-xs">{rule.name}</span>
                  <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
                    {rule.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="m-0 mb-3 font-sans text-base text-foreground">
              <LocaleText
                en={`Color guardrails (${colorProhibitedUses.length})`}
                zh={`色彩禁用项 (${colorProhibitedUses.length})`}
              />
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {colorProhibitedUses.map((rule) => (
                <li className="rounded-md border border-border bg-card p-3.5" key={rule.id}>
                  <span className="font-medium text-foreground text-xs">{rule.name}</span>
                  <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
                    {rule.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section title="Brand easing" titleZh="品牌缓动曲线">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(brandEasing).map(([name, points]) => (
            <div
              className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4"
              key={name}
            >
              <Mono>{name}</Mono>
              <span className="font-mono text-muted-foreground text-xs tabular-nums">
                cubic-bezier({(points as readonly number[]).join(", ")})
              </span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
