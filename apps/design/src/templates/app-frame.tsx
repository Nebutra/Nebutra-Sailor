"use client";

import {
  Bell,
  BookOpen,
  ChartActivity,
  GridSquare,
  Home,
  Layers,
  Lifebuoy,
  MagnifyingGlass,
  Servers,
  SettingsGear,
} from "@nebutra/icons";
import { AppShell } from "@nebutra/ui/layout";
import {
  SidebarNav,
  type SidebarNavIcon,
  SidebarUsageMeter,
  SidebarWorkspacePlate,
  UserMenu,
} from "@nebutra/ui/patterns";
import { Button, CommandMenu } from "@nebutra/ui/primitives";
import { type ReactNode, useState } from "react";

export type AppFrameSection =
  | "home"
  | "monitoring"
  | "deployments"
  | "projects"
  | "services"
  | "settings";

export interface AppFrameProps {
  /** The sidebar item for the page being shown. */
  active?: AppFrameSection | undefined;
  /**
   * Where an app route really points, keyed by the route. Leave it out in an
   * app; a preview uses it to send each route to another page of the kit.
   */
  links?: Readonly<Record<string, string>> | undefined;
  children: ReactNode;
}

const NAV: { id: AppFrameSection; label: string; route: string; icon: SidebarNavIcon }[] = [
  { id: "home", label: "Home", route: "/", icon: Home },
  { id: "projects", label: "Projects", route: "/projects", icon: GridSquare },
  { id: "deployments", label: "Deployments", route: "/deployments", icon: Layers },
  { id: "services", label: "Services", route: "/services/new", icon: Servers },
  { id: "monitoring", label: "Monitoring", route: "/monitoring", icon: ChartActivity },
];

const CREATE = [
  { id: "new-project", label: "New project", route: "/projects/new" },
  { id: "new-service", label: "New service", route: "/services/new" },
];

/**
 * The shell every app page sits in: workspace, navigation and plan usage on
 * the side, search and the person on top. A Sailor app already has one; this
 * is the reference the page templates are shown inside.
 */
export function AppFrame({ active, links, children }: AppFrameProps) {
  const to = (route: string) => links?.[route] ?? route;

  return (
    <AppShell
      header={<FrameHeader to={to} />}
      sidebar={
        <SidebarNav
          footer={
            <SidebarUsageMeter
              label="Build minutes"
              limit={6000}
              plan="Pro plan"
              used={3904}
              valueLabel="3,904 of 6,000"
            />
          }
          footerItems={[
            {
              id: "settings",
              label: "Settings",
              href: to("/settings"),
              icon: SettingsGear,
              isActive: active === "settings",
            },
            { id: "docs", label: "Documentation", href: to("/docs"), icon: BookOpen },
            { id: "support", label: "Support", href: to("/support"), icon: Lifebuoy },
          ]}
          header={<SidebarWorkspacePlate name="Acme Robotics" plan="Pro" />}
          navLabel="Workspace"
          sections={[
            {
              id: "main",
              items: NAV.map((item) => ({
                id: item.id,
                label: item.label,
                icon: item.icon,
                href: to(item.route),
                isActive: item.id === active,
              })),
            },
          ]}
        />
      }
      surface="inset"
    >
      {children}
    </AppShell>
  );
}

function FrameHeader({ to }: { to: (route: string) => string }) {
  const [open, setOpen] = useState(false);
  const go = (route: string) => {
    setOpen(false);
    // Swap for your router's navigation.
    window.location.assign(to(route));
  };

  return (
    <div className="flex w-full items-center gap-2">
      <Button
        aria-haspopup="dialog"
        className="w-full max-w-xs justify-start text-muted-foreground"
        onClick={() => setOpen(true)}
        prefix={<MagnifyingGlass aria-hidden="true" />}
        size="sm"
        variant="outline"
      >
        <span className="truncate">Search or jump to</span>
      </Button>
      <CommandMenu.Root
        description="Jump to a page or start something new."
        open={open}
        setOpen={setOpen}
      >
        <CommandMenu.Input placeholder="Search pages and actions" />
        <CommandMenu.List>
          <CommandMenu.Empty>Nothing matches.</CommandMenu.Empty>
          <CommandMenu.Group heading="Go to">
            {[...NAV, { id: "settings", label: "Settings", route: "/settings" }].map((item) => (
              <CommandMenu.Item key={item.id} onSelect={() => go(item.route)} value={item.label}>
                {item.label}
              </CommandMenu.Item>
            ))}
          </CommandMenu.Group>
          <CommandMenu.Group heading="Create">
            {CREATE.map((item) => (
              <CommandMenu.Item key={item.id} onSelect={() => go(item.route)} value={item.label}>
                {item.label}
              </CommandMenu.Item>
            ))}
          </CommandMenu.Group>
        </CommandMenu.List>
      </CommandMenu.Root>

      <div className="ms-auto flex items-center gap-1">
        <Button aria-label="Notifications, 3 unread" shape="square" size="sm" variant="ghost">
          <span className="relative">
            <Bell aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute -end-0.5 -top-0.5 size-1.5 rounded-full bg-primary"
            />
          </span>
        </Button>
        <UserMenu
          groups={[
            {
              id: "account",
              items: [
                { id: "profile", label: "Profile", href: to("/settings") },
                { id: "billing", label: "Billing", href: to("/settings/billing") },
              ],
            },
            {
              id: "session",
              items: [
                {
                  id: "sign-out",
                  label: "Sign out",
                  destructive: true,
                  onSelect: () => window.location.assign(to("/sign-in")),
                },
              ],
            },
          ]}
          user={{ name: "Mei Lin", email: "mei@acme.com" }}
        />
      </div>
    </div>
  );
}
