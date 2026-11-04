import { ButtonLink } from "@nebutra/ui/primitives";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { EnglishMark } from "@/components/site-english";
import { type Locale, linksToEnglish, localizePath } from "@/lib/i18n/locale";
import { shellMessages } from "@/lib/i18n/messages";
import { BAND } from "../../(tokens)/tokens/_components/primitives";

/**
 * The pieces the translated page bodies share.
 *
 * A body is rendered once per language, so its anchors cannot come from its
 * heading: `sectionId("设计原则")` is empty. `HubSection` is the token pages'
 * `Section` with the id passed in, and each body passes the slug of the
 * English heading, so `/design#principles` and `/zh/design#principles` land on
 * the same section and a link copied in one language works in the other.
 */
export function HubSection({
  id,
  title,
  note,
  children,
}: {
  /** `sectionId` of the English title. */
  id: string;
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${BAND} scroll-mt-20 border-border border-t py-12`} id={id}>
      {/* Text only: the on-this-page rail reads this heading's text back out. */}
      <h2
        className="m-0 text-2xl text-foreground leading-heading tracking-heading"
        id={`${id}-heading`}
      >
        {title}
      </h2>
      {note ? (
        <div className="mt-3 mb-8 flex max-w-3xl flex-col gap-3 text-base text-neutral-11 [&_p]:m-0">
          {note}
        </div>
      ) : (
        <div className="mb-8" />
      )}
      {children}
    </section>
  );
}

/**
 * A link to a page of this site from a page in `locale`: to its version in
 * that language when there is one, otherwise to the English page, marked.
 * `mark={false}` leaves the marker to the group (`EnglishGroupMark`) when
 * every link in the list is English; the link still says `hrefLang="en"`.
 */
export function LocalLink({
  href,
  locale,
  className,
  mark = true,
  children,
}: {
  href: string;
  locale: Locale;
  className?: string;
  mark?: boolean;
  children: ReactNode;
}) {
  const english = linksToEnglish(href, locale);
  return (
    <Link
      className={className}
      href={localizePath(href, locale)}
      hrefLang={english ? "en" : undefined}
    >
      {children}
      {english && mark ? <EnglishMark label={shellMessages(locale).english.link} /> : null}
    </Link>
  );
}

/** `LocalLink` as a button: the same destination rule, the marker in the button's own colour. */
export function LocalButtonLink({
  href,
  locale,
  children,
  ...props
}: ComponentProps<typeof ButtonLink> & { href: string; locale: Locale }) {
  const english = linksToEnglish(href, locale);
  return (
    <ButtonLink {...props} href={localizePath(href, locale)} hrefLang={english ? "en" : undefined}>
      {children}
      {english ? <EnglishMark label={shellMessages(locale).english.link} tone="inherit" /> : null}
    </ButtonLink>
  );
}

/**
 * The marker for a list whose pages are all English, set once at the end of
 * the list's intro instead of on every card in it. Never inside the heading:
 * the on-this-page rail reads the heading's text.
 *
 * Given the list's links, it decides for itself: shown when every link to a
 * page of this site goes to an English one. Other sites and items with no
 * link do not count either way.
 */
export function EnglishGroupMark({
  locale,
  hrefs,
}: {
  locale: Locale;
  hrefs: ReadonlyArray<string | undefined>;
}) {
  const pages = hrefs.filter(
    (href): href is string => !!href && href.startsWith("/") && !href.startsWith("//"),
  );
  if (pages.length === 0 || !pages.every((href) => linksToEnglish(href, locale))) return null;
  return (
    <EnglishMark className="ms-1.5 align-middle" label={shellMessages(locale).english.group} />
  );
}

/** A list joined the way the language joins one: "a, b, c" or "a、b、c". */
export function joinList(items: readonly string[], locale: Locale): string {
  return items.join(locale === "zh-CN" ? "、" : ", ");
}
