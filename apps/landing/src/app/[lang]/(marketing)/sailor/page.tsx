import { brand } from "@nebutra/brand/metadata";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { CopyButton } from "@nebutra/ui/primitives";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CapabilityMatrixSection } from "@/components/landing/CapabilityMatrixSection";
import { CommandInstallBox } from "@/components/landing/CommandInstallBox";
import { Link } from "@/i18n/navigation";
import { PUBLIC_DOCS_BASE_URL } from "@/lib/docs-links";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { REPO_URL } from "@/nebutra/data/repo";
import { SailorCli } from "@/nebutra/home/sailor-cli";
import { siteLang } from "@/nebutra/i18n";
import { ACME_SITE, ROUTES } from "@/nebutra/routes";
import { sitePageMeta } from "@/nebutra/seo";
import { Band, Intro } from "@/nebutra/ui/page";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return buildPageMetadata(await sitePageMeta(lang, "/sailor"));
}

const LINK_CLASS =
  "text-secondary-foreground underline-offset-4 transition-colors duration-micro hover:text-foreground hover:underline whitespace-nowrap";

export default async function SailorPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  setRequestLocale(lang);
  const zh = siteLang(lang) === "zh";
  const t = await getTranslations({ locale: lang, namespace: "sitePages.sailor" });
  const designOrigin = getBrandOrigin("design");
  const skillCommand = `npx skills add ${brand.name}/${brand.name}-Sailor`;

  return (
    <main id="main-content">
      <section className="px-8 pt-28 pb-20 xl:px-16">
        <Intro
          level={1}
          lang={lang}
          className="max-w-4xl"
          title={t.rich("hero.title", {
            signature: (chunks) => <span className="signature">{chunks}</span>,
          })}
          lead={t("hero.lead")}
          cn={zh ? undefined : t("hero.cn")}
        />
        <div id="start" className="mt-10 flex scroll-mt-24 flex-col items-start gap-5">
          <CommandInstallBox
            command="npx create-sailor@latest"
            copyLabel={t("install.copyLabel")}
            copiedLabel={t("install.copiedLabel")}
          />

          <div className="inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-card/50 px-3.5 py-2 text-sm">
            <span className="shrink-0 text-xs text-muted-foreground">{t("agentSkill.label")}</span>
            <code className="min-w-0 break-all font-mono text-xs text-foreground" translate="no">
              {skillCommand}
            </code>
            <CopyButton
              value={skillCommand}
              showToast={false}
              tooltipText={t("install.copyLabel")}
              successMessage={t("install.copiedLabel")}
              className="shrink-0"
            />
          </div>

          <nav
            aria-label="Sailor product links"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground"
          >
            <Link href={ROUTES.studio} className={LINK_CLASS}>
              {t("links.studio")}
            </Link>
            <span aria-hidden="true">·</span>
            <a href={designOrigin} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
              {t("links.design")}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={PUBLIC_DOCS_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              {t("links.docs")}
            </a>
            <span aria-hidden="true">·</span>
            <Link href="/features" className={LINK_CLASS}>
              {t("links.features")}
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/pricing" className={LINK_CLASS}>
              {t("links.pricing")}
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/sailor/compare" className={LINK_CLASS}>
              {t("links.compare")}
            </Link>
            <span aria-hidden="true">·</span>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
              {t("links.source")}
            </a>
            <span aria-hidden="true">·</span>
            <a href={ACME_SITE} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
              {t("links.seeSite")}
            </a>
            <span aria-hidden="true">·</span>
            <Link href="/licensing" className={LINK_CLASS}>
              {t("links.licensing")}
            </Link>
          </nav>
        </div>
      </section>
      <Band>
        <SailorCli
          copy={{
            copyTooltip: t("cli.copyTooltip"),
            copiedMessage: t("cli.copiedMessage"),
            openSampleAria: t("cli.openSampleAria"),
            captionBefore: t("cli.captionBefore"),
            captionAfter: t("cli.captionAfter"),
          }}
        />
      </Band>
      <div className="border-t border-border">
        <CapabilityMatrixSection />
      </div>
    </main>
  );
}
