"use client";

import * as React from "react";
import {
  type ToggleColor,
  type ToggleSize,
  toggleColorAliases,
  toggleTokens,
} from "../tokens/components/toggle";
import { cn } from "../utils";
import { asPlainStyle } from "../utils/primitive-props";
import { controlFocusProxyClassName } from "./form-control";

export type ToggleDirection = "label-first" | "switch-first" | "switch-last";
export type ToggleLabelCasing = "title" | "normal";
export type ToggleChangeHandler = (
  checked: boolean,
  event: React.ChangeEvent<HTMLInputElement>,
) => void;

type ToggleCssVar =
  | "--toggle-track-width"
  | "--toggle-track-height"
  | "--toggle-thumb-size"
  | "--toggle-thumb-translate"
  | "--toggle-icon-size"
  | "--toggle-label-font-size"
  | "--toggle-padding-y"
  | "--toggle-gap"
  | "--toggle-radius"
  | "--toggle-thumb-shadow"
  | "--toggle-duration"
  | "--toggle-easing"
  | "--toggle-track-on"
  | "--toggle-track-off"
  | "--toggle-track-border"
  | "--toggle-thumb"
  | "--toggle-thumb-on"
  | "--toggle-icon-on"
  | "--toggle-icon-off";

type ToggleCssVars = React.CSSProperties & Record<ToggleCssVar, string>;

export interface ToggleProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "children" | "color" | "onChange" | "size" | "type"
  > {
  /** Visible label associated with the input; otherwise provide `aria-label` or `aria-labelledby`. */
  children?: React.ReactNode;
  /** Classes applied to the outer span that lays out the switch and label. */
  className?: string;
  /**
   * Semantic palette for the checked track and thumb icon; default follows the design
   * language's brand action colour, and success, warning and error are opt-in status palettes.
   * @default "default"
   */
  color?: ToggleColor;
  /**
   * Places the label before or after the switch; `switch-last` is an alias for `label-first`.
   * @default "label-first"
   */
  direction?: ToggleDirection;
  /** Decorative content inside the thumb for each checked state, hidden from assistive technology. */
  icon?: {
    /** Thumb content displayed while the input is checked. */
    checked?: React.ReactNode;
    /** Thumb content displayed while the input is unchecked. */
    unchecked?: React.ReactNode;
  };
  /**
   * Sets the visible label's `data-label-casing` attribute for stylesheet-controlled casing.
   * @default "title"
   */
  labelCasing?: ToggleLabelCasing;
  /** Receives the next checked boolean and native React change event, after `onCheckedChange`. */
  onChange?: ToggleChangeHandler;
  /** Receives the next checked boolean and native React change event before `onChange`. */
  onCheckedChange?: ToggleChangeHandler;
  /**
   * Sets track, thumb, icon and label dimensions from the shared token scale.
   * @default "small"
   */
  size?: ToggleSize;
}

function getColorToken(color: ToggleColor) {
  const resolvedColor =
    color in toggleColorAliases
      ? toggleColorAliases[color as keyof typeof toggleColorAliases]
      : color;

  return toggleTokens.color[resolvedColor as keyof typeof toggleTokens.color];
}

function getToggleStyle(size: ToggleSize, color: ToggleColor, style: unknown) {
  const sizeTokens = toggleTokens.size[size];
  const colorTokens = getColorToken(color);

  return {
    "--toggle-track-width": `${sizeTokens.trackWidth}px`,
    "--toggle-track-height": `${sizeTokens.trackHeight}px`,
    "--toggle-thumb-size": `${sizeTokens.thumbSize}px`,
    "--toggle-thumb-translate": `${sizeTokens.thumbTranslate}px`,
    "--toggle-icon-size": `${sizeTokens.iconSize}px`,
    "--toggle-label-font-size": `${sizeTokens.labelFontSize}px`,
    "--toggle-padding-y": `${sizeTokens.paddingY}px`,
    "--toggle-gap": `${sizeTokens.gap}px`,
    "--toggle-radius": `${toggleTokens.radius}px`,
    "--toggle-thumb-shadow": toggleTokens.thumbShadow,
    "--toggle-duration": `${toggleTokens.motion.duration}ms`,
    "--toggle-easing": toggleTokens.motion.easing,
    "--toggle-track-on": colorTokens.trackOn,
    "--toggle-track-off": colorTokens.trackOff,
    "--toggle-track-border": colorTokens.trackBorder,
    "--toggle-thumb": colorTokens.thumb,
    "--toggle-thumb-on": colorTokens.thumbOn,
    "--toggle-icon-on": colorTokens.iconOn,
    "--toggle-icon-off": colorTokens.iconOff,
    ...asPlainStyle(style),
  } satisfies ToggleCssVars;
}

/**
 * Labeled boolean setting control backed by a native checkbox.
 * Supports controlled or uncontrolled checked state and requires a visible or accessible label.
 */
