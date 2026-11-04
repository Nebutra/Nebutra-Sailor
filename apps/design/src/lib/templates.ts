/**
 * Page templates: whole screens of a product, built only from the system.
 *
 * A Block in the showcase is a scene inside a page. A template is the page: a
 * dashboard, a list with its filters and its empty state, a form from its first
 * field to its submit bar. Each one is a single file in `src/templates/` that
 * imports nothing but `@nebutra/ui`, `@nebutra/icons` and React, so the file
 * you copy is the file that renders here.
 *
 * Templates that live inside an app are shown in `app-frame.tsx`, the shared
 * shell (sidebar, header). The frame is a template of its own: a Sailor app
 * already has a shell, so the page file does not carry one.
 *
 * `uses` names the catalog entry and the symbol the file imports. A test holds
 * both to the truth, the same way it does for showcase blocks.
 */

import type { AppFrameSection } from "@/templates/app-frame";

export type TemplateCategory = "dashboards" | "lists" | "forms" | "details" | "results" | "account";

export interface TemplateCategoryMeta {
  id: TemplateCategory;
  title: string;
  /** One sentence: what the pages in this group are for. */
  blurb: string;
}

export const TEMPLATE_CATEGORIES: readonly TemplateCategoryMeta[] = [
  {
    id: "dashboards",
    title: "Dashboards",
    blurb: "The first screen after sign-in, and the one an on-call engineer keeps open.",
  },
  {
    id: "lists",
    title: "Lists",
    blurb: "Find a row or a card, act on several at once, and say so when there is nothing.",
  },
  {
    id: "forms",
    title: "Forms",
    blurb: "Long input split the two ways that work: into steps, or into named groups.",
  },
  {
    id: "details",
    title: "Details",
    blurb: "One record: its facts, how it got here and who touched it.",
  },
  {
    id: "results",
    title: "Results",
    blurb: "What happened after a long action, and the pages a request can end on instead.",
  },
  {
    id: "account",
    title: "Account",
    blurb: "Getting in, and the settings a person owns once they are in.",
  },
];

export interface TemplateVariant {
  /** URL segment; the first variant is the default and has none. */
  id: string;
  label: string;
}

export interface TemplateUse {
  /** Catalog entry id. */
  id: string;
  /** The exported symbol the template imports. */
  name: string;
}

export interface TemplateMeta {
  slug: string;
  title: string;
  category: TemplateCategory;
  /** One sentence: what the page shows and the decision it encodes. */
  blurb: string;
  /** File name inside `src/templates/`. */
  file: string;
  /** The page component the file exports. */
  component: string;
  /** `app`: shown inside app-frame.tsx. `bare`: owns the whole viewport. */
  frame: "app" | "bare";
  /** Sidebar item the frame marks as current. */
  section?: AppFrameSection;
  /** States or outcomes of the same page, each with its own preview URL. */
  variants?: readonly TemplateVariant[];
  /**
   * The route file a page no app route draws is mounted at, for the usage
   * step and the registry. Pages an app route draws mount at that route.
   */
  mount?: string;
  uses: readonly TemplateUse[];
}

export const TEMPLATES_DIR = "src/templates";
export const FRAME_FILE = "app-frame.tsx";

