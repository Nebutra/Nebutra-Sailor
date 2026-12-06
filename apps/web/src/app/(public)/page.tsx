import { brand } from "@nebutra/brand/metadata";
import { getBrandOrigin, getDocsUrl } from "@nebutra/brand/metadata-helpers";
import { toContentLocale, toOpenGraphLocale } from "@nebutra/i18n/locales";
import {
  ArrowRight,
  CreditCard,
  Key,
  Connection as Plug,
  Servers,
  SettingsGear,
  Webhook,
} from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { BrandLogo, webBrandLabels } from "@/components/brand/brand-assets";
import { getAuth } from "@/lib/auth";
import { resolveAuthenticatedHomePath } from "@/lib/authenticated-home-path";

const BOILERPLATE_MODULES = [
  { id: "connectors", href: "/integrations", icon: Plug },
  { id: "apiKeys", href: "/settings/api-keys", icon: Key },
  { id: "webhooks", href: "/settings/webhooks", icon: Webhook },
  { id: "providerKeys", href: "/settings/provider-keys", icon: Servers },
  { id: "billing", href: "/billing", icon: CreditCard },
  { id: "settings", href: "/settings", icon: SettingsGear },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("copy.publicConsole");
  const title = t("seoTitle", { brandName: brand.name });
  const description = t("seoDescription", { brandName: brand.name });

  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: toOpenGraphLocale(toContentLocale(locale)),
    },
  };
}

export default async function PublicConsoleEntryPage() {
  const auth = await getAuth().catch(() => null);
  if (auth?.userId) {
    redirect(resolveAuthenticatedHomePath());
  }

  const t = await getTranslations("copy.publicConsole");
  const landingOrigin = getBrandOrigin("landing");
  const statusOrigin = getBrandOrigin("status");
  const docsUrl = getDocsUrl();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-6">
          <Link href="/" aria-label={webBrandLabels.homeLink} className="inline-flex items-center">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost">
              <Link href="/sign-in">{t("signIn")}</Link>
            </Button>
            <Button asChild size="sm" variant="ink">
              <Link href="/sign-up">{t("createAccount")}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-6 py-16 md:py-24"
      >
        <div className="max-w-2xl">
          <h1 className="font-heading text-balance text-3xl tracking-tight text-foreground sm:text-4xl">
            {t("title", { brandName: brand.name })}
          </h1>
          <p className="mt-3 text-pretty text-base leading-relaxed text-muted-foreground">
            {t("subtitle")}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="ink">
              <Link href="/sign-in">
                {t("signIn")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/sign-up">{t("createAccount")}</Link>
            </Button>
          </div>
        </div>

        <section
          aria-labelledby="workspace-modules-heading"
          className="mt-14 border-t border-border pt-10"
        >
          <h2 id="workspace-modules-heading" className="text-sm text-muted-foreground">
            {t("modulesHeading")}
          </h2>
          <div className="mt-4 grid gap-px overflow-hidden rounded-[var(--radius-xl)] border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {BOILERPLATE_MODULES.map(({ id, href, icon: Icon }) => (
              <Link
                key={id}
                href={href}
                className="group flex flex-col bg-card p-5 transition-colors hover:bg-muted/40"
              >
                <span className="inline-flex size-8 items-center justify-center rounded-[var(--radius-md)] border border-border bg-muted/40 text-foreground">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className="mt-4 text-sm font-medium text-foreground">
                  {t(`modules.${id}.title`)}
                </span>
                <span className="mt-1 text-pretty text-xs leading-relaxed text-muted-foreground">
                  {t(`modules.${id}.description`)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-muted-foreground">
          <span>{brand.name}</span>
          <nav aria-label={webBrandLabels.primaryNavigation} className="flex flex-wrap gap-5">
            <a href={docsUrl} className="transition-colors hover:text-foreground">
              {t("links.docs")}
            </a>
            <a href={statusOrigin} className="transition-colors hover:text-foreground">
              {t("links.status")}
            </a>
            <a
              href={`${landingOrigin}/privacy`}
              className="transition-colors hover:text-foreground"
            >
              {t("links.privacy")}
            </a>
            <a href={`${landingOrigin}/terms`} className="transition-colors hover:text-foreground">
              {t("links.terms")}
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
