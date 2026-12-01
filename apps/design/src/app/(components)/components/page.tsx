import {
  type ComponentsGroupData,
  ComponentsIndexBrowser,
} from "@/components/components-index-browser";
import { LocaleText } from "@/components/locale-provider";
import {
  COMPONENTS,
  CONSUMER_COUNT_MEASURED,
  componentsInGroup,
  coveredNames,
  GROUPS,
} from "@/lib/components/registry";
import { componentExports, storyFor, type UiExport } from "@/lib/components/ui-source";
import { CLAIMED_ELSEWHERE, verifyCast } from "@/lib/patterns";
import { SITE_NAME } from "@/lib/site";

/**
 * The scan reads `packages/design/ui/src` off disk at build time.
 * Every documented slug renders a live `@nebutra/ui` specimen inside
 * `ComponentsIndexBrowser`, with instant client search and group filtering.
 */

export const metadata = {
  title: `Components — ${SITE_NAME}`,
  description:
    "Every component in @nebutra/ui, rendered live against live tokens. Covered components link to their states; the rest are listed as gaps.",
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

  const totalExports = groups.reduce((sum, g) => sum + g.exports.length, 0);
  const totalCovered = groups.reduce((sum, g) => sum + g.covered.length, 0);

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
    <div className="flex flex-col gap-10 pt-10">
      <header className="flex max-w-3xl flex-col gap-4">
        <h1 className="m-0 text-4xl text-foreground leading-heading tracking-display">
          <LocaleText en="Components" zh="组件库目录" />
        </h1>
        <p className="m-0 text-lg text-neutral-11 leading-relaxed">
          <LocaleText
            en={
              <>
                Real components from <code className="font-mono text-base">@nebutra/ui</code>,
                imported and rendered live against the active design language. Nothing here is a
                screenshot, so a token regression shows up immediately.
              </>
            }
            zh={
              <>
                全部卡片均直接导入 <code className="font-mono text-base">@nebutra/ui</code>{" "}
                真实源码并在当前设计语言令牌下实时绘制，零静态截图——任何令牌退化都会在页面上立即显形。
              </>
            }
          />
        </p>
        <p className="m-0 text-muted-foreground text-sm tabular-nums">
          <LocaleText
            en={
              <>
                Derived from each barrel at build time:{" "}
                <strong className="font-medium text-foreground">{COMPONENTS.length}</strong> live
                component pages covering{" "}
                <strong className="font-medium text-foreground">
                  {totalCovered} of {totalExports}
                </strong>{" "}
                component-shaped exports, with 100% live specimen coverage.
              </>
            }
            zh={
              <>
                构建期扫描导出桶统计：共{" "}
                <strong className="font-medium text-foreground">{COMPONENTS.length}</strong>{" "}
                个交互文档页，覆盖{" "}
                <strong className="font-medium text-foreground">
                  {totalCovered} / {totalExports}
                </strong>{" "}
                个组件级导出符号，卡片实时实例覆盖率 100%。
              </>
            }
          />
        </p>
      </header>

      {drift.length > 0 ? (
        <section
          aria-labelledby="drift-heading"
          className="rounded-[var(--radius-lg)] border border-destructive/30 bg-destructive/10 p-6"
        >
          <h2 className="m-0 text-base text-destructive-strong" id="drift-heading">
            Registry drift — {drift.length} claimed export{drift.length === 1 ? "" : "s"} not found
          </h2>
          <p className="mt-2 max-w-prose text-muted-foreground text-sm">
            These names are listed in this app&apos;s coverage registry but are not exported by the
            barrel any more. Fix{" "}
            <code className="font-mono text-xs">src/lib/components/registry.ts</code>.
          </p>
          <ul className="mt-4 flex flex-col gap-1">
            {drift.map((item) => (
              <li className="font-mono text-foreground text-sm" key={`${item.slug}-${item.name}`}>
                {item.name} <span className="text-muted-foreground">— claimed by /{item.slug}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ComponentsIndexBrowser groups={browserGroups} />

      <LegacyClaims />

      <footer className="max-w-3xl text-muted-foreground text-sm">
        <p className="m-0">
          <LocaleText
            en={
              <>
                Consumer counts are import-site counts across{" "}
                <code className="font-mono">apps/**</code>, measured {CONSUMER_COUNT_MEASURED} by
                name grep (±2).
              </>
            }
            zh={
              <>
                引用次数基于 <code className="font-mono">apps/**</code> 导入点静态扫描统计（测量日期{" "}
                {CONSUMER_COUNT_MEASURED}，误差约 ±2）。
              </>
            }
          />
        </p>
      </footer>
    </div>
  );
}

function LegacyClaims() {
  const claims = verifyCast(CLAIMED_ELSEWHERE);
  const missing = claims.filter((claim) => !claim.exists);
  if (missing.length === 0) return null;

  return (
    <section
      aria-labelledby="legacy-heading"
      className="flex flex-col gap-4 border-hairline border-t pt-10"
    >
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-foreground text-xl" id="legacy-heading">
          <LocaleText
            en="Claimed by legacy docs, never built"
            zh="旧版文档曾声称存在但从未实现的符号"
          />
        </h2>
        <p className="m-0 max-w-prose text-muted-foreground text-sm leading-relaxed">
          <LocaleText
            en={`${missing.length} names from the retired MDX docs are not exported by any barrel here. Verified every build: if one gets implemented, it leaves this list automatically.`}
            zh={`旧版静态 MDX 文档中有 ${missing.length} 个组件名在真实源码中从未导出。每次构建自动核验——一旦真实落地即自动移出此列表。`}
          />
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {missing.map((claim) => (
          <code
            className="rounded bg-muted/60 px-1.5 py-0.5 font-mono text-2xs text-muted-foreground line-through"
            key={claim.name}
          >
            {claim.name}
          </code>
        ))}
      </div>
    </section>
  );
}
