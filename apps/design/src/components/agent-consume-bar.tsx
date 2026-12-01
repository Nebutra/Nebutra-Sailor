"use client";

/**
 * Human + AI Agent quick-consumption bar mounted alongside `InstallCard` on `/components/[slug]`.
 *
 * Emits a structured, copy-ready Markdown specification (`Copy AI Spec` / `复制 AI 规范`)
 * with canonical imports, covered exports, CVA/TypeScript axes, source path, and
 * repository UI governance rules, plus 1-click `Copy Import` and `/llms.txt` access.
 */

import { brand } from "@nebutra/brand/metadata";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { ArrowUpRight, Robot } from "@nebutra/icons";
import { CopyButton } from "@nebutra/ui/primitives";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";

export interface AgentSpecAxis {
  name: string;
  values: readonly string[];
}

export interface AgentConsumeBarProps {
  name: string;
  slug: string;
  blurb: string;
  importLine: string;
  sourceFile: string;
  covers: readonly string[];
  axes: readonly AgentSpecAxis[];
  a11y?: readonly string[];
}

function buildMarkdownSpec({
  name,
  slug,
  blurb,
  importLine,
  sourceFile,
  covers,
  axes,
  a11y,
}: AgentConsumeBarProps): string {
  const lines: string[] = [
    `# ${name} (@nebutra/ui)`,
    "",
    `> ${blurb}`,
    "",
    "## Canonical Import",
    "```tsx",
    importLine,
    "```",
    "",
    `- **Docs URL**: ${getBrandOrigin("design")}/components/${slug}`,
    `- **Source**: \`${sourceFile}\``,
    `- **Covered Exports**: ${covers.map((c) => `\`${c}\``).join(", ")}`,
  ];

  if (axes.length > 0) {
    lines.push("", "## Variant & Token Axes");
    for (const axis of axes) {
      lines.push(`- **${axis.name}**: ${axis.values.map((v) => `\`"${v}"\``).join(" | ")}`);
    }
  }

  lines.push(
    "",
    `## ${brand.name} 2026 UI Governance`,
    "- Never add component-level Tailwind focus-ring utilities; L0 `--shadow-focus` owns keyboard focus outlines.",
    "- Never use `transition` on `all` properties; transition explicit properties (`color`, `background-color`, `border-color`, `transform`, `opacity`).",
    "- Import icons exclusively from `@nebutra/icons`.",
  );

  if (a11y && a11y.length > 0) {
    lines.push("", "## Accessibility Notes");
    for (const note of a11y) {
      lines.push(`- ${note}`);
    }
  }

  return lines.join("\n");
}

export function AgentConsumeBar(props: AgentConsumeBarProps) {
  const { t } = useDesignLocale();
  const spec = React.useMemo(() => buildMarkdownSpec(props), [props]);

  return (
    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-muted/30 px-3 py-2">
      <div className="flex items-center gap-2 text-muted-foreground text-xs">
        <Robot aria-hidden className="size-3.5 shrink-0 text-foreground" />
        <span className="font-medium text-foreground">
          {t("Agent & IDE Ready", "AI Agent 与编辑器速用")}
        </span>
        <span className="hidden sm:inline">
          {t("· Structured spec with axes & governance", "· 含变体轴与治理约束")}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <CopyButton
          copiedLabel={t("Copied AI Spec", "已复制 AI 规范")}
          label={t("Copy AI Spec", "复制 AI 规范")}
          showToast={false}
          size="sm"
          successMessage={t("AI spec copied", "AI 规范已复制")}
          value={spec}
          variant="secondary"
        />
        <CopyButton
          copiedLabel={t("Copied", "已复制")}
          label={t("Copy Import", "复制 Import")}
          showToast={false}
          size="sm"
          successMessage={t("Import copied", "导入语句已复制")}
          value={props.importLine}
          variant="outline"
        />
        <a
          className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 font-mono text-muted-foreground text-xs no-underline transition-colors duration-micro hover:bg-muted hover:text-foreground"
          href="/llms.txt"
        >
          llms.txt
          <ArrowUpRight aria-hidden className="size-3" />
        </a>
      </div>
    </div>
  );
}