export const TEMPLATES: readonly TemplateMeta[] = [
  {
    slug: "workplace",
    title: "Workplace",
    category: "dashboards",
    blurb:
      "A personal home: what needs you first, then your projects, the team's activity and what the plan has left.",
    file: "workplace.tsx",
    component: "WorkplacePage",
    frame: "app",
    section: "home",
    uses: [
      { id: "page-header", name: "PageHeader" },
      { id: "metric-strip", name: "MetricStrip" },
      { id: "status-dot", name: "StatusDot" },
      { id: "avatar", name: "Avatar" },
      { id: "progress", name: "Progress" },
      { id: "badge", name: "Badge" },
      { id: "button", name: "Button" },
    ],
  },
  {
    slug: "monitoring",
    title: "Monitoring",
    category: "dashboards",
    blurb:
      "Traffic, latency, errors and cost over one time range, with the routes and regions behind them.",
    file: "monitoring.tsx",
    component: "MonitoringPage",
    frame: "app",
    section: "monitoring",
    uses: [
      { id: "page-header", name: "PageHeader" },
      { id: "metric-strip", name: "Metric" },
      { id: "toggle-group", name: "ToggleGroup" },
      { id: "select", name: "Select" },
      { id: "table", name: "Table" },
      { id: "progress", name: "Progress" },
      { id: "status-dot", name: "StatusDot" },
      { id: "badge", name: "Badge" },
    ],
  },
  {
    slug: "search-table",
    title: "Search table",
    category: "lists",
    blurb:
      "Search, filter and sort a long list, act on a selection, page through it, and show the three states besides loaded.",
    file: "search-table.tsx",
    component: "DeploymentsPage",
    frame: "app",
    section: "deployments",
    variants: [
      { id: "loaded", label: "Loaded" },
      { id: "loading", label: "Loading" },
      { id: "empty", label: "Empty" },
      { id: "error", label: "Error" },
    ],
    uses: [
      { id: "input", name: "Input" },
      { id: "filter-pills", name: "FilterPills" },
      { id: "select", name: "Select" },
      { id: "table", name: "Table" },
      { id: "checkbox", name: "Checkbox" },
      { id: "status-dot", name: "StatusDot" },
      { id: "confirm-dialog", name: "ConfirmDialog" },
      { id: "empty-state", name: "EmptyState" },
      { id: "error-state", name: "ErrorState" },
      { id: "skeleton", name: "Skeleton" },
      { id: "toaster", name: "toast" },
    ],
  },
  {
    slug: "card-list",
    title: "Card list",
    category: "lists",
    blurb:
      "Projects as cards when the thing has a face: a framework, a domain, a last deploy. One toggle turns it back into rows.",
    file: "card-list.tsx",
    component: "ProjectsPage",
    frame: "app",
    section: "projects",
    uses: [
      { id: "page-header", name: "PageHeader" },
      { id: "input", name: "Input" },
      { id: "select", name: "Select" },
      { id: "toggle-group", name: "ToggleGroup" },
      { id: "card", name: "Card" },
      { id: "metric-strip", name: "Sparkline" },
      { id: "status-dot", name: "StatusDot" },
      { id: "dropdown-menu", name: "DropdownMenu" },
      { id: "copy-button", name: "CopyMenuItem" },
      { id: "empty-state", name: "EmptyState" },
      { id: "toaster", name: "toast" },
    ],
  },
  {
    slug: "step-form",
    title: "Step form",
    category: "forms",
    blurb:
      "Create a project in four steps; each step checks its own fields before Next, and the last one reviews them all.",
    file: "step-form.tsx",
    component: "NewProjectPage",
    frame: "app",
    section: "projects",
    uses: [
      { id: "stepper", name: "Stepper" },
      { id: "choicebox", name: "ChoiceboxGroup" },
      { id: "field", name: "Field" },
      { id: "input", name: "Input" },
      { id: "select", name: "Select" },
      { id: "progress", name: "Progress" },
      { id: "button", name: "Button" },
      { id: "alert", name: "Alert" },
    ],
  },
  {
    slug: "grouped-form",
    title: "Grouped form",
    category: "forms",
    blurb:
      "A long form in named groups with an index beside it; submit validates everything and takes you to the first problem.",
    file: "grouped-form.tsx",
    component: "NewServicePage",
    frame: "app",
    section: "services",
    uses: [
      { id: "page-header", name: "PageHeader" },
      { id: "field", name: "Field" },
      { id: "input", name: "Input" },
      { id: "textarea", name: "Textarea" },
      { id: "select", name: "Select" },
      { id: "radio-group", name: "RadioGroup" },
      { id: "toggle", name: "Toggle" },
      { id: "number-field", name: "NumberField" },
      { id: "checkbox", name: "CheckboxGroup" },
      { id: "badge", name: "Badge" },
      { id: "alert", name: "Alert" },
      { id: "toaster", name: "toast" },
    ],
  },
  {
    slug: "detail",
    title: "Detail page",
    category: "details",
    blurb:
      "One deployment: the facts as a description list, the build as a timeline, and the activity around it.",
    file: "detail.tsx",
    component: "DeploymentDetailPage",
    frame: "app",
    section: "deployments",
    uses: [
      { id: "page-header", name: "PageHeader" },
      { id: "breadcrumb", name: "Breadcrumb" },
      { id: "description", name: "Description" },
      { id: "tabs", name: "Tabs" },
      { id: "status-dot", name: "StatusDot" },
      { id: "badge", name: "Badge" },
      { id: "avatar", name: "Avatar" },
      { id: "dropdown-menu", name: "DropdownMenu" },
      { id: "table", name: "Table" },
      { id: "copy-button", name: "CopyButton" },
      { id: "confirm-dialog", name: "ConfirmDialog" },
    ],
  },
  {
    slug: "result",
    title: "Result",
    category: "results",
    blurb:
      "The end of a long action. Success says what now exists and what to do next; failure says what broke and how to retry.",
    file: "result.tsx",
    component: "ResultPage",
    frame: "app",
    section: "projects",
    mount: "app/projects/new/done/page.tsx",
    variants: [
      { id: "success", label: "Success" },
      { id: "failure", label: "Failure" },
    ],
    uses: [
      { id: "button", name: "Button" },
      { id: "badge", name: "Badge" },
      { id: "alert", name: "Alert" },
      { id: "copy-button", name: "CopyButton" },
    ],
  },
  {
    slug: "exception",
    title: "Exception",
    category: "results",
    blurb:
      "Forbidden, not found and server error inside the app, each with the one action that gets the person moving again.",
    file: "exception.tsx",
    component: "ExceptionPage",
    frame: "app",
    // The default variant is the 404, so it is the app's not-found page.
    mount: "app/not-found.tsx",
    variants: [
      { id: "404", label: "404" },
      { id: "403", label: "403" },
      { id: "500", label: "500" },
    ],
    uses: [{ id: "full-page-status", name: "FullPageStatus" }],
  },
  {
    slug: "account-settings",
    title: "Account settings",
    category: "account",
    blurb: "Profile, security, notifications and billing as tabs, each section saving on its own.",
    file: "account-settings.tsx",
    component: "AccountSettingsPage",
    frame: "app",
    section: "settings",
    uses: [
      { id: "page-header", name: "PageHeader" },
      { id: "tabs", name: "Tabs" },
      { id: "settings-section", name: "SettingsSection" },
      { id: "field", name: "Field" },
      { id: "input", name: "Input" },
      { id: "select", name: "Select" },
      { id: "toggle", name: "Toggle" },
      { id: "checkbox", name: "Checkbox" },
      { id: "table", name: "Table" },
      { id: "progress", name: "Progress" },
      { id: "avatar", name: "Avatar" },
      { id: "badge", name: "Badge" },
      { id: "confirm-dialog", name: "ConfirmDialog" },
      { id: "toaster", name: "toast" },
    ],
  },
  {
    slug: "auth",
    title: "Sign in and sign up",
    category: "account",
    blurb:
      "One page for both ways in: single sign-on first, email second, a code to confirm the address, and errors beside the field that caused them.",
    file: "auth.tsx",
    component: "AuthPage",
    frame: "bare",
    variants: [
      { id: "sign-in", label: "Sign in" },
      { id: "sign-up", label: "Sign up" },
    ],
    uses: [
      { id: "input", name: "Input" },
      { id: "input-otp", name: "InputOTP" },
      { id: "checkbox", name: "Checkbox" },
      { id: "button", name: "Button" },
      { id: "separator", name: "Separator" },
      { id: "alert", name: "Alert" },
      { id: "label", name: "Label" },
    ],
  },
];

