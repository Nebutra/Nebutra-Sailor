"use client";

import { Error as ErrorSurface } from "../primitives/error-message";

export interface ErrorStateProps {
  /** Heading describing the failed operation. */
  title?: string;
  /** Supporting detail explaining the failure or how to recover. */
  message?: string;
  /** Shows a "Try Again" action and runs this callback when it is activated. */
  onRetry?: () => void;
  /** Stable request, trace, deployment, or run identifier passed to the error surface. */
  errorId?: string;
}

/**
 * ErrorState — poised error panel with copyable request identifier and optional retry action.
 *
 * @status stable
 */
export function ErrorState({
  title = "Couldn’t Load Resource",
  message,
  onRetry,
  errorId,
}: ErrorStateProps) {
  const stableIdProps = errorId === undefined ? {} : { errorId };

  return (
    <div className="w-full">
      {onRetry ? (
        <ErrorSurface action="Try Again" onAction={onRetry} title={title} {...stableIdProps}>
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
