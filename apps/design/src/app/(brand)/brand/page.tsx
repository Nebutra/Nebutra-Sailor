// @brand-exempt: this page IS the brand — swatch labels and identity tokens render live from @nebutra/brand.
import {
  allowedColorCombinations,
  brand,
  brandGradient,
  type ColorProhibitedUse,
  colorProhibitedUses,
  colors,
  type LogoProhibitedUse,
  logoColorUsage,
  logoEditions,
  logoMinSize,
  logoProhibitedUses,
  logoSafetyZone,
  logoVariants,
} from "@nebutra/brand";
import { publicAssetUrl } from "@nebutra/brand/metadata-helpers";
import { ArrowRight } from "@nebutra/icons";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LocaleText } from "@/components/locale-provider";
import { type LogoAsset, logoMarkup } from "@/lib/brand-assets";
import { SITE_NAME } from "@/lib/site";
import { BAND, Mono, PageHeader } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Brand — Visual Identity",
  description: `Official marks, clear-space geometry, color scales, Silk-Refraction gradient, and usage guardrails for ${SITE_NAME}.`,
};

const SAFETY_DEMO_HEIGHT = 64;
const CDN_COLOR_ASSETS = new Set<LogoAsset>([
  "logo-color",
  "logo-horizontal-en",
  "logo-horizontal-zh",
]);

const EDITION_COPY_EN: Record<
  keyof typeof logoEditions,
  { badge: string; description: string; useCases: string }
> = {
  compliant: {
    badge: "Active standard",
    description:
      "Standardized Chinese glyph geometry unified across all product chrome, web properties, commercial collateral, and trademark filings.",
    useCases: "App UI · Website · Product embeds · Marketing · Legal & trademark filings",
  },
  classic: {
    badge: "Archived",
    description:
      "Early stylized Chinese lettering preserved strictly for historical brand lineage; retired from all new surfaces.",
    useCases: "Historical archive only",
  },
};

const VARIANT_LABELS_EN: Record<keyof typeof logoVariants, string> = {
  horizontal: "Horizontal",
  vertical: "Vertical",
  horizontalMono: "Horizontal mono",
  verticalMono: "Vertical mono",
  logomark: "Logomark",
  wordmark: "Wordmark",
};

const VARIANT_LABELS_ZH: Record<keyof typeof logoVariants, string> = {
  horizontal: "横版组合",
  vertical: "竖版组合",
  horizontalMono: "单色横版",
  verticalMono: "单色竖版",
  logomark: "独立图形",
  wordmark: "独立标准字",
};

const PAIRING_COPY: ReadonlyArray<{
  nameEn: string;
  contrastEn?: string;
  contrastZh?: string;
}> = [
  {
    nameEn: "Silk-Refraction gradient + white display type (blue anchor)",
    contrastEn: "Display · Blue anchor ≥ 4.5:1 (no small white text on cyan tail)",
    contrastZh: "首屏展示 · 蓝端 ≥ 4.5:1（青端禁排白小字）",
  },
  {
    nameEn: `Pure white surface + ${brand.name} Blue ink`,
  },
  {
    nameEn: `${brand.name} Blue fill + pure white ink`,
  },
  {
    nameEn: "Obsidian dark canvas + crisp light ink",
  },
  {
    nameEn: "Obsidian dark canvas + Glacier Sky highlight",
  },
  {
    nameEn: `Obsidian dark canvas + ${brand.name} Cyan accent`,
  },
];

const LOGO_GUARDRAILS_EN: Record<LogoProhibitedUse["id"], { name: string; description: string }> = {
  stretch: {
    name: "No stretching or skewing",
    description: "Never distort, stretch, or compress the mark horizontally or vertically.",
  },
  rotate: {
    name: "No rotation",
    description: "Keep the mark at its canonical upright orientation; never tilt or rotate.",
  },
  outline: {
    name: "No strokes or outlines",
    description: "Never add outer or inner strokes around the mark or wordmark.",
  },
  shadow: {
    name: "No drop shadows",
    description: "Never apply drop shadows or outer glows to the mark.",
  },
  "gradient-modify": {
    name: "Preserve gradient stops",
    description: "Never alter the angle or color stops of the official brand gradient.",
  },
  recolor: {
    name: "No arbitrary recoloring",
    description: "Never substitute unapproved hues outside the brand color system.",
  },
  partial: {
    name: "No cropping or partial marks",
    description: "Always render the complete mark geometry; never crop fragments.",
  },
  "modify-elements": {
    name: "No structural edits",
    description: "Never add, delete, or rearrange geometric paths inside the mark.",
  },
  "low-contrast": {
    name: "Maintain surface contrast",
    description: "Never place the mark over backgrounds with insufficient luminance contrast.",
  },
  "complex-bg": {
    name: "Avoid busy backdrops",
    description: "Never place the inverted mark over noisy photography or light surfaces.",
  },
};

