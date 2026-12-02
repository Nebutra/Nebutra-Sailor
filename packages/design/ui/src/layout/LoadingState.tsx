"use client";

import { usePendingVisible } from "../hooks/use-pending-visible";
import { Spinner } from "../primitives/spinner";
import { cn } from "../utils";

export interface LoadingStateProps {
  /** Message shown below the spinner and used as its accessible status label. */
  message?: string;
  /**
   * Spinner size within the centered loading region.
   * @default "large"
   */
  size?: "small" | "medium" | "large";
}

const spinnerSize = {
  small: 14,
  medium: 16,
  large: 18,
} as const;

/**
 * LoadingState — poised centered activity state for async panels and Suspense boundaries.
 *
 * Mounted means pending, so the indicator waits `interaction.pending.showDelayMs`
 * before painting so fast loads never flash.
 *
 * @status stable
 */
export function LoadingState({ message, size = "large" }: LoadingStateProps) {
  const visible = usePendingVisible(true);
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center rounded-[var(--radius-lg)] border border-border/75 bg-card px-6 py-10 transition-opacity duration-flow ease-out",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-[calc(var(--radius-md)+2px)] border border-border/60 bg-muted/45 p-1">
        <div className="flex size-full items-center justify-center rounded-[var(--radius-sm)] border border-border bg-background shadow-2xs">
          <Spinner immediate label={message ?? "Loading"} size={spinnerSize[size]} tone="default" />
        </div>
      </div>
      {message ? (
        <p className="mt-3 text-center text-muted-foreground text-xs leading-relaxed">{message}</p>
      ) : null}
    </div>
  );
}
