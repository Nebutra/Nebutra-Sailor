"use client";

import type { Icon as LucideIcon } from "@nebutra/icons";
import * as React from "react";
import { useOnClickOutside } from "usehooks-ts";
import { AnimatePresence, motion, useReducedMotion } from "../shared/animation/motion";
import { easings, motionDurations } from "../tokens/motion";
import { cn } from "../utils/cn";

interface Tab {
  title: string;
  icon: LucideIcon;
  type?: never;
}

interface Separator {
  type: "separator";
  title?: never;
  icon?: never;
}

type TabItem = Tab | Separator;

export interface ExpandableTabsProps {
  tabs: TabItem[];
  className?: string;
  activeColor?: string;
  /** @deprecated Use `onValueChange` — `onChange` conventionally receives an event. */
  onChange?: (index: number | null) => void;
  onValueChange?: (index: number | null) => void;
  /** Accessible name for the tab list. Pass a translated string. */
  tabsLabel?: string;
}

const spanVariants = {
  initial: { width: 0, opacity: 0, marginInlineStart: 0 },
  animate: { width: "auto", opacity: 1, marginInlineStart: 8 },
  exit: { width: 0, opacity: 0, marginInlineStart: 0 },
};

const enterTransition = {
  duration: motionDurations.flow / 1000,
  ease: easings.easeOut,
};

const exitTransition = {
  duration: motionDurations.micro / 1000,
  ease: easings.easeOut,
};

export function ExpandableTabs({
  tabs,
  className,
  activeColor = "text-primary",
  onChange: legacyOnChange,
  onValueChange: onChange = legacyOnChange,
  tabsLabel = "Navigation tabs",
}: ExpandableTabsProps) {
  const [selected, setSelected] = React.useState<number | null>(null);
  const outsideClickRef = React.useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useOnClickOutside(outsideClickRef as React.RefObject<HTMLDivElement>, () => {
    setSelected(null);
    onChange?.(null);
  });

  const handleSelect = (index: number) => {
    setSelected(index);
    onChange?.(index);
  };

  const TabSeparator = () => (
    <div className="mx-1 h-[24px] w-[1.2px] bg-border" role="presentation" aria-hidden="true" />
  );

  return (
    <div
      ref={outsideClickRef}
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-[var(--radius-2xl)] border border-border bg-background p-1 shadow-sm",
        className,
      )}
      role="tablist"
      aria-label={tabsLabel}
    >
      {tabs.map((tab, index) => {
        if (tab.type === "separator") {
          return <TabSeparator key={`separator-${index}`} />;
        }

        const Icon = tab.icon;
        const isSelected = selected === index;
        const tabClassName = cn(
          "relative rounded-[var(--radius-xl)] py-2 text-sm font-medium transition-[background-color,color,padding,transform,scale] duration-flow ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
          "focus-visible:outline-none",
          isSelected
            ? cn("bg-muted px-4", activeColor)
            : "px-2 text-muted-foreground hover:bg-muted hover:text-foreground",
        );

        const tabContent = (
          // biome-ignore lint/correctness/useJsxKeyInIterable: key is on the parent <button>
          <span className="flex items-center">
            <Icon size={20} aria-hidden="true" />
            <AnimatePresence initial={false}>
              {isSelected && (
                <motion.span
                  variants={spanVariants}
                  initial="initial"
                  animate={{
                    ...spanVariants.animate,
                    transition: shouldReduceMotion ? { duration: 0 } : enterTransition,
                  }}
                  exit={{
                    ...spanVariants.exit,
                    transition: shouldReduceMotion ? { duration: 0 } : exitTransition,
                  }}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        );

        return isSelected ? (
          <button
            type="button"
            key={tab.title}
            onClick={() => handleSelect(index)}
            role="tab"
            aria-selected="true"
            className={tabClassName}
          >
            {tabContent}
          </button>
        ) : (
          <button
            type="button"
            key={tab.title}
            onClick={() => handleSelect(index)}
            role="tab"
            aria-selected="false"
            className={tabClassName}
          >
            {tabContent}
          </button>
        );
      })}
    </div>
  );
}

export type { Separator, Tab, TabItem };
