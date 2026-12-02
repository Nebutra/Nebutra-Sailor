import {
  type ComponentsGroupData,
  ComponentsIndexBrowser,
} from "@/components/components-index-browser";
import { LocaleText } from "@/components/locale-provider";
import { COMPONENTS, componentsInGroup, coveredNames, GROUPS } from "@/lib/components/registry";
import { componentExports, storyFor, type UiExport } from "@/lib/components/ui-source";
import { SITE_NAME } from "@/lib/site";

export const metadata = {
  title: `Components — ${SITE_NAME}`,
  description:
    "Interactive primitives, composed components, patterns, and layouts rendered live in the active design language.",
};

interface GroupView {
  id: (typeof GROUPS)[number]["id"];
  label: string;
  note: string;
  importPath: string;
  barrel: string;
  exports: UiExport[];
  covered: UiExport[];
  gaps: UiExport[];
}

function buildGroups(): GroupView[] {
  const claimed = coveredNames();

  return GROUPS.map((group) => {
    const exports = componentExports(group.barrel);
    return {
      id: group.id,
      label: group.label,
      note: group.note,
      importPath: group.importPath,
      barrel: group.barrel,
      exports,
      covered: exports.filter((e) => claimed.has(e.name)),
      gaps: exports.filter((e) => !claimed.has(e.name)),
    };
  });
}

function registryDrift(groups: GroupView[]): { name: string; slug: string; group: string }[] {
  const byGroup = new Map(groups.map((g) => [g.id, new Set(g.exports.map((e) => e.name))]));
  const drift: { name: string; slug: string; group: string }[] = [];

  for (const entry of COMPONENTS) {
    const known = byGroup.get(entry.group);
    if (!known) continue;
    for (const name of entry.covers) {
      if (name.endsWith("Variants")) continue;
      if (/^[a-z]/.test(name)) continue;
      if (!known.has(name)) drift.push({ name, slug: entry.slug, group: entry.group });
    }
  }

  return drift;
}

export default function ComponentsIndexPage() {
  const groups = buildGroups();
  const drift = registryDrift(groups);

  const browserGroups: ComponentsGroupData[] = groups.map((group) => ({
    id: group.id,
    label: group.label,
    note: group.note,
    importPath: group.importPath,
    totalExports: group.exports.length,
    coveredCount: group.covered.length,
    entries: componentsInGroup(group.id),
    gaps: group.gaps.map((gap) => ({
      name: gap.name,
      file: gap.file,
      hasStory: storyFor(gap.file.replace(/^.*?ui\/src\//, "")) !== null,
    })),
  }));

  return (
    <div className="flex flex-col gap-8 pt-10 pb-8">
      <header className="flex max-w-2xl flex-col gap-3">
        <h1 className="m-0 text-4xl text-foreground leading-heading tracking-display">
          <LocaleText en="Components" zh="组件库目录" />
        </h1>
        <p className="m-0 text-base text-neutral-11 leading-relaxed sm:text-lg">
          <LocaleText
            en={
              <>
                {COMPONENTS.length} interactive components rendered live from{" "}
                <code className="font-mono text-ui">@nebutra/ui</code> in your active design
                language.
              </>
            }
            zh={
              <>
                全部 {COMPONENTS.length} 个交互组件均直接导入{" "}
                <code className="font-mono text-ui">@nebutra/ui</code>{" "}
                源码并在当前设计语言下实时绘制。
              </>
            }
          />
        </p>
      </header>

      {drift.length > 0 ? (
        <section
          aria-labelledby="drift-heading"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-5"
        >
          <h2 className="m-0 text-base text-destructive-strong" id="drift-heading">
            Registry drift — {drift.length} claimed export{drift.length === 1 ? "" : "s"} not found
          </h2>
          <ul className="mt-3 flex flex-col gap-1">
            {drift.map((item) => (
              <li className="font-mono text-foreground text-xs" key={`${item.slug}-${item.name}`}>
                {item.name} <span className="text-muted-foreground">— /{item.slug}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ComponentsIndexBrowser groups={browserGroups} />
    </div>
  );
}
