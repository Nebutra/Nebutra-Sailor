"use client";

import { useUiLabels } from "@nebutra/ui/config";
import { Error as ErrorSurface } from "../primitives/error-message";

export interface ErrorStateProps {
  /** Heading describing the failed operation. Defaults to the locale's `errorState.title`. */
  title?: string;
  /** Supporting detail explaining the failure or how to recover. */
  message?: string;
  /** Shows a retry action (the locale's `errorState.retry`) and runs this callback on activation. */
  onRetry?: () => void;
  /** Stable request, trace, deployment, or run identifier passed to the error surface. */
  errorId?: string;
}

/**
 * ErrorState — inline error display with optional retry action.
 *
 * @status stable
 * @planned apps/web dashboard — React Error Boundary fallback, failed fetch/mutation states.
 *
 * @example
 * ```tsx
 * <ErrorState
 *   title="Failed to load projects"
 *   message={error.message}
 *   onRetry={refetch}
 * />
 * ```
 */
export function ErrorState({ title: titleProp, message, onRetry, errorId }: ErrorStateProps) {
  const labels = useUiLabels("errorState");
  const title = titleProp ?? labels.title;
  const stableIdProps = errorId === undefined ? {} : { errorId };

  return (
    <div className="px-4 py-6">
      {onRetry ? (
        <ErrorSurface title={title} action={labels.retry} onAction={onRetry} {...stableIdProps}>
          {message}
        </ErrorSurface>
      ) : (
        <ErrorSurface title={title} {...stableIdProps}>
          {message}
        </ErrorSurface>
      )}
    </div>
  );
}
