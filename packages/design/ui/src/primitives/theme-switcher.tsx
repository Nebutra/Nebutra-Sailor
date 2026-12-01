"use client";

import { DeviceDesktop as Monitor, Moon, Sun } from "@nebutra/icons";
import { useTheme } from "@nebutra/tokens";
import * as React from "react";

import {
  type ThemeSwitcherSize,
  themeSwitcherSizes,
  themeSwitcherTokens,
} from "../tokens/components/theme-switcher";
import { cn } from "../utils/cn";
import { asPlainStyle } from "../utils/primitive-props";
import { useSlidingIndicator } from "../utils/use-sliding-indicator";

export type ThemeSwitcherValue = "system" | "light" | "dark";

type ThemeSwitcherCssVar =
  | "--theme-switcher-height"
  | "--theme-switcher-padding"
  | "--theme-switcher-gap"
  | "--theme-switcher-option-min-width"
  | "--theme-switcher-option-padding-x"
  | "--theme-switcher-icon-size"
  | "--theme-switcher-font-size"
  | "--theme-switcher-radius"
  | "--theme-switcher-option-radius"
  | "--theme-switcher-label-gap"
  | "--theme-switcher-focus-ring-width"
  | "--theme-switcher-focus-ring-offset"
  | "--theme-switcher-duration"
  | "--theme-switcher-easing";

type ThemeSwitcherCssVars = React.CSSProperties & Record<ThemeSwitcherCssVar, string>;

type ThemeSwitcherOption = {
  icon: React.ComponentType<{ "aria-hidden"?: boolean; className?: string }>;
  label: ThemeSwitcherValue;
  value: ThemeSwitcherValue;
};

const THEME_OPTIONS = [
  { value: "system", label: "system", icon: Monitor },
  { value: "light", label: "light", icon: Sun },
  { value: "dark", label: "dark", icon: Moon },
] as const satisfies readonly ThemeSwitcherOption[];

export interface ThemeSwitcherProps
  extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, "defaultValue" | "onChange"> {
  /** Controlled compatibility value. Prefer the app-level ThemeProvider state. */
  value?: ThemeSwitcherValue;
  /** Initial fallback when rendered outside ThemeProvider. */
  defaultValue?: ThemeSwitcherValue;
  /** Compatibility callback for tests or migrations. ThemeProvider remains the source of truth. */
  /** @deprecated Use `onValueChange` — `onChange` conventionally receives an event. */
  onChange?: (theme: ThemeSwitcherValue) => void;
  onValueChange?: (theme: ThemeSwitcherValue) => void;
  /** Read-only preview state. Provider `forcedTheme` also disables the control. */
  disabled?: boolean;
  /** Compact size for dense chrome. */
  size?: ThemeSwitcherSize;
  /** Form control name when participating in a native form. */
  name?: string;
}

function getThemeSwitcherStyle(size: ThemeSwitcherSize, style: unknown): ThemeSwitcherCssVars {
  const token = themeSwitcherSizes[size];

  return {
    "--theme-switcher-height": `${token.controlHeight}px`,
    "--theme-switcher-padding": `${token.padding}px`,
    "--theme-switcher-gap": `${token.gap}px`,
    "--theme-switcher-option-min-width": `${token.optionMinWidth}px`,
    "--theme-switcher-option-padding-x": `${token.optionPaddingX}px`,
    "--theme-switcher-icon-size": `${token.iconSize}px`,
    "--theme-switcher-font-size": `${token.fontSize}px`,
    "--theme-switcher-radius": `${themeSwitcherTokens.radius}px`,
    "--theme-switcher-option-radius": `${themeSwitcherTokens.optionRadius}px`,
    "--theme-switcher-label-gap": `${themeSwitcherTokens.labelGap}px`,
    "--theme-switcher-focus-ring-width": `${themeSwitcherTokens.focusRingWidth}px`,
    "--theme-switcher-focus-ring-offset": `${themeSwitcherTokens.focusRingOffset}px`,
    "--theme-switcher-duration": `${themeSwitcherTokens.motion.duration}ms`,
    "--theme-switcher-easing": themeSwitcherTokens.motion.easing,
    ...asPlainStyle(style),
  };
}

function isThemeSwitcherValue(value: string | undefined): value is ThemeSwitcherValue {
  return value === "system" || value === "light" || value === "dark";
}

