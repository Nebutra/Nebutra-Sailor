/**
 * The signed-in shell's product-specific parts: the nav, where the brand mark
 * leads, and the dev-only tools. Add your own pages to APP_NAV as you build
 * them. Exports the same names as the file it replaces.
 */

export type AppNavIcon = "overview" | "workspace" | "billing" | "settings" | "welcome" | "product";

export type AppNavSection = "workspace" | "account" | "preview";

export interface AppNavItem {
  id: string;
  to: string;
  search?: Record<string, string>;
  labelKey: string;
  icon: AppNavIcon;
  section: AppNavSection;
}

export const APP_NAV: readonly AppNavItem[] = [
  {
    id: "overview",
    to: "/",
    labelKey: "overview",
    icon: "overview",
    section: "workspace",
  },
  {
    id: "workspace",
    to: "/settings",
    search: { tab: "workspace" },
    labelKey: "workspace",
    icon: "workspace",
    section: "workspace",
  },
  {
    id: "billing",
    to: "/billing",
    labelKey: "billing",
    icon: "billing",
    section: "workspace",
  },
  {
    id: "settings",
    to: "/settings",
    search: { tab: "profile" },
    labelKey: "settings",
    icon: "settings",
    section: "account",
  },
  ...(import.meta.env.VITE_SAILOR_PREVIEW
    ? [
        {
          id: "welcome",
          to: "/welcome",
          labelKey: "welcome",
          icon: "welcome" as const,
          section: "preview" as const,
        },
      ]
    : []),
];

/** Where the brand mark and primary workspace links lead. */
export const APP_HOME = "/" as const;

/** Rendered at the end of the signed-in shell. None in a fresh project. */
export function AppDevtools() {
  return null;
}
