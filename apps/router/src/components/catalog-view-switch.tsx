"use client";

import { LayoutGroup, MotionConfig, motion } from "@nebutra/ui/shared/animation/motion";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";

export interface CatalogViewSwitchItem {
  value: "table" | "list";
  label: string;
  href: string;
}

export function CatalogViewSwitch({
  ariaLabel,
  activeView,
  items,
}: {
  ariaLabel: string;
  activeView: "table" | "list";
  items: readonly CatalogViewSwitchItem[];
}) {
  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id="router-catalog-view-switch">
        <nav
          aria-label={ariaLabel}
          className="flex items-center gap-1 rounded-[var(--radius-lg)] bg-muted p-1"
        >
          {items.map((item) => {
            const active = activeView === item.value;
            return (
              <Link
                key={item.value}
                href={item.href}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "relative inline-flex h-8 items-center rounded-[var(--radius-md)] px-2.5 text-xs font-medium transition-[color,transform,scale] duration-micro ease-out active:scale-[0.98] motion-reduce:transform-none motion-reduce:active:scale-100",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="router-catalog-view-active"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-background shadow-sm"
                  />
                ) : null}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </LayoutGroup>
    </MotionConfig>
  );
}