export function templateBySlug(slug: string): TemplateMeta | undefined {
  return TEMPLATES.find((t) => t.slug === slug);
}

export function templatesByCategory(): {
  category: TemplateCategoryMeta;
  templates: TemplateMeta[];
}[] {
  return TEMPLATE_CATEGORIES.map((category) => ({
    category,
    templates: TEMPLATES.filter((t) => t.category === category.id),
  }));
}

/** The files a reader copies: the page, plus the frame it is shown in. */
export function templateFiles(template: TemplateMeta): string[] {
  return template.frame === "app" ? [template.file, FRAME_FILE] : [template.file];
}

export function defaultVariant(template: TemplateMeta): string | undefined {
  return template.variants?.[0]?.id;
}

/** Chrome-less route that renders the template alone; the default variant has no segment. */
export function previewHref(slug: string, variant?: string): string {
  const template = templateBySlug(slug);
  const base = `/templates/${slug}/preview`;
  if (!variant || !template || variant === defaultVariant(template)) return base;
  return `${base}/${variant}`;
}

/** Static params for `/templates/[slug]/preview/[variant]`. */
export function templateVariantParams(): { slug: string; variant: string }[] {
  return TEMPLATES.flatMap((t) =>
    (t.variants ?? []).slice(1).map((v) => ({ slug: t.slug, variant: v.id })),
  );
}

