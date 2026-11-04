/**
 * The one rail item that stands for the page being read: its own entry, or
 * else the deepest entry it sits under. A template's detail page is not in the
 * rail, but "Pro templates" is, and that is where the reader is.
 */
export function activeHref(
  items: readonly { href: string }[],
  pathname: string,
): string | undefined {
  let parent: string | undefined;
  for (const { href } of items) {
    if (href === pathname) return href;
    if (pathname.startsWith(`${href}/`) && href.length > (parent?.length ?? 0)) parent = href;
  }
  return parent;
}
