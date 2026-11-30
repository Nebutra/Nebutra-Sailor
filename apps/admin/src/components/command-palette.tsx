"use client";

import { SidebarSearchButton } from "@nebutra/ui/patterns";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ConsoleTab } from "./console-tabs";

/**
 * ⌘K. Batch 1 jumps between the tabs; finding a tenant and running an action
 * from here arrive with the MCP surface (model.md step 6).
 */
export function CommandPalette({
  tabs,
  collapsed = false,
}: {
  tabs: ConsoleTab[];
  collapsed?: boolean | undefined;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const targets = tabs;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const jump = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const trigger = (
    <SidebarSearchButton
      label="Jump to…"
      shortcutKey="K"
      collapsed={collapsed}
      onClick={() => setOpen(true)}
    />
  );

  return (
    <>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{trigger}</TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            Jump to… (⌘K)
          </TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md p-0">
          <DialogTitle className="border-border border-b px-4 py-3 font-medium text-sm">
            Jump to
          </DialogTitle>
          <ul className="p-1.5">
            {targets.map((tab) => (
              <li key={tab.href}>
                <button
                  type="button"
                  onClick={() => jump(tab.href)}
                  className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-start text-sm transition-colors duration-micro ease-out hover:bg-muted"
                >
                  <span className="min-w-0 truncate">{tab.label}</span>
                  {tab.count !== undefined ? (
                    <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                      {tab.count}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
