"use client";

import { Warning as AlertCircle, External as ExternalLink } from "@nebutra/icons";
import type * as React from "react";
import { cn } from "../utils/cn";
import { Button, ButtonLink } from "./button";
import { CopyButton } from "./copy-button";

// =============================================================================
// Types
// =============================================================================

export interface ErrorObject {
  /** Error description */
  message: string;
  /** Optional title for block error surfaces */
  title?: string;
  /** Label for the action link */
  action?: string;
  /** href for the action link */
  link?: string;
  /** Stable request, trace, deployment, or run identifier */
  id?: string;
  /** Short machine-readable code */
  code?: string;
}

export interface ErrorMessageProps {
  /** Inline error text (alternative to `error` prop) */
  children?: React.ReactNode;
  /** Optional label prefix shown before the message (e.g. "Email Error") */
  label?: string;
  /** Font size variant */
  size?: "small" | "medium" | "large";
  /** Structured error object — `message` + optional `action`/`link` */
  error?: ErrorObject;
  /** Additional CSS classes */
  className?: string;
}

export type ErrorSize = "small" | "medium" | "large";

type LinkRecoveryAction = {
  action: string;
  link: string;
  onAction?: never;
  actionLoading?: never;
};

type ButtonRecoveryAction = {
  action: string;
  onAction: () => void;
  link?: never;
  actionLoading?: boolean;
};

type NoRecoveryAction = {
  action?: undefined;
  link?: undefined;
  onAction?: undefined;
  actionLoading?: never;
};

export type ErrorRecoveryAction = LinkRecoveryAction | ButtonRecoveryAction | NoRecoveryAction;

export type ErrorProps = Omit<React.HTMLAttributes<HTMLDivElement>, "title"> &
  ErrorRecoveryAction & {
    /** Error title. Name the resource that failed. */
    title?: string;
    /** Optional compact label above the message, e.g. "Request Error". */
    label?: string;
    /** Hide the label while preserving the message and title. */
    showLabel?: boolean;
    /** Message content. Alternative to `error.message`. */
    children?: React.ReactNode;
    /** Visual density. */
    size?: ErrorSize;
    /** Structured error data. */
    error?: ErrorObject;
    /** Stable request, trace, deployment, or run identifier. */
    errorId?: string;
    /** Label used before the stable identifier. */
    errorIdLabel?: string;
    /** Async announcement mode. Use assertive only for blocking failures. */
    live?: "polite" | "assertive" | "off";
  };

// =============================================================================
// Size maps
// =============================================================================

const textSize: Record<NonNullable<ErrorMessageProps["size"]>, string> = {
  small: "text-xs",
  medium: "text-sm",
  large: "text-base",
};

const iconSize: Record<NonNullable<ErrorMessageProps["size"]>, number> = {
  small: 12,
  medium: 14,
  large: 16,
};

const surfaceSize: Record<ErrorSize, string> = {
  small: "gap-3 rounded-[var(--radius-md)] p-3.5 text-sm",
  medium: "gap-3.5 rounded-[var(--radius-lg)] p-4 text-sm sm:p-5",
  large: "gap-4 rounded-[var(--radius-lg)] p-5 text-base sm:p-6",
};

const surfaceIconSize: Record<ErrorSize, number> = {
  small: 14,
  medium: 16,
  large: 18,
};

function getActionTarget(link: string | undefined): React.AnchorHTMLAttributes<HTMLAnchorElement> {
  if (link?.startsWith("http")) {
    return { target: "_blank", rel: "noopener noreferrer" };
  }

  return {};
}

// =============================================================================
// ErrorMessage
// =============================================================================

export const ErrorMessage = ({
  ref,
  children,
  label,
  size = "medium",
  error,
  className,
}: ErrorMessageProps & { ref?: React.Ref<HTMLSpanElement> | undefined }) => {
  const sz = size;
  const message = error?.message ?? children;

  return (
    <span
      ref={ref}
      role="alert"
      className={cn(
        "inline-flex items-center gap-1.5 text-destructive-strong transition-[opacity,transform,translate] duration-flow ease-out motion-reduce:transition-none starting:-translate-y-0.5 starting:opacity-0",
        textSize[sz],
        className,
      )}
    >
      <AlertCircle aria-hidden="true" className="shrink-0" size={iconSize[sz]} />

      <span>
        {label && <span className="font-medium">{label}:&nbsp;</span>}
        {message}
        {error?.action && error.link && (
          <>
            {" "}
            <a
              className="underline underline-offset-2 hover:no-underline"
              href={error.link}
              rel="noopener noreferrer"
              target="_blank"
            >
              {error.action}
              <ExternalLink aria-hidden="true" className="ms-0.5 inline" size={10} />
            </a>
          </>
        )}
      </span>
    </span>
  );
};
ErrorMessage.displayName = "ErrorMessage";

