import { cn } from "@nebutra/ui/utils";

/**
 * The marker on a link to a page that has no version in the language being
 * read: a small "EN" tag, quiet enough to sit in a rail of thirty links, and a
 * sentence for a screen reader in the reader's own language.
 *
 * One pattern everywhere the site is translated: on the link when its list
 * mixes translated and English pages, once on the list's heading when every
 * page in it is English. The link itself also carries `hrefLang="en"`.
 *
 * No hooks and no "use client", so the server-rendered page bodies and the
 * client shell share it. Without a `label` the tag itself is read out, which
 * is how the legend that explains it uses it.
 *
 * `tone="inherit"` takes the colour of the text around it, for a tag inside a
 * filled button, where the muted grey would not hold its contrast.
 */
export function EnglishMark({
  label,
  className,
  tone = "quiet",
}: {
  label?: string;
  className?: string;
  tone?: "quiet" | "inherit";
}) {
  return (
    <span className={cn("inline-flex shrink-0 items-center", className)}>
      <span
        aria-hidden={label ? true : undefined}
        className={cn(
          "rounded-[var(--radius-sm)] border px-1 font-mono text-2xs leading-4 tracking-normal",
          tone === "quiet"
            ? "border-hairline text-muted-foreground"
            : "border-current/40 text-current",
        )}
        lang="en"
      >
        EN
      </span>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
