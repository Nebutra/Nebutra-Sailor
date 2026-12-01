"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import NumberFlow, { continuous } from "@number-flow/react";
import type * as React from "react";
import { cn } from "../utils";
import { controlFocusVisibleClassName } from "./form-control";

export const SliderNumberFlow = ({
  className,
  value,
  ref,
  /** Accessible name for the slider thumb. Pass a translated string. */
  valueLabel = "Slider Value",
  ...props
}: React.ComponentPropsWithoutRef<typeof BaseSlider.Root> & {
  ref?: React.Ref<React.ElementRef<typeof BaseSlider.Root>> | undefined;
  valueLabel?: string;
}) => (
  <BaseSlider.Root
    ref={ref}
    {...(value != null ? { value } : {})}
    className={cn("relative flex h-5 w-full touch-none select-none items-center", className)}
    {...props}
  >
    <BaseSlider.Track className="relative h-[3px] grow rounded-full bg-muted">
      <BaseSlider.Indicator className="absolute h-full rounded-full bg-primary" />
    </BaseSlider.Track>
    <BaseSlider.Thumb
      className={cn(
        "relative block size-5 rounded-full border border-border bg-background shadow-xs ring-1 ring-border/40",
        "transition-[border-color,box-shadow,outline-color,transform,scale] duration-micro ease-out hover:border-muted-foreground active:scale-105 data-[dragging]:scale-110 motion-reduce:active:scale-100 motion-reduce:data-[dragging]:scale-100 motion-reduce:transition-none",
        controlFocusVisibleClassName,
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[disabled]:active:scale-100",
      )}
      aria-label={valueLabel}
    >
      {(Array.isArray(value) ? value[0] : value) != null && (
        <NumberFlow
          willChange
          value={Array.isArray(value) ? value[0] : (value as number)}
          isolate
          plugins={[continuous]}
          opacityTiming={{
            duration: 250,
            easing: "ease-out",
          }}
          transformTiming={{
            easing: `linear(0, 0.0033 0.8%, 0.0263 2.39%, 0.0896 4.77%, 0.4676 15.12%, 0.5688, 0.6553, 0.7274, 0.7862, 0.8336 31.04%, 0.8793, 0.9132 38.99%, 0.9421 43.77%, 0.9642 49.34%, 0.9796 55.71%, 0.9893 62.87%, 0.9952 71.62%, 0.9983 82.76%, 0.9996 99.47%)`,
            duration: 500,
          }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-lg font-semibold"
        />
      )}
    </BaseSlider.Thumb>
  </BaseSlider.Root>
);

SliderNumberFlow.displayName = "SliderNumberFlow";