/**
 * Error — calm, neutral-first block error surface with concentric destructive
 * medallion and inline one-click copyable request/trace identifier (zero raw
 * `<details>` browser chrome).
 */
const ErrorSurface = ({
  children,
  label,
  showLabel = true,
  title,
  size = "medium",
  error,
  errorId,
  errorIdLabel = "Request ID",
  live = "polite",
  action,
  link,
  onAction,
  actionLoading = false,
  className,
  role,
  ref,
  ...props
}: ErrorProps & { ref?: React.Ref<HTMLDivElement> | undefined }) => {
  const message = error?.message ?? children;
  const resolvedTitle = title ?? error?.title;
  const resolvedAction = action ?? error?.action;
  const resolvedLink = link ?? error?.link;
  const resolvedErrorId = errorId ?? error?.id;
  const resolvedRole = role ?? (live === "assertive" ? "alert" : "status");
  const ariaLive = live === "off" ? undefined : live;

  const diagnosticDisplay = resolvedErrorId
    ? error?.code
      ? `${resolvedErrorId} · ${error.code}`
      : resolvedErrorId
    : null;

  return (
    <div
      ref={ref}
      aria-live={ariaLive}
      className={cn(
        "flex w-full items-start border border-border bg-card text-foreground shadow-2xs transition-[opacity,transform,translate] duration-flow ease-out motion-reduce:transition-none starting:-translate-y-0.5 starting:opacity-0",
        surfaceSize[size],
        className,
      )}
      role={resolvedRole}
      {...props}
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-[calc(var(--radius-md)+1px)] border border-destructive/20 bg-destructive/8 p-1"
      >
        <span className="flex size-full items-center justify-center rounded-[calc(var(--radius-md)-2px)] bg-background text-destructive-strong shadow-2xs">
          <AlertCircle size={surfaceIconSize[size]} />
        </span>
      </span>

      <div className="min-w-0 flex-1">
        {label && showLabel ? (
          <p className="mb-1 font-medium text-destructive-strong text-xs">{label}</p>
        ) : null}

        {resolvedTitle ? (
          <p className="font-medium text-foreground text-sm leading-snug tracking-heading">
            {resolvedTitle}
          </p>
        ) : null}

        {message ? (
          <p
            className={cn(
              "text-pretty text-muted-foreground text-xs leading-relaxed",
              resolvedTitle && "mt-1",
            )}
          >
            {message}
          </p>
        ) : null}

        {diagnosticDisplay || resolvedAction ? (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-border/70 border-t pt-3">
            {diagnosticDisplay && resolvedErrorId ? (
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="shrink-0 text-2xs text-muted-foreground">{errorIdLabel}</span>
                <CopyButton
                  className="h-6 max-w-full gap-1.5 rounded-[var(--radius-sm)] border border-border/80 bg-muted/50 px-2 font-mono text-2xs text-foreground tabular-nums hover:bg-muted"
                  copiedLabel={false}
                  iconPosition="trailing"
                  label={diagnosticDisplay}
                  showToast={false}
                  size="tiny"
                  value={resolvedErrorId}
                  variant="ghost"
                />
              </div>
            ) : null}

            {resolvedAction ? (
              <div className="flex shrink-0 flex-wrap gap-2">
                {resolvedLink ? (
                  <ButtonLink
                    href={resolvedLink}
                    size="sm"
                    variant="outline"
                    {...getActionTarget(resolvedLink)}
                  >
                    {resolvedAction}
                  </ButtonLink>
                ) : (
                  <Button
                    loading={actionLoading}
                    onClick={onAction}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {resolvedAction}
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
};
ErrorSurface.displayName = "Error";

export { ErrorSurface as Error };