export function templateCategory(id: TemplateCategory): TemplateCategoryMeta | undefined {
  return TEMPLATE_CATEGORIES.find((c) => c.id === id);
}

/**
 * The app routes the templates link to, and the template that draws each. A
 * trailing `/*` matches everything under the route. The preview follows these,
 * so the kit can be clicked through like the app it stands for; the template
 * files keep the real routes.
 */
export const APP_ROUTES: Readonly<Record<string, { slug: string; variant?: string }>> = {
  "/": { slug: "workplace" },
  "/monitoring": { slug: "monitoring" },
  "/deployments": { slug: "search-table" },
  "/deployments/*": { slug: "detail" },
  "/projects": { slug: "card-list" },
  "/projects/new": { slug: "step-form" },
  "/projects/*": { slug: "detail" },
  "/services/new": { slug: "grouped-form" },
  "/settings": { slug: "account-settings" },
  "/settings/*": { slug: "account-settings" },
  "/sign-in": { slug: "auth" },
  "/sign-up": { slug: "auth", variant: "sign-up" },
  "/forgot-password": { slug: "auth" },
};

/** The preview that draws an app route, or null when no template does. */
export function previewRouteFor(href: string): string | null {
  if (!href.startsWith("/") || href.startsWith("//")) return null;
  const path = href.replace(/[?#].*$/, "").replace(/(.)\/+$/, "$1");
  const exact = APP_ROUTES[path];
  if (exact) return previewHref(exact.slug, exact.variant);
  // Longest prefix wins, so /projects/new beats /projects/* when both match.
  const prefix = Object.keys(APP_ROUTES)
    .filter((route) => route.endsWith("/*") && path.startsWith(route.slice(0, -1)))
    .sort((a, b) => b.length - a.length)[0];
  const target = prefix ? APP_ROUTES[prefix] : undefined;
  return target ? previewHref(target.slug, target.variant) : null;
}

/** Exact routes as a plain map, for AppFrame's `links` (it crosses the server boundary). */
export function frameLinks(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(APP_ROUTES)
      .filter(([route]) => !route.endsWith("/*"))
      .map(([route, target]) => [route, previewHref(target.slug, target.variant)]),
  );
}

/**
 * The route module a reader writes to mount a copied template: the page at the
 * app route the kit draws it for, inside the frame when it lives in an app.
 * A template no route draws (a result, an exception) mounts where the model
 * says; one with neither gets a placeholder path.
 */
export function templateUsage(template: TemplateMeta): { file: string; code: string } {
  const route = Object.entries(APP_ROUTES).find(
    ([, target]) => target.slug === template.slug && !target.variant,
  )?.[0];
  const dir = route?.replace(/\/\*$/, "/[id]").replace(/^\//, "");
  const file =
    route === undefined
      ? (template.mount ?? "app/<route>/page.tsx")
      : dir
        ? `app/${dir}/page.tsx`
        : "app/page.tsx";
  // Named for the file: page.tsx exports Page, not-found.tsx exports NotFound.
  const exported = (file.split("/").pop() ?? "page")
    .replace(/\.tsx$/, "")
    .replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());
  const page = `<${template.component} />`;
  const module = (name: string) => `@/templates/${name.replace(/\.tsx$/, "")}`;

  if (template.frame === "bare") {
    return {
      file,
      code: [
        `import { ${template.component} } from "${module(template.file)}";`,
        "",
        `export default function ${exported}() {`,
        `  return ${page};`,
        "}",
        "",
      ].join("\n"),
    };
  }

  const open = template.section ? `<AppFrame active="${template.section}">` : "<AppFrame>";
  return {
    file,
    code: [
      `import { AppFrame } from "${module(FRAME_FILE)}";`,
      `import { ${template.component} } from "${module(template.file)}";`,
      "",
      `export default function ${exported}() {`,
      "  return (",
      `    ${open}`,
      `      ${page}`,
      "    </AppFrame>",
      "  );",
      "}",
      "",
    ].join("\n"),
  };
}
