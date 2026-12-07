"use client";

import { BrandMark } from "@nebutra/brand";
import {
  ArrowLeft,
  ArrowRight,
  ChartActivity,
  CreditCard,
  Key,
  Menu,
  Connection as Plug,
  Servers,
  SettingsGear,
  Webhook,
} from "@nebutra/icons";
import {
  Button,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { appHref } from "./starter-copy";

type SectionId =
  | "connectors"
  | "apiKeys"
  | "webhooks"
  | "providerKeys"
  | "usage"
  | "billing"
  | "settings";

type GroupId = "build" | "developers" | "workspace";

const NAV_GROUPS: ReadonlyArray<{
  id: GroupId;
  items: ReadonlyArray<{
    id: SectionId;
    icon: typeof Plug;
  }>;
}> = [
  {
    id: "build",
    items: [{ id: "connectors", icon: Plug }],
  },
  {
    id: "developers",
    items: [
      { id: "apiKeys", icon: Key },
      { id: "webhooks", icon: Webhook },
      { id: "providerKeys", icon: Servers },
    ],
  },
  {
    id: "workspace",
    items: [
      { id: "usage", icon: ChartActivity },
      { id: "billing", icon: CreditCard },
      { id: "settings", icon: SettingsGear },
    ],
  },
];

const SECTION_ICONS: Record<SectionId, typeof Plug> = {
  connectors: Plug,
  apiKeys: Key,
  webhooks: Webhook,
  providerKeys: Servers,
  usage: ChartActivity,
  billing: CreditCard,
  settings: SettingsGear,
};

type AppDemoTranslator = (key: string, values?: Record<string, string | number>) => string;

function SidebarNavList({
  activeSection,
  onSelect,
  t,
}: {
  activeSection: SectionId;
  onSelect: (id: SectionId) => void;
  t: AppDemoTranslator;
}) {
  return (
    <nav aria-label={t("navAria")} className="flex flex-1 flex-col gap-5 overflow-y-auto py-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.id} className="flex flex-col gap-1">
          <p className="px-2.5 pb-1 text-xs font-medium text-muted-foreground">
            {t(`groups.${group.id}`)}
          </p>
          {group.items.map(({ id, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <Button
                key={id}
                type="button"
                variant="ghost"
                size="sm"
                aria-current={active ? "page" : undefined}
                onClick={() => onSelect(id)}
                className={cn(
                  "h-9 w-full justify-start gap-2.5 px-2.5 text-start text-sm",
                  active
                    ? "bg-card text-foreground ring-1 ring-border hover:bg-card"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon size={16} aria-hidden="true" className="shrink-0" />
                <span className="truncate">{t(`nav.${id}`)}</span>
              </Button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/**
 * Clean, zero-mock boilerplate application shell for the starter site's `/app`
 * route and embedded homepage hero stage. Mirrors the real authenticated
 * `apps/web` navigation structure with honest empty states so visitors can
 * inspect every Sailor Studio design language on a real SaaS shell without
 * fabricated tenants, users, or metrics.
 */
export function StarterAppWorkspace({
  brandName,
  embedded = false,
}: {
  brandName: string;
  embedded?: boolean;
}) {
  const t = useTranslations("site.appDemo") as unknown as AppDemoTranslator;
  const [activeSection, setActiveSection] = useState<SectionId>("connectors");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const signInUrl = appHref("app:/sign-in") ?? "/pricing";
  const isExternalSignIn = signInUrl.startsWith("http");
  const ActiveIcon = SECTION_ICONS[activeSection];
  const allItems = NAV_GROUPS.flatMap((group) => group.items);

  const handleSelect = (id: SectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const renderSignInLink = (
    label: string,
    variant: "ink" | "outline" | "ghost",
    size: "sm" | "default" = "sm",
    withArrow = false,
    className?: string,
  ) => (
    <Button asChild size={size} variant={variant} className={className}>
      {isExternalSignIn ? (
        <a href={signInUrl}>
          <span>{label}</span>
          {withArrow ? <ArrowRight aria-hidden="true" /> : null}
        </a>
      ) : (
        <Link href={signInUrl}>
          <span>{label}</span>
          {withArrow ? <ArrowRight aria-hidden="true" /> : null}
        </Link>
      )}
    </Button>
  );

  if (embedded) {
    return (
      <div className="flex min-h-[28rem] flex-col overflow-hidden rounded-[var(--radius-2xl)] border border-border bg-muted/40 text-start text-foreground lg:min-h-[32rem] lg:flex-row">
        {/* Calm 224px desktop rail */}
        <aside className="hidden w-56 shrink-0 flex-col p-3 lg:flex">
          <div className="flex h-10 items-center px-2">
            <Link
              href="/app"
              className="flex min-w-0 items-center gap-2 text-foreground transition-colors hover:text-muted-foreground"
            >
              <BrandMark size={20} />
              <span className="truncate text-sm font-medium">{brandName}</span>
            </Link>
          </div>

          <SidebarNavList activeSection={activeSection} onSelect={handleSelect} t={t} />
        </aside>

        {/* Recessed inset workspace sheet */}
        <div className="flex min-w-0 flex-1 flex-col bg-card lg:my-2 lg:me-2 lg:rounded-[var(--radius-xl)] lg:border lg:border-border">
          <div className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border px-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex shrink-0 lg:hidden">
                <BrandMark size={18} />
              </span>
              <p className="truncate text-sm text-foreground">{t(`nav.${activeSection}`)}</p>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link href="/app">
                <span>{t("pageTitle")}</span>
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {/* Mobile section switcher */}
          <div
            role="tablist"
            aria-label={t("navAria")}
            className="flex gap-1.5 overflow-x-auto border-b border-border px-4 py-2.5 lg:hidden"
          >
            {allItems.map(({ id, icon: Icon }) => {
              const active = activeSection === id;
              return (
                <Button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  size="sm"
                  variant={active ? "secondary" : "ghost"}
                  onClick={() => handleSelect(id)}
                  className="shrink-0 gap-1.5"
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{t(`nav.${id}`)}</span>
                </Button>
              );
            })}
          </div>

          <div className="flex flex-1 flex-col px-5 py-6 lg:px-8 lg:py-7">
            <div className="max-w-2xl">
              <h2 className="font-heading text-lg tracking-tight text-foreground">
                {t(`sections.${activeSection}.title`)}
              </h2>
              <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">
                {t(`sections.${activeSection}.description`)}
              </p>
            </div>

            <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[var(--radius-lg)] border border-border bg-background/60 px-6 py-10 text-center">
              <span className="inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] border border-border bg-card text-muted-foreground">
                <ActiveIcon size={18} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base text-foreground">
                {t(`sections.${activeSection}.emptyTitle`)}
              </h3>
              <p className="mt-1.5 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
                {t(`sections.${activeSection}.emptyDescription`)}
              </p>
              <div className="mt-6">
                {renderSignInLink(t("signInToConfigure"), "outline", "sm", true)}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/40 text-foreground">
      {/* Calm 224px desktop rail */}
      <aside className="hidden w-56 shrink-0 flex-col p-3 lg:flex">
        <div className="flex h-10 items-center px-2">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 text-foreground transition-colors hover:text-muted-foreground"
          >
            <BrandMark size={20} />
            <span className="truncate text-sm font-medium">{brandName}</span>
          </Link>
        </div>

        <SidebarNavList activeSection={activeSection} onSelect={handleSelect} t={t} />

        <div className="mt-auto border-t border-border pt-3">
          <Link
            href="/"
            className="flex h-8 items-center gap-2 rounded-[var(--radius-md)] px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <ArrowLeft size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{t("backToSite")}</span>
          </Link>
        </div>
      </aside>

      {/* Recessed inset workspace sheet */}
      <div className="flex min-w-0 flex-1 flex-col bg-card lg:my-2 lg:me-2 lg:rounded-[var(--radius-xl)] lg:border lg:border-border">
        <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 lg:hidden"
                  aria-label={t("openMenu")}
                >
                  <Menu size={16} aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-64 flex-col p-4">
                <SheetHeader className="pb-2 text-start">
                  <SheetTitle className="flex items-center gap-2 text-sm font-medium">
                    <BrandMark size={18} />
                    <span className="truncate">{brandName}</span>
                  </SheetTitle>
                </SheetHeader>
                <SidebarNavList activeSection={activeSection} onSelect={handleSelect} t={t} />
                <div className="mt-auto flex flex-col gap-2 border-t border-border pt-3">
                  <Link
                    href="/"
                    className="flex h-9 items-center gap-2 rounded-[var(--radius-md)] px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                  >
                    <ArrowLeft size={15} aria-hidden="true" className="shrink-0" />
                    <span>{t("backToSite")}</span>
                  </Link>
                  {renderSignInLink(t("signIn"), "ink", "sm", false, "w-full")}
                </div>
              </SheetContent>
            </Sheet>
            <h1 className="truncate text-sm text-foreground">{t(`nav.${activeSection}`)}</h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {renderSignInLink(t("signIn"), "ink", "sm")}
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 lg:px-8 lg:py-10"
        >
          <div className="max-w-2xl">
            <h2 className="font-heading text-xl tracking-tight text-foreground">
              {t(`sections.${activeSection}.title`)}
            </h2>
            <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
              {t(`sections.${activeSection}.description`)}
            </p>
          </div>

          <section
            aria-label={t(`sections.${activeSection}.emptyTitle`)}
            className="mt-8 flex flex-1 flex-col items-center justify-center rounded-[var(--radius-lg)] border border-border bg-background/60 px-6 py-16 text-center"
          >
            <span className="inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] border border-border bg-card text-muted-foreground">
              <ActiveIcon size={18} aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base text-foreground">
              {t(`sections.${activeSection}.emptyTitle`)}
            </h3>
            <p className="mt-1.5 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
              {t(`sections.${activeSection}.emptyDescription`)}
            </p>
            <div className="mt-6">
              {renderSignInLink(t("signInToConfigure"), "outline", "sm", true)}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