export const ThemeSwitcher = ({
  value,
  defaultValue = "system",
  onChange: legacyOnChange,
  onValueChange: onChange = legacyOnChange,
  disabled = false,
  size = "medium",
  name,
  className,
  style,
  ref,
  ...props
}: ThemeSwitcherProps & { ref?: React.Ref<HTMLFieldSetElement> | undefined }) => {
  const generatedName = React.useId();
  const radioName = name ?? generatedName;
  const { isProviderBound, theme, forcedTheme, setTheme } = useTheme();
  const [fallbackValue, setFallbackValue] = React.useState<ThemeSwitcherValue>(defaultValue);
  const providerTheme = isThemeSwitcherValue(theme) ? theme : "system";
  const selectedTheme = forcedTheme ?? value ?? (isProviderBound ? providerTheme : fallbackValue);
  const isReadOnly = disabled || forcedTheme !== undefined;
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const indicator = useSlidingIndicator(trackRef, 'label[data-checked="true"]', [
    selectedTheme,
    size,
  ]);

  function handleChange(nextTheme: ThemeSwitcherValue) {
    if (isReadOnly) return;
    setFallbackValue(nextTheme);
    setTheme(nextTheme);
    onChange?.(nextTheme);
  }

  return (
    <fieldset
      ref={ref}
      aria-disabled={isReadOnly}
      className={cn("inline-grid gap-[var(--theme-switcher-label-gap)]", className)}
      disabled={isReadOnly}
      style={getThemeSwitcherStyle(size, style)}
      {...props}
    >
      <legend className="text-[length:var(--theme-switcher-font-size)] font-medium text-foreground">
        Select a display theme:
      </legend>
      <div
        ref={trackRef}
        data-indicator-ready={indicator.ready ? "true" : undefined}
        className="group/ts relative isolate inline-flex h-[var(--theme-switcher-height)] items-center gap-[var(--theme-switcher-gap)] rounded-[var(--theme-switcher-radius)] border border-border bg-muted p-[var(--theme-switcher-padding)] text-muted-foreground"
      >
        {indicator.ready ? (
          <span
            aria-hidden="true"
            data-slot="theme-switcher-indicator"
            className={cn(
              "pointer-events-none absolute start-0 top-0 z-0 h-[var(--sliding-h)] w-[var(--sliding-w)] rounded-[var(--theme-switcher-option-radius)] bg-background shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_1px_var(--edge-soft)] [transform:translate3d(var(--sliding-x),var(--sliding-y),0)]",
              indicator.animated &&
                "transition-[transform,width,height,opacity] duration-[var(--theme-switcher-duration)] ease-[var(--theme-switcher-easing)] motion-reduce:transition-none",
            )}
            style={
              {
                "--sliding-w": `${indicator.width}px`,
                "--sliding-h": `${indicator.height}px`,
                "--sliding-x": `${indicator.left}px`,
                "--sliding-y": `${indicator.top}px`,
              } as React.CSSProperties
            }
          />
        ) : null}
        {THEME_OPTIONS.map(({ value: optionValue, label, icon: Icon }) => {
          const checked = selectedTheme === optionValue;

          return (
            <label
              key={optionValue}
              data-checked={checked ? "true" : undefined}
              className={cn(
                "relative z-10 inline-flex h-full min-w-[var(--theme-switcher-option-min-width)] cursor-pointer items-center justify-center gap-[var(--theme-switcher-gap)] rounded-[var(--theme-switcher-option-radius)] px-[var(--theme-switcher-option-padding-x)] text-[length:var(--theme-switcher-font-size)] font-medium transition-[background-color,box-shadow,color,opacity,outline-color,transform,scale] duration-[var(--theme-switcher-duration)] ease-[var(--theme-switcher-easing)] active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100",
                "hover:text-foreground has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-[var(--focus-ring-color,hsl(var(--ring)/0.52))] has-[:focus-visible]:shadow-[var(--shadow-focus)]",
                checked &&
                  "bg-background text-foreground shadow-xs group-data-[indicator-ready=true]/ts:bg-transparent group-data-[indicator-ready=true]/ts:shadow-none",
                isReadOnly && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                aria-label={label}
                checked={checked}
                className="sr-only"
                disabled={isReadOnly}
                name={radioName}
                onChange={() => handleChange(optionValue)}
                type="radio"
                value={optionValue}
              />
              <Icon aria-hidden className="size-[var(--theme-switcher-icon-size)] shrink-0" />
              <span>{label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

ThemeSwitcher.displayName = "ThemeSwitcher";
