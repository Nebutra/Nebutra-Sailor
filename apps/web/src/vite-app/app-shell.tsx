import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

/**
 * The signed-in shell's product-specific parts: the nav, where the brand mark
 * leads, and the dev-only tools. `pnpm template:build` puts
 * `app-shell.for-template.tsx` in place of this file, so a fresh project's
 * shell carries none of Nebutra's own products. Both export the same names.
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
    id: "product",
    to: "/startup-os",
    labelKey: "startupOs",
    icon: "product",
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
export const APP_HOME = "/startup-os" as const;

/** Rendered at the end of the signed-in shell. */
export function AppDevtools() {
  return import.meta.env.DEV ? <ReactQueryDevtools initialIsOpen={false} /> : null;
}
