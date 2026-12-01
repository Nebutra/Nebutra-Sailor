/**
 * Overlay Component Tokens — Layer 3
 *
 * Dialog, Menu, Popover, Tooltip, and Command surfaces share one depth,
 * elevation, radius, and motion contract. Components should consume these
 * semantic class tokens instead of inlining z-index, shadow, radius, or
 * duration decisions.
 */

import { primitiveRadius, primitiveTransition } from "../primitive";

const overlayFocusRingClassName = "outline-none";

export const overlayZIndex = {
  backdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
} as const;

export const overlayTokens = {
  radius: {
    menu: primitiveRadius.xl,
    modal: primitiveRadius.xl,
    popover: primitiveRadius.xl,
    tooltip: primitiveRadius.md,
  },
  motion: {
    duration: primitiveTransition.duration.flow,
    easing: primitiveTransition.easing.default,
    hoverOpenDelay: primitiveTransition.duration.flow,
    hoverCloseDelay: primitiveTransition.duration.micro,
  },
  zIndex: overlayZIndex,
} as const;

export const overlayClassNames = {
  focusRing: overlayFocusRingClassName,
  backdrop:
    // allow-palette: dialog backdrop dims arbitrary app content behind it, must stay dark in both themes
    "fixed inset-0 bg-black/40 transition-[opacity] duration-[var(--motion-duration-flow)] ease-[var(--ease-brand)] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)] motion-reduce:transition-none",
  modalSurface: [
    "fixed left-1/2 top-1/2 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4",
    "bg-background p-6 text-foreground",
    "rounded-[var(--radius-xl)]",
    "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-overlay)]",
    "outline-none",
    "transition-[opacity,transform,scale] duration-[var(--motion-duration-flow)] ease-[var(--ease-brand)]",
    "data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)]",
    "motion-reduce:transition-none motion-reduce:data-starting-style:transform-none motion-reduce:data-ending-style:transform-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
  ].join(" "),
  commandSurface: [
    "fixed left-1/2 top-[18vh] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden",
    "rounded-[var(--radius-card)] bg-popover text-popover-foreground",
    "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-overlay)]",
  ].join(" "),
  menuSurface: [
    "min-w-32 origin-[var(--transform-origin)] overflow-hidden rounded-[var(--radius-card)] bg-popover/95 p-1 text-popover-foreground backdrop-blur-md",
    "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-overlay)]",
    "outline-none transition-[opacity,transform,scale] duration-[var(--motion-duration-flow)] ease-[var(--ease-brand)]",
    "data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)]",
    "motion-reduce:transition-none motion-reduce:data-[starting-style]:transform-none motion-reduce:data-[ending-style]:transform-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
  ].join(" "),
  selectSurface: [
    "max-h-[var(--select-content-max-height)] min-w-[var(--select-content-min-width)] origin-[var(--transform-origin)] overflow-hidden",
    "rounded-[var(--select-content-radius)] bg-popover/95 text-popover-foreground backdrop-blur-md",
    "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-overlay)] outline-none",
    "transition-[opacity,transform,scale] duration-[var(--select-duration)] ease-[var(--ease-brand)]",
    "data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)]",
    "motion-reduce:transition-none motion-reduce:data-starting-style:transform-none motion-reduce:data-ending-style:transform-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
  ].join(" "),
  navigationMenuSurface: [
    "min-w-32 origin-[var(--transform-origin)] overflow-hidden rounded-[var(--radius-card)] bg-popover/95 text-popover-foreground backdrop-blur-md",
    "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-overlay)]",
    "outline-none transition-[opacity,transform,scale,width,height] duration-[var(--motion-duration-flow)] ease-[var(--ease-brand)] data-[instant]:transition-none",
    "data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)]",
    "motion-reduce:transition-none motion-reduce:data-[starting-style]:transform-none motion-reduce:data-[ending-style]:transform-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
  ].join(" "),
  popoverSurface: [
    "w-72 origin-[var(--transform-origin)] rounded-[var(--radius-card)] bg-popover/95 p-4 text-popover-foreground backdrop-blur-md",
    "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-overlay)]",
    "outline-none transition-[opacity,transform,scale] duration-[var(--motion-duration-flow)] ease-[var(--ease-brand)]",
    "data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)]",
    "motion-reduce:transition-none motion-reduce:data-[starting-style]:transform-none motion-reduce:data-[ending-style]:transform-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
  ].join(" "),
  tooltipSurface: [
    "origin-[var(--transform-origin)] overflow-hidden rounded-[var(--radius-md)] bg-popover/95 px-3 py-1.5 text-sm text-popover-foreground backdrop-blur-md",
    "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-overlay)]",
    "transition-[opacity,transform,scale] duration-[var(--motion-duration-flow)] ease-[var(--ease-brand)]",
    "data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)]",
    "data-[instant]:duration-0",
    "motion-reduce:transition-none motion-reduce:data-starting-style:transform-none motion-reduce:data-ending-style:transform-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
  ].join(" "),
  sheetBackdrop: [
    "fixed inset-0 bg-[var(--sheet-overlay-background)] backdrop-blur-[var(--sheet-overlay-blur)]",
    "transition-[opacity] duration-[var(--motion-duration-flow)] ease-[var(--ease-brand)]",
    "data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-[var(--motion-duration-micro)] motion-reduce:transition-none",
  ].join(" "),
  sheetSurface: [
    "fixed flex flex-col overflow-hidden border border-border bg-[var(--sheet-background)] text-foreground shadow-[var(--sheet-shadow)]",
    "outline-none transition-[opacity,transform,translate] duration-[var(--motion-duration-reveal)] ease-[var(--ease-brand)]",
    "data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-[var(--motion-duration-flow)] motion-reduce:transition-none motion-reduce:data-starting-style:translate-x-0 motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-ending-style:translate-x-0 motion-reduce:data-ending-style:translate-y-0",
  ].join(" "),
  // A ghost icon button (24px box): tint on hover per the hover contract, not
  // an opacity dim; `outline-none` is overridden by the unlayered global
  // :focus-visible rule, so keyboard focus still shows.
  closeButton: `absolute end-4 top-4 inline-flex size-6 items-center justify-center rounded-[var(--radius-sm)] text-muted-foreground ${overlayFocusRingClassName} transition-[background-color,color,transform,scale] duration-[var(--motion-duration-micro)] ease-[var(--ease-brand)] hover:bg-accent hover:text-accent-foreground active:scale-[0.97] disabled:pointer-events-none motion-reduce:transition-none motion-reduce:active:scale-100`,
} as const;
