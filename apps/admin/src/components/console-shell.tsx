"use client";

import { brand } from "@nebutra/brand/metadata";
import { Inbox, Layers, Router, Servers, SidebarLeft, Users } from "@nebutra/icons";
import { AppShell } from "@nebutra/ui/layout";
import {
  SidebarLogoPlate,
  SidebarNav,
  type SidebarNavIcon,
  type SidebarNavItem,
  type SidebarNavRenderLinkProps,
  SidebarWorkspacePlate,
} from "@nebutra/ui/patterns";
import { Tooltip, TooltipContent, TooltipTrigger } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import type { StaffContext } from "@/lib/staff";
import { CommandPalette } from "./command-palette";
import { type ConsoleTab, isConsoleTabActive } from "./console-tabs";

const TAB_ICON: Record<string, SidebarNavIcon> = {
  "/": Inbox,
  "/fleet": Servers,
  "/supply": Router,
  "/staff": Users,
};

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
      {...(className ? { className } : {})}
      {...(ariaCurrent ? { "aria-current": ariaCurrent } : {})}
      {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
      {...(onClick ? { onClick } : {})}
    >
      {children}
    </Link>
  );
}

/**
 * Recessed 3-tier workspace shell: 224 px calm left rail (workspace plate,
 * ⌘K command bar, spring-pill navigation, staff identity) + inset working sheet.
 * No Settings tab — configuration lives inside the domain that needs it.
 */
export function ConsoleShell({
  staff,
  environment,
  tabs,
  children,
}: {
  staff: StaffContext;
  environment: string;
  tabs: ConsoleTab[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const workspaceName = `${brand.name} Admin`;
  const initial = (staff.email[0] ?? "?").toUpperCase();
  const staffSummary = `${staff.email} · ${staff.role}`;

  const navItems: SidebarNavItem[] = tabs.map((tab) => {
    const item: SidebarNavItem = {
      id: tab.href,
      label: tab.label,
      href: tab.href,
      icon: TAB_ICON[tab.href] ?? Layers,
      isActive: isConsoleTabActive(pathname, tab.href),
    };
    if (tab.count !== undefined) {
      item.badge = {
        label: String(tab.count),
        tone: tab.href === "/" && tab.count > 0 ? "new" : "beta",
      };
    }
    return item;
  });

  const sidebarHeader = (
    <div className={cn("flex flex-col gap-2.5", collapsed && "items-center")}>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <SidebarWorkspacePlate
              name={workspaceName}
              plan={environment}
              collapsed
              hideChevron
              onClick={() => router.push("/")}
            />
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            {workspaceName} · {environment}
          </TooltipContent>
        </Tooltip>
      ) : (
        <SidebarWorkspacePlate
          name={workspaceName}
          plan={environment}
          hideChevron
          onClick={() => router.push("/")}
        />
      )}
      <CommandPalette tabs={tabs} collapsed={collapsed} />
    </div>
  );

  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const collapseButton = (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={toggleLabel}
          onClick={() => setCollapsed((prev) => !prev)}
          className="relative inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-sidebar-foreground/60 transition-colors duration-micro ease-out after:absolute after:-inset-1.5 after:content-[''] hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
        >
          <SidebarLeft className="size-4" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent side={collapsed ? "right" : "top"} sideOffset={6}>
        {toggleLabel}
      </TooltipContent>
    </Tooltip>
  );

  const avatar = (
    <span
      role="img"
      aria-label={staffSummary}
      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground font-medium text-background text-xs"
    >
      {initial}
    </span>
  );

  const sidebarFooter = collapsed ? (
    <div className="flex flex-col items-center gap-2">
      {collapseButton}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={staffSummary}
            onClick={() => router.push("/staff")}
            className="relative inline-flex size-8 items-center justify-center rounded-full transition-colors duration-micro ease-out hover:bg-sidebar-accent/70"
          >
            {avatar}
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {staffSummary}
        </TooltipContent>
      </Tooltip>
    </div>
  ) : (
    <div className="flex min-w-0 items-center gap-2.5 px-1">
      {avatar}
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium text-sidebar-foreground text-xs leading-4">
          {staff.email}
        </div>
        <div className="truncate font-mono text-sidebar-foreground/60 text-xs leading-4">
          {staff.role}
        </div>
      </div>
      {collapseButton}
    </div>
  );

  return (
    <AppShell
      surface="inset"
      sidebarWidth={224}
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      primaryNavLabel="Console"
      mobileBar={
        <span className="flex min-w-0 items-center gap-2">
          <SidebarLogoPlate name={brand.name} size="sm" />
          <span className="truncate font-medium text-sm">{workspaceName}</span>
          <span className="shrink-0 rounded-full border border-border px-1.5 text-muted-foreground text-xs leading-4">
            {environment}
          </span>
        </span>
      }
      sidebar={
        <SidebarNav
          navLabel="Console"
          sections={[{ id: "console", items: navItems }]}
          collapsed={collapsed}
          header={sidebarHeader}
          footer={sidebarFooter}
          renderLink={renderNextLink}
        />
      }
      contentClassName="mx-auto flex w-full min-w-0 max-w-wide flex-col gap-5 px-4 py-6 sm:px-6 sm:py-7"
    >
      {children}
    </AppShell>
  );
}
