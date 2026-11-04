// @brand-exempt: release notes name the packages they describe; no brand colour or domain literal.
import type { Metadata } from "next";
import { changelogs, isDependencyOnly } from "@/lib/changelog";
import { BAND, PageHeader } from "../../(tokens)/tokens/_components/primitives";
import { ChangelogBrowser } from "./_components/changelog-browser";

/**
 * Release notes for the four design packages.
 *
 * The CHANGELOG.md files are compiled into the bundle (`lib/changelog-sources`)
 * and parsed when the page is built, so nothing here touches the filesystem at
 * request time — the page renders the same from a standalone server, a static
 * export or the dev server.
 */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Changelog",
  description:
    "Release notes for @nebutra/ui, @nebutra/tokens, @nebutra/theme and @nebutra/icons, read from the changelog each package publishes.",
};

export default function ChangelogPage() {
  const packages = changelogs();
  const releases = packages.flatMap((entry) => entry.releases);
  const withNotes = releases.filter((release) => release.changes.length > 0).length;
  const dependencyOnly = releases.filter(isDependencyOnly).length;

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/changelog" title="Changelog">
        <p>
          What changed in each release of the design packages, read from the CHANGELOG.md each one
          publishes. Of {releases.length} releases, {withNotes} carry notes of their own and{" "}
          {dependencyOnly} only move other packages to new versions.
        </p>
      </PageHeader>

      <ChangelogBrowser packages={packages} />

      <section
        aria-label="About these notes"
        className={`${BAND} border-border border-t py-8 text-muted-foreground text-sm`}
      >
        <ul className="m-0 flex max-w-3xl list-disc flex-col gap-2 ps-5">
          <li>
            Changesets records versions, not dates, so neither does this page. Releases are listed
            newest first.
          </li>
          <li>
            The licence notes in the 0.1 and 0.2 releases describe MIT. All four packages have since
            moved to Apache-2.0; the notes are kept as they were written.
          </li>
          <li>
            The changelogs are compiled into the site when it is built, from the same files the
            packages ship.
          </li>
        </ul>
      </section>
    </div>
  );
}
