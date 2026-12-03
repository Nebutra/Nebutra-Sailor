import { isStartupOSPrototypeEnabled } from "@nebutra/startup-os/feature-flag";
import { Skeleton } from "@nebutra/ui/primitives";
import { createRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { integrationsQueryOptions } from "@/lib/queries/integrations";
import { getVitePublicEnv } from "@/vite-app/app-env";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { rootRoute } from "./__root";

const StartupCommandCenter = lazy(() =>
  import("@/components/startup-os/startup-command-center").then((module) => ({
    default: module.StartupCommandCenter,
  })),
);

function StartupOSRoute() {
  const t = useAppCopy("startupOs");

  if (!isStartupOSPrototypeEnabled(getVitePublicEnv())) {
    return (
      <section className="rounded-xl border border-border bg-card p-6 shadow-glass-sm">
        <h1 className="text-xl tracking-tight text-foreground">{t("disabledTitle")}</h1>
        <p className="mt-2 text-sm text-neutral-11">{t("disabledBody")}</p>
      </section>
    );
  }

  return (
    <Suspense
      fallback={
        <section
          aria-busy="true"
          aria-label={t("loading")}
          className="space-y-4 rounded-xl border border-border bg-card p-6"
        >
          <Skeleton width={220} height={24} />
          <Skeleton width="100%" height={180} className="rounded-lg" />
        </section>
      }
    >
      <StartupCommandCenter />
    </Suspense>
  );
}

export const startupOsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/startup-os",
  // Fetch the connectors' live state alongside the lazy workspace chunk rather
  // than after it mounts (no request waterfall). Not awaited: best-effort data.
  loader: ({ context }) => {
    if (isStartupOSPrototypeEnabled(getVitePublicEnv())) {
      void context.queryClient.prefetchQuery(integrationsQueryOptions());
    }
  },
  component: StartupOSRoute,
});
