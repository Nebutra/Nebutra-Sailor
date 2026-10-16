"use client";

import { brand } from "@nebutra/brand/metadata";
import { AppShell } from "@nebutra/ui/layout";
import type { SidebarNavRenderLinkProps, SidebarNavSection } from "@nebutra/ui/patterns";
import { SidebarLogoPlate, SidebarNav } from "@nebutra/ui/patterns";
import { Button } from "@nebutra/ui/primitives";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { getDashboardNavGroups, resolveActiveHref } from "@/app/providers/dashboard-nav";
import { NAV_LABEL_KEYS } from "@/app/providers/design-system-shell";
import { BrandLogo } from "@/components/brand/brand-assets";

function renderNextLink({
  href,
  children,
  className,
  "aria-current": ariaCurrent,
  "aria-label": ariaLabel,
  onClick,
}: SidebarNavRenderLinkProps) {
  return (
    <Link
      href={href}
      className={className}
      aria-current={ariaCurrent}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}

/**
 * The product shell for a visitor who has not signed in yet — the same inset
 * surface, rail and navigation as the signed-in app (DesignSystemShell), with
 * a sign-in action where the account row sits. Used by pages that are open to
 * everyone, such as /welcome. Every destination in the rail asks for sign-in.
 */
export function PreviewShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const tNav = useTranslations("Sidebar.nav");
  const t = useTranslations("preview");
  const navLabel = (label: string) => {
    const key = NAV_LABEL_KEYS[label];
    return key ? tNav(key) : label;
  };

  const groups = getDashboardNavGroups().filter((group) => group.title !== "Admin");
  const active = resolveActiveHref(
    pathname,
    groups.flatMap((group) => group.items.map((item) => item.href)),
  );
  const sections: SidebarNavSection[] = groups
    .filter((group) => group.items.length > 0)
    .map((group) => ({
      id: group.title,
      label: navLabel(group.title),
      items: group.items.map((item) => ({
        id: item.href,
        label: navLabel(item.label),
        href: item.href,
        icon: item.icon,
        badge: item.badge ? { ...item.badge, label: navLabel(item.badge.label) } : undefined,
        isActive: item.href === active,
      })),
    }));

  const logo = <BrandLogo variant="mark" className="size-4" />;
  const header = (
    <div className="flex items-center gap-2.5 px-1 py-1">
      <SidebarLogoPlate logo={logo} name={brand.name} />
      <span className="truncate text-sm font-medium text-sidebar-foreground">{brand.name}</span>
    </div>
  );
  const footer = (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-xs text-sidebar-foreground/60">{t("signedOutHint")}</p>
      <Button asChild size="sm" variant="outline" className="w-full justify-center">
        <a href="/sign-in?returnTo=/welcome">{t("signIn")}</a>
      </Button>
    </div>
  );

  return (
    <AppShell
      surface="inset"
      sidebarWidth={240}
      ambientLight
      mobileBar={
        <span className="flex min-w-0 items-center gap-2">
          <SidebarLogoPlate logo={logo} name={brand.name} />
          <span className="truncate text-sm font-medium text-foreground">{brand.name}</span>
        </span>
      }
      sidebar={
        <SidebarNav
          className="group/sidebar"
          sections={sections}
          header={header}
          footer={footer}
          renderLink={renderNextLink}
        />
      }
      contentClassName="dashboard-app-content px-4 py-8 sm:px-6 md:px-10 md:py-10 2xl:px-12"
    >
      {children}
    </AppShell>
  );
}
