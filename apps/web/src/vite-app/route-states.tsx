import { ErrorState, FullPageStatus } from "@nebutra/ui/layout";
import { Skeleton } from "@nebutra/ui/primitives";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { APP_HOME } from "@/vite-app/app-shell";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";

/**
 * The router's default async states, so every route has more than a success
 * state without each one re-implementing them.
 *
 * Timing matches the interaction contract's pending rule
 * (`interaction.pending` in @nebutra/ui: show after 200ms, then stay 400ms):
 * a fast navigation never flashes the skeleton, and a slow one never blinks it.
 */
export const ROUTE_PENDING_MS = 200;
export const ROUTE_PENDING_MIN_MS = 400;

/** A page-shaped skeleton matching the standard PageHeader + KPI strip + panel layout. */
export function RoutePending() {
  const t = useAppCopy("routeStates");
  return (
    <section aria-busy="true" aria-label={t("loadingPage")} className="space-y-6">
      <div className="space-y-2.5 pb-2">
        <Skeleton width={220} height={28} />
        <Skeleton width={360} height={16} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton width="100%" height={108} className="rounded-xl" />
        <Skeleton width="100%" height={108} className="rounded-xl" />
        <Skeleton width="100%" height={108} className="rounded-xl" />
      </div>
      <Skeleton width="100%" height={208} className="rounded-xl" />
      <span role="status" className="sr-only">
        {t("loadingSr")}
      </span>
    </section>
  );
}

/**
 * A route's loader or component threw. Retry clears any failed queries the
 * route reads and re-runs its loaders in place — no page load.
 */
export function RouteError({ error, reset }: ErrorComponentProps) {
  const t = useAppCopy("routeStates");
  const router = useRouter();
  const queryErrorResetBoundary = useQueryErrorResetBoundary();

  useEffect(() => {
    // Lets queries that threw into this boundary fetch again on retry.
    queryErrorResetBoundary.reset();
  }, [queryErrorResetBoundary]);

  return (
    <ErrorState
      title={t("errorTitle")}
      message={error instanceof Error && error.message ? error.message : t("errorFallback")}
      onRetry={() => {
        reset();
        void router.invalidate();
      }}
    />
  );
}

/** No route matched the address. */
export function RouteNotFound() {
  const t = useAppCopy("routeStates");
  return (
    <FullPageStatus
      variant="section"
      code={t("notFoundCode")}
      title={t("notFoundTitle")}
      description={t("notFoundDescription")}
      primaryAction={{ label: t("goHome"), href: APP_HOME }}
    />
  );
}