const COLOR_GUARDRAILS_EN: Record<ColorProhibitedUse["id"], { name: string; description: string }> =
  {
    "high-saturation-overlay": {
      name: "Clashing saturated backdrops",
      description:
        "Never layer brand blues or cyans directly over saturated red, orange, or yellow fills.",
    },
    "high-brightness-overlay": {
      name: "Low-contrast light-on-light",
      description:
        "Never place light brand tints on pale surfaces or set small white text over the cyan gradient tail.",
    },
    "muddy-darkened-cyan-surface": {
      name: "Muddy darkened cyan backgrounds",
      description: `Never darken ${brand.name} Cyan as a dark-mode surface fill; keep dark canvases on ${colors.neutral[950]} obsidian with 5%–10% signature highlights.`,
    },
    "modify-brand-colors": {
      name: "Altered anchor hex values",
      description: `Never shift the canonical ${brand.name} Blue (${colors.primary[500]}) or ${brand.name} Cyan (${colors.accent[500]}) anchor endpoints.`,
    },
    "non-brand-gradient": {
      name: "Harsh two-stop gradients",
      description:
        "Never interpolate directly between endpoints without the Glacier Silk mid-ribbon cushion.",
    },
  };

function BrandSection({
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

function Swatches({
  scale,
  tokenKey,
  labelEn,
  labelZh,
}: {
  scale: Record<string, string>;
  tokenKey: string;
  labelEn: string;
  labelZh: string;
}) {
  const steps = Object.entries(scale);
  return (
    <div className="mb-8 last:mb-0">
      <div className="mb-2.5 flex flex-wrap items-baseline gap-2.5">
        <Mono>{tokenKey}</Mono>
        <span className="text-foreground text-xs">
          <LocaleText en={labelEn} zh={labelZh} />
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">
          <LocaleText en={`${steps.length} steps`} zh={`${steps.length} 级色阶`} />
        </span>
      </div>
      <div className="grid grid-cols-6 gap-px overflow-hidden rounded-md border border-hairline bg-hairline sm:grid-cols-11">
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
  const variantKeys = Object.keys(logoVariants) as Array<keyof typeof logoVariants>;
  const editionEntries = Object.entries(logoEditions) as Array<
    [keyof typeof logoEditions, (typeof logoEditions)[keyof typeof logoEditions]]
  >;

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/brand" title="Visual identity" titleZh="品牌视觉识别">
        <p>
          <LocaleText
            en={
              <>
                Official marks, clear-space geometry, color scales, and signature gradients rendered
                live from <Mono>@nebutra/brand</Mono>.
              </>
            }
            zh={
              <>
                由 <Mono>@nebutra/brand</Mono>{" "}
                唯一事实源实时渲染的官方标志、安全间距几何、标准色阶与丝绸折射渐变。
              </>
            }
          />
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-card px-3 py-1 text-xs">
            <span className="text-muted-foreground">
              <LocaleText en="Brand" zh="品牌" />
            </span>
            <span className="font-medium text-foreground">
              <LocaleText en={brand.name} zh={`${brand.name} · ${brand.nameCn}`} />
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-card px-3 py-1 text-xs">
            <span className="text-muted-foreground">
              <LocaleText en="Domain" zh="主域名" />
            </span>
            <Mono>{brand.domains.landing.replace(/^https?:\/\//, "")}</Mono>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-card px-3 py-1 text-xs">
            <span className="text-muted-foreground">
              <LocaleText en="Tagline" zh="品牌主张" />
            </span>
            <span className="text-foreground">
              <LocaleText en={brand.tagline} zh={brand.taglineCn} />
            </span>
          </span>
        </div>
      </PageHeader>

      <BrandSection
        id="logo-system"
        note={
          <p>
            <LocaleText
              en="Primary horizontal lockups in English and Chinese, paired with app-icon, monochrome print, and dark-canvas inverted marks."
              zh="中英文标准横版组合标志，以及应用导航栏图标、单色印刷墨稿与暗底反白变体。"
            />
          </p>
        }
        title="Logo system"
        titleZh="标志与组合规范"
      >
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          {/* allow-palette: canonical light paper stage so full-color CDN lockups keep crisp wordmark contrast in dark mode */}
          <div
            className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-hairline p-8"
            style={{ backgroundColor: colors.neutral[50], color: colors.neutral[900] }}
          >
            <Asset asset="logo-horizontal-en" height={52} />
            <span className="font-mono text-2xs opacity-65">
              <LocaleText
                en="logo-horizontal-en · Primary English lockup"
                zh="logo-horizontal-en · 英文标准横版"
              />
            </span>
          </div>
          {/* allow-palette: canonical light paper stage so full-color CDN lockups keep crisp wordmark contrast in dark mode */}
          <div
            className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-hairline p-8"
            style={{ backgroundColor: colors.neutral[50], color: colors.neutral[900] }}
          >
            <Asset asset="logo-horizontal-zh" height={52} />
            <span className="font-mono text-2xs opacity-65">
              <LocaleText
                en="logo-horizontal-zh · Primary Chinese lockup"
                zh="logo-horizontal-zh · 中文标准横版"
              />
            </span>
          </div>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="flex min-h-36 flex-col items-center justify-center gap-4 rounded-lg border border-hairline bg-card p-6">
            <span className="text-foreground">
              <Asset asset="logo-app" height={48} />
            </span>
            <div className="text-center">
              <Mono>logo-app</Mono>
              <p className="m-0 mt-1 text-muted-foreground text-xs">
                <LocaleText en="App navigation & favicon mark" zh="应用导航栏与 Favicon 矢量标志" />
              </p>
            </div>
          </div>

          <div className="flex min-h-36 flex-col items-center justify-center gap-4 rounded-lg border border-hairline bg-card p-6">
            <span className="text-foreground">
              <Asset asset="logo-mono" height={48} />
            </span>
            <div className="text-center">
              <Mono>logo-mono</Mono>
              <p className="m-0 mt-1 text-muted-foreground text-xs">
                <LocaleText
                  en="Monochrome mark for single-ink print & embossing"
                  zh={logoColorUsage.rules.print}
                />
              </p>
            </div>
          </div>

          {/* allow-palette: canonical obsidian stage so the inverted white mark stays white-on-dark in both themes */}
          <div
            className="flex min-h-36 flex-col items-center justify-center gap-4 rounded-lg border border-hairline p-6"
            style={{ backgroundColor: colors.neutral[950], color: colors.neutral[50] }}
          >
            <span>
              <Asset asset="logo-inverse" height={48} />
            </span>
            <div className="text-center">
              <code className="font-mono text-xs opacity-80">logo-inverse</code>
              <p className="m-0 mt-1 text-xs opacity-70">
                <LocaleText
                  en="Inverted white mark reserved for dark surfaces"
                  zh={logoColorUsage.rules.darkBackground}
                />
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
            <div className="inline-block rounded-lg border border-hairline bg-muted p-0.5">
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
            <dd className="m-0 text-foreground">
              <LocaleText
                en={variantKeys.map((key) => VARIANT_LABELS_EN[key]).join(" · ")}
                zh={variantKeys.map((key) => VARIANT_LABELS_ZH[key]).join(" · ")}
              />
            </dd>
          </dl>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {editionEntries.map(([key, edition]) => {
            const en = EDITION_COPY_EN[key];
            return (
              <div className="rounded-lg border border-hairline bg-card p-5" key={edition.version}>
                <p className="m-0 font-medium text-foreground text-sm">
                  <LocaleText
                    en={`${edition.nameEn} · v${edition.version} (${en.badge})`}
                    zh={`${edition.name} · v${edition.version}`}
                  />
                </p>
                <p className="m-0 mt-1.5 text-muted-foreground text-xs leading-relaxed">
                  <LocaleText en={en.description} zh={edition.description} />
                </p>
                <p className="m-0 mt-3 text-muted-foreground text-xs">
                  <LocaleText en={en.useCases} zh={edition.useCases.join(" · ")} />
                </p>
              </div>
            );
          })}
        </div>
      </BrandSection>

      <BrandSection
        id="brand-palette"
        note={
          <p>
            <LocaleText
              en="Canonical 11-step brand scales feeding the upstream design token pipeline."
              zh="作为全站设计令牌上游输入的三组核心标准色阶。"
            />
          </p>
        }
        title="Brand palette"
        titleZh="品牌标准色阶"
      >
        <Swatches
          labelEn={`${brand.name} Blue`}
          labelZh="云毓蓝"
          scale={colors.primary}
          tokenKey="colors.primary"
        />
        <Swatches
          labelEn={`${brand.name} Cyan`}
          labelZh="云毓青"
          scale={colors.accent}
          tokenKey="colors.accent"
        />
        <Swatches
          labelEn="House gray (Slate)"
          labelZh="中性灰阶 (Slate)"
          scale={colors.neutral}
          tokenKey="colors.neutral"
        />
      </BrandSection>

      <BrandSection
        id="brand-gradients"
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
            <LocaleText
              en={`${brandGradient.primary.angle}° · Silk-Refraction`}
              zh={`${brandGradient.primary.angle}° · 丝绸折射主渐变`}
            />
          </span>
        </div>
        <div className="flex flex-wrap gap-4">
          {brandGradient.primary.stops.map((stop) => (
            <div className="flex items-center gap-2" key={`${stop.color}-${stop.position}`}>
              <span
                className="size-5 rounded-xs border border-hairline"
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
          className="mt-6 flex flex-col justify-between gap-3 rounded-lg border border-hairline p-5"
          style={{ backgroundColor: colors.neutral[950], color: colors.neutral[50] }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono opacity-70">
              brandGradient.signature · {brandGradient.signature.angle}° on {colors.neutral[950]}
            </span>
            <span className="font-mono opacity-60">
              <LocaleText en="5%–10% local highlight" zh="5%–10% 局部高光点缀" />
            </span>
          </div>
          <p className="m-0 font-semibold text-lg tracking-tight">
            <LocaleText
              en={
                <>
                  Ship{" "}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{ backgroundImage: brandGradient.signature.css }}
                  >
                    AI products
                  </span>
                  , not boilerplate.
                </>
              }
              zh={
                <>
                  即刻交付{" "}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{ backgroundImage: brandGradient.signature.css }}
                  >
                    AI 原生产品
                  </span>
                  ，告别样板代码。
                </>
              }
            />
          </p>
          <div className="h-0.5 w-full overflow-hidden rounded-full bg-current/10">
            <div
              className="h-full w-2/3 rounded-full"
              style={{ backgroundImage: brandGradient.signature.css }}
            />
          </div>
        </div>
      </BrandSection>

      <BrandSection
        id="approved-pairings"
        note={
          <p>
            <LocaleText
              en="Pre-verified foreground and background pairings with measured WCAG contrast ratios."
              zh="经 WCAG 对比度核验的官方前景色与背景色推荐组合。"
            />
          </p>
        }
        title="Approved pairings"
        titleZh="核准色彩配对"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {allowedColorCombinations.map((combo, index) => {
            const localized = PAIRING_COPY[index];
            return (
              <div
                className="flex min-h-24 flex-col justify-between rounded-lg border border-hairline p-4"
                key={combo.name}
                style={{ background: combo.background, color: combo.foreground }}
              >
                <span className="font-medium text-sm">
                  <LocaleText en={localized?.nameEn ?? combo.name} zh={combo.name} />
                </span>
                <span className="font-mono text-2xs opacity-80 tabular-nums">
                  <LocaleText
                    en={localized?.contrastEn ?? combo.contrast}
                    zh={localized?.contrastZh ?? combo.contrast}
                  />
                </span>
              </div>
            );
          })}
        </div>
      </BrandSection>

      <BrandSection id="usage-guardrails" title="Usage guardrails" titleZh="禁止误用规范">
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="m-0 mb-3 font-sans text-base text-foreground">
              <LocaleText
                en={`Logo guardrails (${logoProhibitedUses.length})`}
                zh={`标志禁用项 (${logoProhibitedUses.length})`}
              />
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {logoProhibitedUses.map((rule) => {
                const en = LOGO_GUARDRAILS_EN[rule.id];
                return (
                  <li className="rounded-md border border-hairline bg-card p-3.5" key={rule.id}>
                    <span className="font-medium text-foreground text-xs">
                      <LocaleText en={en.name} zh={rule.name} />
                    </span>
                    <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
                      <LocaleText en={en.description} zh={rule.description} />
                    </p>
                  </li>
                );
              })}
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
              {colorProhibitedUses.map((rule) => {
                const en = COLOR_GUARDRAILS_EN[rule.id];
                return (
                  <li className="rounded-md border border-hairline bg-card p-3.5" key={rule.id}>
                    <span className="font-medium text-foreground text-xs">
                      <LocaleText en={en.name} zh={rule.name} />
                    </span>
                    <p className="m-0 mt-1 text-muted-foreground text-xs leading-relaxed">
                      <LocaleText en={en.description} zh={rule.description} />
                    </p>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-hairline bg-background px-4 py-3 text-xs">
              <span className="text-neutral-11">
                <LocaleText
                  en="Brand easing curves and spring physics run live in the motion specification."
                  zh="品牌专属缓动曲线与弹簧物理参数已统一在微动效令牌页面提供交互式预览。"
                />
              </span>
              <Link
                className="group inline-flex shrink-0 items-center gap-1 font-medium text-foreground no-underline underline-offset-4 hover:underline"
                href="/tokens/motion"
              >
                <LocaleText en="Open motion tokens" zh="查看微动效令牌" />
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 text-muted-foreground transition-[transform,translate] duration-micro ease-out group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 rtl:rotate-180"
                />
              </Link>
            </div>
          </div>
        </div>
      </BrandSection>
    </div>
  );
}