const Toggle = ({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  checked: checkedProp,
  children,
  className,
  color = "default",
  defaultChecked = false,
  direction = "label-first",
  disabled,
  icon,
  id,
  labelCasing = "title",
  onChange,
  onCheckedChange,
  size = "small",
  style,
  ref,
  ...inputProps
}: ToggleProps & { ref?: React.Ref<HTMLInputElement> | undefined }) => {
  const isControlled = checkedProp !== undefined;
  const [internalChecked, setInternalChecked] = React.useState(defaultChecked);
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const checked = isControlled ? checkedProp : internalChecked;
  const hasVisibleLabel = children != null;
  const visualDirection = direction === "switch-last" ? "label-first" : direction;

  React.useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" &&
      !hasVisibleLabel &&
      ariaLabel === undefined &&
      ariaLabelledBy === undefined
    ) {
      globalThis.console.warn(
        "Toggle requires an accessible name. Pass children, aria-label, or aria-labelledby.",
      );
    }
  }, [ariaLabel, ariaLabelledBy, hasVisibleLabel]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const nextChecked = event.currentTarget.checked;

    if (!isControlled) {
      setInternalChecked(nextChecked);
    }

    onCheckedChange?.(nextChecked, event);
    onChange?.(nextChecked, event);
  }

  const accessibilityProps = {
    ...(hasVisibleLabel || ariaLabel === undefined ? {} : { "aria-label": ariaLabel }),
    ...(ariaLabelledBy === undefined ? {} : { "aria-labelledby": ariaLabelledBy }),
  };
  const checkedProps = isControlled ? { checked } : { defaultChecked };

  const control = (
    <label className="relative inline-flex shrink-0" htmlFor={inputId}>
      <input
        ref={ref}
        className="peer sr-only"
        disabled={disabled}
        id={inputId}
        onChange={handleChange}
        type="checkbox"
        {...accessibilityProps}
        {...checkedProps}
        {...inputProps}
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-[var(--toggle-track-height)] w-[var(--toggle-track-width)] items-center rounded-[var(--toggle-radius)] border bg-[var(--toggle-track-off)] p-px",
          controlFocusProxyClassName,
          "border-[var(--toggle-track-border)] transition-[background-color,border-color,box-shadow,outline-color] duration-[var(--toggle-duration)] ease-[var(--toggle-easing)]",
          "peer-checked:bg-[var(--toggle-track-on)]",
          "peer-checked:[&>span]:translate-x-[var(--toggle-thumb-translate)] rtl:peer-checked:[&>span]:-translate-x-[var(--toggle-thumb-translate)] peer-checked:[&>span]:bg-[var(--toggle-thumb-on)] peer-checked:[&>span]:text-[var(--toggle-icon-on)]",
          "peer-disabled:cursor-not-allowed peer-disabled:opacity-60 peer-disabled:[&>span]:scale-100",
          "motion-reduce:transition-none",
        )}
      >
        <span
          className={cn(
            "flex size-[var(--toggle-thumb-size)] translate-x-0 items-center justify-center rounded-[var(--toggle-radius)] bg-[var(--toggle-thumb)] shadow-[var(--toggle-thumb-shadow)]",
            "text-[var(--toggle-icon-off)] transition-[background-color,color,transform,translate,scale] duration-[var(--toggle-duration)] ease-[var(--toggle-easing)]",
            "group-active/toggle:scale-[0.92] motion-reduce:group-active/toggle:scale-100 motion-reduce:transition-none [&_svg]:size-[var(--toggle-icon-size)]",
          )}
        >
          {icon != null && (
            <span className="inline-grid place-items-center">
              <span
                className={cn(
                  "col-start-1 row-start-1 inline-flex transition-[opacity,transform,scale] duration-micro ease-out motion-reduce:transition-none",
                  checked ? "scale-100 opacity-100" : "scale-75 opacity-0",
                )}
              >
                {icon.checked}
              </span>
              <span
                className={cn(
                  "col-start-1 row-start-1 inline-flex transition-[opacity,transform,scale] duration-micro ease-out motion-reduce:transition-none",
                  checked ? "scale-75 opacity-0" : "scale-100 opacity-100",
                )}
              >
                {icon.unchecked}
              </span>
            </span>
          )}
        </span>
      </span>
    </label>
  );

  const label = hasVisibleLabel ? (
    <label
      data-label-casing={labelCasing}
      htmlFor={inputId}
      className={cn(
        "select-none font-medium text-[length:var(--toggle-label-font-size)] text-muted-foreground leading-none",
      )}
    >
      {children}
    </label>
  ) : null;

  return (
    <span
      className={cn(
        "group/toggle inline-flex items-center gap-[var(--toggle-gap)] py-[var(--toggle-padding-y)]",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        className,
      )}
      style={getToggleStyle(size, color, style)}
    >
      {visualDirection === "label-first" && label}
      {control}
      {visualDirection === "switch-first" && label}
    </span>
  );
};

Toggle.displayName = "Toggle";

export { Toggle };
