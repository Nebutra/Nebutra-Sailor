"use client";

/**
 * The one-line install on a template page: `shadcn add` with the template's
 * registry URL, a tab per package manager, then the files the command writes.
 *
 * Drawn like the install card on the component pages (one hairline frame,
 * caption bars, mono rows; components/component-code.tsx) so the two read as
 * one pattern. That file keeps its frame private, so the few class lists are
 * restated here rather than exported from a file this route does not own.
 */

import { CopyButton } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useState } from "react";
import { Segmented } from "@/components/segmented";

const BAR = "flex min-h-9 items-center justify-between gap-3 bg-muted/40 px-3 py-1";
const LABEL = "font-medium text-muted-foreground text-xs";
/** CopyButton's own transition list drops `transform`; restated so the press stays eased. */
const PRESS =
  "transition-[background-color,border-color,box-shadow,color,transform] active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100";

export interface TemplateInstallProps {
  /** One per package manager, the first shown first. */
  commands: readonly { id: string; command: string }[];
  /** What lands in the project, each with what it is. */
  writes: readonly { target: string; label: string }[];
}

export function TemplateInstall({ commands, writes }: TemplateInstallProps) {
  const managers = commands.map((c) => c.id);
  const [manager, setManager] = useState(managers[0] ?? "");
  const command = (commands.find((c) => c.id === manager) ?? commands[0])?.command ?? "";

  return (
    <figure className="m-0 max-w-3xl overflow-hidden rounded-lg border border-hairline bg-card shadow-xs">
      <div className={cn(BAR, "border-hairline border-b")}>
        <figcaption className={LABEL}>Install</figcaption>
        <Segmented
          label="Package manager"
          onValueChange={setManager}
          options={managers}
          value={manager}
        />
      </div>
      <div className="flex items-center justify-between gap-4 px-4 py-2.5">
        <code
          className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-foreground text-sm"
          dir="ltr"
        >
          {command}
        </code>
        <CopyButton
          className={cn("shrink-0 text-muted-foreground", PRESS)}
          showToast={false}
          tooltipText="Copy command"
          value={command}
        />
      </div>
      <div className={cn(BAR, "border-hairline border-y")}>
        <span className={LABEL}>Writes</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-2.5 px-4 py-3 sm:gap-2">
        {writes.map((write) => (
          <li
            className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
            key={write.target}
          >
            {/* Hugs its text so, stacked, a left-to-right path still starts where the label does. */}
            <code
              className="min-w-0 max-w-full self-start break-all font-mono text-foreground text-xs sm:self-auto"
              dir="ltr"
            >
              {write.target}
            </code>
            <span className="text-muted-foreground text-xs">{write.label}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
