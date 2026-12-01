"use client";

import { DeviceDesktop as MonitorIcon, Moon as MoonStarIcon, Sun as SunIcon } from "@nebutra/icons";
import { useTheme } from "@nebutra/tokens";
import type { JSX } from "react";
import { useMount } from "@/hooks/useMount";
import { cn } from "@/lib/utils";

function ThemeOption({
  icon,
  value,
  isActive,
  onClick,
}: {
  icon: JSX.Element;
  value: "light" | "system" | "dark";
  isActive?: boolean;
  onClick: (value: "light" | "system" | "dark") => void;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: ARIA pattern
    <button
      type="button"
      className={cn(
        // 44px touch target on phones; footer-sized on a pointer device.
        "relative z-10 flex size-11 cursor-pointer items-center justify-center rounded-full transition-[color,transform,scale] duration-micro ease-out active:scale-[0.96] motion-reduce:transform-none motion-reduce:active:scale-100 md:size-7 [&_svg]:size-4 md:[&_svg]:size-3.5",
        isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
      role="radio"
      aria-checked={isActive}
      aria-label={`Switch to ${value} theme`}
      onClick={() => onClick(value)}
    >
      {icon}
    </button>
  );
}
const THEME_OPTIONS = [
  { icon: <SunIcon />, value: "light" as const },
  { icon: <MonitorIcon />, value: "system" as const },
  { icon: <MoonStarIcon />, value: "dark" as const },
];
function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const isMounted = useMount();
  const currentTheme = theme ?? "system";
  if (!isMounted) {
    return <div className="h-12 w-34 md:h-8 md:w-22" />;
  }
  const activeIndex = Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === currentTheme),
  );
  return (
    <div
      className="relative inline-flex items-center rounded-full p-0.5 ring-1 ring-border ring-inset"
      role="radiogroup"
      aria-label="Select color theme"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 left-0.5 size-11 rounded-full bg-muted shadow-xs transition-transform duration-flow ease-brand motion-reduce:transition-none md:size-7"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
      />
      {THEME_OPTIONS.map((option) => (
        <ThemeOption
          key={option.value}
          icon={option.icon}
          value={option.value}
          isActive={currentTheme === option.value}
          onClick={setTheme}
        />
      ))}
    </div>
  );
}

export { ThemeSwitcher };
