import { usePathname } from "next/navigation";
import { type Locale, localeFromPath } from "./locale";
import { type ShellMessages, shellMessages, type VisualMessages, visualMessages } from "./messages";

/**
 * The language of the page being read, from its URL.
 *
 * The path is known during the static render as well as in the browser, so a
 * shell component renders the right language on the server with no header or
 * cookie read, and agrees with itself on hydration. Named for the site, not
 * `useLocale`: @nebutra/ui/config has one of those, for component strings.
 */
export function useSiteLocale(): Locale {
  return localeFromPath(usePathname() ?? "/");
}

/** The header, rail, footer and palette strings for the page being read. */
export function useShellMessages(): ShellMessages {
  return shellMessages(useSiteLocale());
}

/** The home page's live pieces' strings for the page being read. */
export function useVisualMessages(): VisualMessages {
  return visualMessages(useSiteLocale());
}
