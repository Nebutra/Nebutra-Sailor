"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import type * as React from "react";
import { cn } from "../utils/cn";
import { controlFocusVisibleClassName } from "./form-control";

const RadioGroupStacked = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof BaseRadioGroup> & {
  ref?: React.Ref<React.ComponentRef<typeof BaseRadioGroup>> | undefined;
}) => {
  return <BaseRadioGroup className={cn("grid gap-2", className)} {...props} ref={ref} />;
};
RadioGroupStacked.displayName = "RadioGroupStacked";

const RadioGroupStackedItem = ({
  className,
  children,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof BaseRadio.Root> & {
  ref?: React.Ref<React.ComponentRef<typeof BaseRadio.Root>> | undefined;
}) => {
  return (
    <BaseRadio.Root
      ref={ref}
      className={cn(
        // Base UI radio emits `data-checked` / `data-unchecked`; the Radix-era
        // `data-state-checked:` selectors never matched.
        "group relative flex w-full flex-row items-center justify-between rounded-[var(--radius-card,var(--radius-lg))] border border-input px-4 py-3 text-start",
        "transition-[background-color,border-color,box-shadow,color,transform,scale] duration-micro ease-out active:scale-[0.99] motion-reduce:active:scale-100 motion-reduce:transition-none",
        "hover:bg-accent",
        "data-[checked]:border-primary data-[checked]:bg-primary/5 data-[checked]:ring-1 data-[checked]:ring-primary",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:hover:bg-transparent data-[disabled]:active:scale-100",
        controlFocusVisibleClassName,
        className,
      )}
      {...props}
    >
      <div className="flex w-full items-center">
        <span
          aria-hidden="true"
          className="absolute start-4 flex size-4 items-center justify-center rounded-full border border-[var(--control-border)] bg-background transition-[border-color] duration-micro ease-out group-data-[checked]:border-primary motion-reduce:transition-none"
        >
          <BaseRadio.Indicator
            keepMounted
            className="size-1.5 rounded-full bg-primary transition-[opacity,transform,scale] duration-micro ease-out data-[unchecked]:scale-75 data-[unchecked]:opacity-0 data-[checked]:scale-100 data-[checked]:opacity-100 motion-reduce:transition-none"
          />
        </span>
        <div className="flex w-full items-center">{children}</div>
      </div>
    </BaseRadio.Root>
  );
};
RadioGroupStackedItem.displayName = "RadioGroupStackedItem";

export { RadioGroupStacked, RadioGroupStackedItem };
