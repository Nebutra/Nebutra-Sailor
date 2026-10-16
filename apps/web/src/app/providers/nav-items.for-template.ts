import {
  ChartActivity,
  Compass,
  CreditCard,
  Key,
  Servers,
  SettingsGear,
  Webhook,
} from "@nebutra/icons";
import type { DashboardNavItem } from "./dashboard-nav";

/**
 * The product sidebar's destinations. Add your own pages to the "Build" group
 * as you make them; "Get started" is the welcome page `pnpm dev` opens on —
 * drop it once you have a home of your own. Exports the same names as the
 * file it replaces.
 */

/** No Startup OS in a fresh project; kept so the shared filter compiles. */
export const STARTUP_OS_HREF = "/startup-os";

export const DASHBOARD_NAV_ITEMS: readonly DashboardNavItem[] = [
  { href: "/welcome", label: "Get started", icon: Compass, group: "Build" },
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
];
