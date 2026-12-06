/**
 * Playbook — curated directory of live surfaces that ship inside the product.
 *
 * Linked from the footer "Resources" column. Entries are grouped by category
 * and rendered by `app/[lang]/(marketing)/playbook/page.tsx`. Structure only —
 * copy (category/item label + description) lives in
 * `apps/landing/messages/*.json` under the `playbookCatalog` namespace.
 */

import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { Droplet, Eye, Sparkles } from "@nebutra/icons";
import type { ComponentType } from "react";
import { env } from "@/lib/env";

export type PlaybookCategoryId = "design";

export interface PlaybookCategory {
  id: PlaybookCategoryId;
}

export interface PlaybookItem {
  id: string;
  category: PlaybookCategoryId;
  icon: ComponentType<{ className?: string }>;
  /** Absolute URL, or an app-relative path resolved against NEXT_PUBLIC_APP_URL. */
  href: string;
  /** When true, `href` is relative to the dashboard app domain. */
  app?: boolean;
  /** Opens in a new tab (always true for app + absolute links). */
  external?: boolean;
  /** When true, look up `items.<id>.badge` in the message namespace. */
  badge?: boolean;
}

export const PLAYBOOK_CATEGORIES: PlaybookCategory[] = [{ id: "design" }];

export const PLAYBOOK_ITEMS: PlaybookItem[] = [
  // Design & Theming
  {
    id: "sailor-studio",
    category: "design",
    icon: Sparkles,
    href: "/sailor/studio",
    app: false,
  },
  {
    id: "color-tokens",
    category: "design",
    icon: Droplet,
    href: `${getBrandOrigin("design")}/tokens/color`,
    external: true,
  },
  {
    id: "icon-library",
    category: "design",
    icon: Eye,
    href: `${getBrandOrigin("design")}/icons`,
    external: true,
  },
];

/** Resolve an item's link to a fully-qualified, navigable URL. */
export function resolvePlaybookHref(item: PlaybookItem): string {
  if (!item.app) return item.href;
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  return `${base}${item.href}`;
}

/** App-domain and absolute links open in a new tab; in-site routes do not. */
export function isPlaybookExternal(item: PlaybookItem): boolean {
  return item.external ?? (item.app === true || item.href.startsWith("http"));
}
