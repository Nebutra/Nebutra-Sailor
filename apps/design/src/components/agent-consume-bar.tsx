"use client";

/**
 * Human + AI Agent quick-consumption toolbar mounted inside `InstallCard` on `/components/[slug]`.
 *
 * Emits a structured, copy-ready Markdown specification (`Copy AI spec` / `复制 AI 规范`)
 * with canonical imports, covered exports, CVA/TypeScript axes, source path, and
 * repository UI governance rules, plus `/llms.txt` access.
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
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1.5 pe-0.5 text-muted-foreground text-xs">
        <Robot aria-hidden className="size-3.5 shrink-0" />
      </span>
      <CopyButton
        copiedLabel={t("Copied", "已复制")}
        label={t("Copy AI spec", "复制 AI 规范")}
        showToast={false}
        size="sm"
        successMessage={t("Spec copied", "规范已复制")}
        value={spec}
        variant="secondary"
      />
      <a
        className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] px-2 font-mono text-muted-foreground text-xs no-underline transition-colors duration-micro hover:bg-muted hover:text-foreground"
        href="/llms.txt"
      >
        llms.txt
        <ArrowUpRight aria-hidden className="size-3" />
      </a>
    </div>
  );
}
