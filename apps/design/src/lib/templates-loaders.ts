import { type ComponentType, createElement } from "react";

/**
 * One lazy loader per template, for the preview route.
 *
 * Each is a literal `import()` so the bundler splits per template and a
 * preview page loads only the file it renders. A template with variants takes
 * its own prop (`code`, `mode`, ...); `withVariant` maps the route's variant
 * segment onto it, so the page file keeps a prop name that reads well when
 * copied. The variant ids themselves are held to the model by its test.
 */

export type TemplateComponent = ComponentType<{ variant?: string | undefined }>;

function withVariant<P extends object>(
  Component: ComponentType<P>,
  prop: keyof P & string,
): TemplateComponent {
  function Variant({ variant }: { variant?: string | undefined }) {
    // The union is the template's; the segment is a string the model vouches for.
    const props = (variant ? { [prop]: variant } : {}) as P;
    return createElement(Component, props);
  }
  return Variant;
}

export const TEMPLATE_LOADERS: Readonly<Record<string, () => Promise<TemplateComponent>>> = {
  workplace: () => import("@/templates/workplace").then((m) => m.WorkplacePage),
  monitoring: () => import("@/templates/monitoring").then((m) => m.MonitoringPage),
  "search-table": () =>
    import("@/templates/search-table").then((m) => withVariant(m.DeploymentsPage, "state")),
  "card-list": () => import("@/templates/card-list").then((m) => m.ProjectsPage),
  "step-form": () => import("@/templates/step-form").then((m) => m.NewProjectPage),
  "grouped-form": () => import("@/templates/grouped-form").then((m) => m.NewServicePage),
  detail: () => import("@/templates/detail").then((m) => m.DeploymentDetailPage),
  result: () => import("@/templates/result").then((m) => withVariant(m.ResultPage, "outcome")),
  exception: () =>
    import("@/templates/exception").then((m) => withVariant(m.ExceptionPage, "code")),
  "account-settings": () =>
    import("@/templates/account-settings").then((m) => m.AccountSettingsPage),
  auth: () => import("@/templates/auth").then((m) => withVariant(m.AuthPage, "mode")),
};
