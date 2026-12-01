"use client";

import { LayoutGroup, MotionConfig, motion } from "@nebutra/ui/shared/animation/motion";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

export interface ConsoleTab {
  href: string;
  label: string;
  count?: number | undefined;
  /** Batch 2 surfaces: rendered as inert text so the IA is visible, not clickable. */
  disabled?: boolean;
}

/**
 * The console's own root path (the Inbox tab) must match exactly, not by
 * prefix — every other tab lives one segment below it, so a naive
 * `startsWith` would light up "Inbox" on every other tab too. That is why
 * the original component special-cased `href === "/"`; nested under
 * /admin/platform the root is that path itself, not "/".
 */
const ROOT_HREF = "/admin/platform";

function isActive(pathname: string, href: string): boolean {
  return href === ROOT_HREF
    ? pathname === ROOT_HREF
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function ConsoleTabs({ tabs }: { tabs: ConsoleTab[] }) {
  const tc = useTranslations("copy.adminPlatformConsoleTabs");
  const pathname = usePathname();
  return (
    <nav aria-label={tc("console")} className="border-border border-b bg-card">
      <MotionConfig reducedMotion="user">
        <LayoutGroup id="web-admin-console-tabs">
          <div className="mx-auto flex max-w-wide items-center px-3">
            {tabs.map((tab) => {
              const active = !tab.disabled && isActive(pathname, tab.href);
              const body = (
                <>
                  <span className="relative z-10">{tab.label}</span>
                  {tab.count !== undefined ? (
                    <span className="relative z-10 ml-1.5 rounded-full bg-muted px-1.5 text-2xs tabular-nums text-muted-foreground leading-4">
                      {tab.count}
                    </span>
                  ) : null}
                  {active ? (
                    <motion.span
                      layoutId="web-admin-console-tab-indicator"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground"
                    />
                  ) : null}
                </>
              );
              const className = cn(
                "relative flex h-10 items-center px-3 font-medium text-sm leading-5 transition-[color,transform,scale] duration-micro ease-out",
                active ? "text-foreground" : "text-muted-foreground",
                tab.disabled
                  ? "cursor-default opacity-60"
                  : "hover:text-foreground active:scale-[0.98] motion-reduce:transform-none motion-reduce:active:scale-100",
              );
              if (tab.disabled) {
                return (
                  <span
                    key={tab.label}
                    aria-disabled
                    className={className}
                    title={tc("shipsInBatch")}
                  >
                    {body}
                  </span>
                );
              }
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={className}
                >
                  {body}
                </Link>
              );
            })}
          </div>
        </LayoutGroup>
      </MotionConfig>
    </nav>
  );
}
