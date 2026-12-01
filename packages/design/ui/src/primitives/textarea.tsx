"use client";

import * as React from "react";
import { controlFontSize, multilineFieldRadius } from "../tokens/components/control-ladder";
import { type TextareaSize, textareaTokens } from "../tokens/components/textarea";
import { cn } from "../utils/cn";
import { asPlainStyle } from "../utils/primitive-props";
import { formControlFocusClassNames, formControlInvalidClassNames } from "./form-control";

type NativeTextareaProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "size">;

type LabelledTextareaProps = {
  /** Visible label associated with the textarea through its required `id`. */
  label: string;
  /** Unique field identifier used by the visible label and supporting messages. */
  id: string;
};

type UnlabelledTextareaProps = {
  /** Omit the built-in label when providing an external label or accessible name. */
  label?: undefined;
  /** Optional field identifier; generated when supporting messages need an association. */
  id?: string;
};

type TextareaOwnProps = {
  /** Visual size variant. Uses the same compact form scale as Input. */
  size?: TextareaSize;
  /** Helper text associated through aria-describedby. Replaced by string errors. */
  description?: string;
  /** Boolean marks invalid state; string also renders an inline field error. */
  error?: string | boolean;
  /** Value-first change callback for consumers that do not need the native event. */
  onValueChange?: (value: string) => void;
  /** Applied to the label/helper/error field wrapper. */
  fieldClassName?: string;
  /**
   * `bare` drops the field's own stroke, fill, lift and focus ring so it can
   * sit inside a container that provides them — a composer, a chat box, a
   * prompt well. Same contract as Input's `tone="bare"`: the container owns
   * focus (`focus-within:`), so the ring surrounds the whole group rather
   * than a box inside it.
   */
  tone?: "bordered" | "bare";
  /**
   * Opt back into the native drag handle. Off by default: the field grows with
   * its content (`field-sizing: content`) between the min height and
   * `--textarea-max-height`, then scrolls — no manual resizing needed.
   */
  resizable?: boolean;
};

export type TextareaProps = NativeTextareaProps &
  TextareaOwnProps &
  (LabelledTextareaProps | UnlabelledTextareaProps);

type TextareaCssVars = React.CSSProperties & {
  "--textarea-min-height"?: string;
  "--textarea-padding-x"?: string;
  "--textarea-padding-y"?: string;
  "--textarea-font-size"?: string;
  "--textarea-radius"?: string;
  "--textarea-max-height"?: string;
  "--textarea-focus-ring-width"?: string;
};

type TextareaFieldCssVars = React.CSSProperties & {
  "--textarea-field-gap"?: string;
  "--textarea-label-size"?: string;
};

const fieldMessageClassName = "text-xs text-muted-foreground";
const fieldErrorClassName =
  "text-xs font-medium text-destructive-strong starting:opacity-0 starting:-translate-y-0.5 transition-[opacity,transform,translate] duration-flow ease-out motion-reduce:transition-none";

function getTextareaStyle(size: TextareaSize, style: unknown): TextareaCssVars {
  const token = textareaTokens.sizes[size];

  return {
    "--textarea-min-height": `${token.minHeight}px`,
    "--textarea-padding-x": `${token.paddingX}px`,
    "--textarea-padding-y": `${token.paddingY}px`,
    // Type size and corner from the shared control ladder: a textarea under the
    // same label as an Input reads at the Input's size and rounds like it (up to
    // the card radius — a pill is a single-line decision).
    "--textarea-font-size": controlFontSize(size, token.fontSize),
    "--textarea-radius": multilineFieldRadius(token.radius),
    "--textarea-focus-ring-width": `${textareaTokens.focusRingWidth}px`,
    borderRadius: "var(--textarea-radius)",
    ...asPlainStyle(style),
  };
}

function getTextareaFieldStyle(): TextareaFieldCssVars {
  return {
    "--textarea-field-gap": `${textareaTokens.fieldGap}px`,
    "--textarea-label-size": `${textareaTokens.labelSize}px`,
  };
}

function joinDescriptionIds(...ids: Array<string | undefined>) {
  return ids.filter(Boolean).join(" ") || undefined;
}

function isInvalid(
  error: string | boolean | undefined,
  ariaInvalid: NativeTextareaProps["aria-invalid"],
) {
  return (
    error === true || typeof error === "string" || ariaInvalid === true || ariaInvalid === "true"
  );
}

/**
 * Multiline field that grows with content up to `--textarea-max-height`, then scrolls.
 * Supports a visible label, linked helper or error text, and optional vertical manual resizing.
 */
const Textarea = ({
  className,
  style,
  size = "md",
  label,
  description,
  error,
  fieldClassName,
  tone = "bordered",
  resizable = false,
  id,
  onChange,
  onValueChange,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ref,
  ...props
}: TextareaProps & { ref?: React.Ref<HTMLTextAreaElement> | undefined }) => {
  const baseId = React.useId();
  const textareaId = id ?? (label || description || typeof error === "string" ? baseId : undefined);
  const resolvedInvalid = isInvalid(error, ariaInvalid);
  const descriptionId = description && textareaId ? `${textareaId}-description` : undefined;
  const errorId = typeof error === "string" && textareaId ? `${textareaId}-error` : undefined;
  const describedBy = joinDescriptionIds(ariaDescribedBy, descriptionId, errorId);

  const handleChange = React.useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      onValueChange?.(event.currentTarget.value);
      onChange?.(event);
    },
    [onChange, onValueChange],
  );

  const control = (
    <textarea
      className={cn(
        "flex min-h-[var(--textarea-min-height)] w-full rounded-[var(--textarea-radius)]",
        // Content-sized between min and max height (field-sizing: content); older engines keep rows.
        "[field-sizing:content] max-h-[var(--textarea-max-height,16rem)] overflow-y-auto",
        resizable ? "resize-y" : "resize-none",
        "px-[var(--textarea-padding-x)] py-[var(--textarea-padding-y)] text-[length:var(--textarea-font-size)] text-foreground",
        "transition-[background-color,border-color,box-shadow,color] duration-micro ease-out motion-reduce:transition-none placeholder:text-muted-foreground",
        tone === "bordered"
          ? `border border-input bg-background ${formControlFocusClassNames.textarea}`
          : "border-0 bg-transparent shadow-none",
        "disabled:cursor-not-allowed disabled:opacity-50 read-only:cursor-default read-only:bg-muted/70",
        formControlInvalidClassNames.textarea,
        className,
      )}
      ref={ref}
      id={textareaId}
      aria-invalid={resolvedInvalid || undefined}
      aria-describedby={describedBy}
      style={getTextareaStyle(size, style)}
      onChange={handleChange}
      {...props}
    />
  );

  if (!label && !description && typeof error !== "string" && !fieldClassName) {
    return control;
  }

  return (
    <div
      data-slot="textarea-field"
      className={cn("grid gap-[var(--textarea-field-gap)]", fieldClassName)}
      style={getTextareaFieldStyle()}
    >
      {label && (
        <label
          htmlFor={textareaId}
          className="text-[length:var(--textarea-label-size)] font-medium text-foreground"
        >
          {label}
        </label>
      )}

      {control}

      {description && !error && (
        <p id={descriptionId} className={fieldMessageClassName}>
          {description}
        </p>
      )}

      {typeof error === "string" && (
        <p id={errorId} role="alert" className={fieldErrorClassName}>
          {error}
        </p>
      )}
    </div>
  );
};
Textarea.displayName = "Textarea";

export { Textarea };
