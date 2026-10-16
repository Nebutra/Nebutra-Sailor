import {
  ChartActivity,
  CreditCard,
  Key,
  Lightning,
  Connection as Plug,
  Servers,
  SettingsGear,
  Shield,
  Users,
  Webhook,
} from "@nebutra/icons";
import type { DashboardNavItem } from "./dashboard-nav";

/**
 * The product sidebar's destinations. `pnpm template:build` puts
 * `nav-items.for-template.ts` in place of this file, so a fresh project's
 * sidebar carries none of Nebutra's own products. Both export the same names.
 */

/** Hidden when the Startup OS prototype is off (getDashboardNavItems). */
export const STARTUP_OS_HREF = "/startup-os";

export const DASHBOARD_NAV_ITEMS: readonly DashboardNavItem[] = [
  {
    href: STARTUP_OS_HREF,
    label: "Startup OS",
    icon: Lightning,
    group: "Build",
    badge: { label: "Alpha", tone: "beta" },
  },
  { href: "/integrations", label: "Connectors", icon: Plug, group: "Build" },
  { href: "/cofounder", label: "Match your cofounder", icon: Users, group: "Build" },
  { href: "/settings/api-keys", label: "Api Keys", icon: Key, group: "Developer tools" },
  { href: "/settings/webhooks", label: "Webhooks", icon: Webhook, group: "Developer tools" },
  {
    href: "/settings/provider-keys",
    label: "Provider Keys",
    icon: Servers,
    group: "Developer tools",
  },
  { href: "/usage", label: "Usage", icon: ChartActivity, group: "Workspace" },
  { href: "/billing", label: "Billing", icon: CreditCard, group: "Workspace" },
  { href: "/settings", label: "Settings", icon: SettingsGear, group: "Workspace" },
  {
    href: "/admin",
    label: "Admin",
    icon: Shield,
    group: "Admin",
    badge: { label: "Owner", tone: "owner" },
  },
];
