"use client";

import { LayoutGroup, MotionConfig, motion } from "@nebutra/ui/shared/animation/motion";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/**
 * Sticky category rail under site header (top-16 = h-16).
 * Labels from message catalog `categories.<id>.label` (global wheel).
 */
export function CategoryNav({ categories }: { categories: readonly string[] }) {
  const t = useTranslations("categories");
  const tNav = useTranslations("nav");
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash && categories.includes(hash)) {
        setActiveId(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [categories]);

  return (
    <div className="sticky top-16 z-30 -mx-4 border-b border-neutral-6 bg-neutral-1/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
      <MotionConfig reducedMotion="user">
        <LayoutGroup id="forge-category-rail">
          <nav
            className="flex gap-2 overflow-x-auto overscroll-x-contain pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label={tNav("categoriesAria")}
          >
            {categories.map((id) => {
              const active = activeId === id;
              return (
                <a
                  key={id}
                  href={`#${id}`}
                  onClick={() => setActiveId(id)}
                  className={cn(
                    "relative inline-flex h-9 shrink-0 items-center rounded-full border px-3 text-sm font-medium sm:px-4",
                    "transition-[border-color,background-color,color,transform,scale] duration-micro ease-out active:scale-[0.98] motion-reduce:transform-none motion-reduce:active:scale-100",
                    active
                      ? "border-transparent text-neutral-12"
                      : "border-neutral-6 bg-neutral-1 text-neutral-11 hover:border-neutral-8 hover:bg-neutral-2 hover:text-neutral-12",
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="forge-category-pill"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="pointer-events-none absolute inset-0 rounded-full border border-neutral-8 bg-neutral-3"
                    />
                  ) : null}
                  <span className="relative z-10">
                    {t.has(`${id}.label` as never) ? t(`${id}.label` as never) : id}
                  </span>
                </a>
              );
            })}
          </nav>
        </LayoutGroup>
      </MotionConfig>
    </div>
  );
}
