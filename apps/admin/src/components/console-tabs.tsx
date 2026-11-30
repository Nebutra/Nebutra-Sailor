"use client";

import { LayoutGroup, MotionConfig, motion } from "@nebutra/ui/shared/animation/motion";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";

export interface ConsoleTab {
  href: string;
  label: string;
  count?: number | undefined;
}

export function isConsoleTabActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function ConsoleTabs({ tabs }: { tabs: ConsoleTab[] }) {
  const pathname = usePathname();
  const layoutScope = useId();

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id={layoutScope}>
        <nav aria-label="Console" className="border-border border-b bg-card">
          <div className="mx-auto flex max-w-wide items-center gap-0.5 overflow-x-auto px-1 [scrollbar-width:none] sm:px-3">
            {tabs.map((tab) => {
              const active = isConsoleTabActive(pathname, tab.href);
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-10 shrink-0 items-center whitespace-nowrap px-3 font-medium text-sm leading-5 transition-colors duration-micro ease-out hover:text-foreground",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined ? (
                    <span className="ms-1.5 shrink-0 rounded-full bg-muted px-1.5 text-muted-foreground text-xs leading-4 tabular-nums">
                      {tab.count}
                    </span>
                  ) : null}
                  {active ? (
                    <motion.span
                      layoutId="admin-console-tab-active"
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-0.5 bg-foreground"
                      transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        </nav>
      </LayoutGroup>
    </MotionConfig>
  );
}
