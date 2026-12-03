import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function readFromRepo(relativePath: string) {
  const repoRoot = path.resolve(process.cwd(), "..", "..");
  return readFileSync(path.join(repoRoot, relativePath), "utf8");
}

describe("UI/UX audit remediation invariants", () => {
  it("removes raw indigo Tailwind accents from key landing components", () => {
    const hero = readFromRepo("apps/landing/src/components/landing/HeroSection.tsx");
    const cta = readFromRepo("apps/landing/src/components/landing/FinalCTA.tsx");
    const navbar = readFromRepo("apps/landing/src/components/landing/Navbar.tsx");

    const critical = [hero, cta, navbar].join("\n");
    expect(critical).not.toMatch(/indigo-\d+/);
  });

  it("uses AnimateIn APIs instead of raw framer-motion primitives in hero surfaces", () => {
    const hero = readFromRepo("apps/landing/src/components/landing/HeroSection.tsx");
    const cta = readFromRepo("apps/landing/src/components/landing/FinalCTA.tsx");

    expect(hero).not.toMatch(/motion\./);
    expect(cta).not.toMatch(/motion\./);
    expect(hero).toContain("AnimateIn");
    expect(cta).toContain("AnimateIn");
  });

  it("avoids raw framer-motion usage in shared landing controls", () => {
    const navbar = readFromRepo("apps/landing/src/components/landing/Navbar.tsx");
    const themeSwitcher = readFromRepo("apps/landing/src/components/ui/theme-switcher.tsx");

    expect(navbar).not.toMatch(/motion\./);
    expect(themeSwitcher).not.toMatch(/motion\./);
  });

  it("aligns PWA theme color with Nebutra brand blue", () => {
    const manifest = readFromRepo("apps/landing/src/app/manifest.ts");
    const helper = readFromRepo("packages/design/brand/src/metadata-helpers.ts");
    expect(manifest).toContain("buildPwaManifest");
    expect(helper).toContain('theme_color: colors.primary["500"]');
  });

  it("ships design-language skins instead of multi-mood oklch catalog", () => {
    const skins = readFromRepo("packages/design/theme/skins.css");
    expect(skins).toContain('html[data-brand="vanta"]');
    expect(skins).toContain('html[data-brand="linear"]');
    expect(skins).not.toContain('[data-theme="crimson-light-vivid"]');
    const keyframesCss = readFromRepo("packages/design/theme/keyframes.css");
    expect(keyframesCss).not.toMatch(/\[data-theme="/);
    const themesAlias = readFromRepo("packages/design/theme/themes.css");
    expect(themesAlias).toMatch(/keyframes\.css/);
  });

  it("uses @nebutra/brand as the primitive token source of truth", () => {
    const brandIndex = readFromRepo("packages/design/brand/src/index.ts");
    expect(brandIndex).toContain("colors");
    expect(brandIndex).toContain("brandMotion");
  });

  it("draws no stand-in icon: the home-screen icon is the logo symbol file", () => {
    // A route that renders the brand initial on a gradient is what search engines
    // showed as the site icon. The icon is the static colour-symbol file instead.
    for (const route of ["apple-icon.tsx", "apple-icon.for-template.tsx", "icon.tsx"]) {
      expect(
        existsSync(
          path.join(path.resolve(process.cwd(), "..", ".."), "apps/landing/src/app", route),
        ),
        route,
      ).toBe(false);
    }
    const layout = readFromRepo("apps/landing/src/app/layout.tsx");
    expect(layout).toContain("/apple-touch-icon.png");
    expect(layout).toContain("/icon.svg");
    expect(layout).toContain("/favicon.ico");
    expect(
      existsSync(
        path.join(
          path.resolve(process.cwd(), "..", ".."),
          "apps/landing/public/apple-touch-icon.png",
        ),
      ),
    ).toBe(true);
  });

  it("keeps Twitter OG dimensions and branding consistent with OpenGraph", () => {
    const twitterImage = readFromRepo("apps/landing/src/app/twitter-image.tsx");
    expect(twitterImage).toContain("width: 1200");
    expect(twitterImage).toContain("height: 630");
    expect(twitterImage).toMatch(/Nebutra Sailor|Sailor/);
  });

  // The Sailor marketing home is the template's home (page.for-template.tsx);
  // the Nebutra site's own home at page.tsx is the Journal and loads no sections.
  // Since #726 the template home is the server-rendered starter site: its sections are
  // server components composed in order, so there is nothing to lazy-load on the client.
  it("composes the localized marketing pages from the starter sections", () => {
    const marketingPage = readFromRepo(
      "apps/landing/src/app/[lang]/(marketing)/page.for-template.tsx",
    );
    for (const section of ["StarterHero", "StarterFeatures", "StarterCta"]) {
      expect(marketingPage).toContain(`<${section} locale={lang} />`);
    }
    expect(marketingPage).not.toContain('"use client"');

    const pricingPage = readFromRepo(
      "apps/landing/src/app/[lang]/(marketing)/pricing/page.for-template.tsx",
    );
    expect(pricingPage).toContain("<StarterPricing locale={lang} level={1} />");
    expect(pricingPage).toContain("<StarterFaq locale={lang} />");
  });

  it("defines page-level marketing metadata on localized home route", () => {
    const marketingPage = readFromRepo(
      "apps/landing/src/app/[lang]/(marketing)/page.for-template.tsx",
    );

    expect(marketingPage).toContain("export async function generateMetadata");
    expect(marketingPage).toContain('namespace: "site.meta"');
    expect(marketingPage).toContain("buildPageMetadata(");
  });

  it("uses fluid hero typography and responsive product grids", () => {
    const hero = readFromRepo("apps/landing/src/components/landing/HeroSection.tsx");
    const capability = readFromRepo(
      "apps/landing/src/components/landing/CapabilityMatrixSection.tsx",
    );

    // The 2026 landing sweep (commit a6a32240) replaced clamp() with a
    // Tailwind responsive scale anchored to design-token tracking/leading
    // variables — same intent (fluid, breakpoint-aware), expressed through
    // tokens instead of clamp. Either form satisfies the UX invariant:
    // headline scales responsively + tracks token-driven type metrics.
    //
    // The invariant is "a base step plus at least two breakpoint steps", not a
    // particular rung of the scale — pinning the exact sizes made a routine
    // retune of the headline read as a regression.
    expect(hero).toMatch(/clamp\(|text-\d+xl[\s\S]*sm:text-\d+xl[\s\S]*md:text-\d+xl/);
    // Applied as token-backed utilities (tracking-display / leading-display) since the
    // 2026-09 craft pass replaced the inline style the first version of this check pinned.
    expect(hero).toMatch(
      /var\(--tracking-display\)|var\(--leading-display\)|tracking-display|leading-display/,
    );
    expect(capability).toMatch(/md:grid-cols-|lg:grid-cols-|lg:col-span-/);
  });

  it("uses LazyMotion wrappers in shared animation primitives", () => {
    const animateIn = readFromRepo("packages/design/ui/src/primitives/animate-in.tsx");

    expect(animateIn).toContain("LazyMotion");
    expect(animateIn).toContain("domAnimation");
    expect(animateIn).toContain("useReducedMotion");
  });

  it("provides a dashboard sidebar landmark in the app shell", () => {
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    // The shell now delegates sidebar rendering to @nebutra/ui/patterns's
    // SidebarNav (refactor: a778b48a). The <nav aria-label="Sidebar">
    // landmark lives inside the SidebarNav primitive itself — what we assert
    // here is that the shell still imports SidebarNav as its sidebar provider,
    // which guarantees the landmark is mounted in production.
    expect(shell).toMatch(/SidebarNav/);
    expect(shell).toMatch(/from "@nebutra\/ui\/patterns"/);
  });

  it("exposes the global feedback dialog from the sidebar user menu", () => {
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    const userMenu = readFromRepo("apps/web/src/components/navigation/user-menu.tsx");

    expect(shell).toContain("UserMenu");
    expect(shell).toContain('<UserMenu variant="row" />');
    expect(shell).not.toContain("useFeedbackDialog");
    expect(shell).not.toContain("openFeedback");
    expect(shell).not.toContain('aria-label="Open feedback dialog"');
    expect(userMenu).toContain("useFeedbackDialog");
    expect(userMenu).toContain("openFeedback");
    // The entry is a labelled menu item now, not an icon-only button, so its
    // accessible name comes from the visible text. An aria-label on top of that
    // would be duplicate chrome — assert the label, not the attribute.
    expect(userMenu).toContain('{t("feedback")}');
    expect(userMenu).toContain("LifeBuoy");
  });

  it("uses governed brand logo assets instead of hardcoded app-shell wordmarks", () => {
    const brandAssets = readFromRepo("apps/web/src/components/brand/brand-assets.tsx");
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    const publicChrome = readFromRepo("apps/web/src/components/navigation/public-page-chrome.tsx");
    const demoEmbed = readFromRepo("apps/web/src/app/demo/embed/page.tsx");
    const studio = readFromRepo("apps/landing/src/nebutra/studio/studio-workbench.tsx");

    expect(brandAssets).toContain('from "@nebutra/brand"');
    expect(brandAssets).toContain("LogomarkSVG");
    expect(brandAssets).toContain("WordmarkEnSVG");
    expect(brandAssets).toContain("logo-app.svg");
    expect(brandAssets).toContain("data-brand-source={webBrandAssets.source}");
    // Must not paint nav logo as mono solid brand-mark blue
    expect(brandAssets).not.toContain("LogoEnSVG");
    expect(brandAssets).not.toContain("text-brand-mark");
    expect(brandAssets).not.toContain('src: "/brand/logo-horizontal-en.svg"');
    expect(shell).toContain("BrandLogo");
    expect(shell).toContain("webBrandLabels.homeLink");
    expect(shell).not.toContain("Nebutra Sailor");
    expect(shell).not.toContain('role="img"');
    expect(publicChrome).toContain("BrandLogo");
    expect(publicChrome).not.toContain('alt="Nebutra"');
    expect(demoEmbed).toContain("BrandLogo");
    expect(demoEmbed).not.toContain("Nebutra Sailor Dashboard");
    expect(studio).toContain("Sailor Studio");
    expect(studio).not.toContain("BrandLogo");
    expect(studio).not.toContain("ThemeBrandMark");
    expect(studio).not.toContain("function NebutraMark");
  });

  it("keeps subscription plan status out of the dashboard header chrome", () => {
    const layout = readFromRepo("apps/web/src/app/(app)/layout.tsx");
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    const planBadge = readFromRepo("apps/web/src/components/billing/plan-badge.tsx");

    expect(layout).toContain("planBadge={<PlanBadge />}");
    expect(layout).not.toMatch(/<DesignSystemShell[\s\S]*planBadge=\{planBadge\}/);
    expect(shell).not.toContain("planBadge");
    expect(planBadge).toContain("subscription status for billing/account surfaces");
    expect(planBadge).not.toContain("shell header");
  });

  it("converges the workspace route into the Startup OS entry surface", () => {
    const dashboard = readFromRepo("apps/web/src/app/(app)/workspace/page.tsx");
    const translations = readFromRepo("packages/platform/i18n/locales/en.json");

    // /workspace is a server redirect via resolveAuthenticatedHomePath.
    // Cookie-based i18n: no locale prefix in the redirect path.
    expect(dashboard).toContain('from "next/navigation"');
    expect(dashboard).toContain("resolveAuthenticatedHomePath");
    expect(dashboard).not.toContain("CommandCenter");
    expect(dashboard).not.toContain("DashboardMetricTile");
    expect(dashboard).not.toContain("snapshotMeta");
    expect(dashboard).not.toContain("Atmospheric brand glow");
    expect(dashboard).not.toContain("max-w-2xl flex-col items-center");
    expect(dashboard).not.toContain("DashboardHint");
    expect(dashboard).not.toContain("GettingStarted");
    expect(dashboard).not.toContain("CommandSurfaceButton");
    expect(dashboard).not.toContain("ModePills");
    expect(dashboard).not.toContain("demo_org");
    // The converged dashboard copy still lives in the shared translations.
    expect(translations).toContain('"commandCenter"');
  });

  it("keeps onboarding scaffolding off the converged workspace route", () => {
    const dashboard = readFromRepo("apps/web/src/app/(app)/workspace/page.tsx");
    const skeletons = readFromRepo("apps/web/src/app/(app)/_dashboard-skeletons.tsx");

    expect(dashboard).not.toContain("GettingStarted");
    expect(dashboard).not.toContain("OnboardingSkeleton");
    expect(skeletons).not.toContain("OnboardingSkeleton");
    expect(skeletons).not.toContain("space-y-px overflow-hidden");
  });

  it("keeps the converged workspace route minimal instead of rendering metric chrome", () => {
    const dashboard = readFromRepo("apps/web/src/app/(app)/workspace/page.tsx");

    // After the home-route merge the workspace page is a thin redirect — it
    // must not re-grow nested metric-card scaffolding.
    expect(dashboard).not.toContain("type MetricMeta");
    expect(dashboard).not.toContain("dailyMeta");
    expect(dashboard).not.toContain("<dl");
    expect(dashboard).not.toContain("DashboardMetricTile");
    expect(dashboard).not.toContain("xl:grid-cols-4");
    expect(dashboard).not.toContain("text-3xl font-semibold tabular-nums");
    expect(dashboard).not.toContain("2xl:grid-cols-4");
  });

  it("keeps the authenticated dashboard shell high-density instead of touch-first oversized", () => {
    const appShell = readFromRepo("packages/design/ui/src/layout/app-shell.tsx");
    const sidebarNav = readFromRepo("packages/design/ui/src/patterns/sidebar-nav/sidebar-nav.tsx");
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    const workspaceSwitcher = readFromRepo(
      "packages/design/ui/src/patterns/workspace-switcher.tsx",
    );

    expect(appShell).toContain("const DEFAULT_HEADER_HEIGHT = 48");
    expect(appShell).toContain("const DEFAULT_SIDEBAR_WIDTH = 224");
    expect(appShell).toContain("const DEFAULT_COLLAPSED_WIDTH = 52");
    expect(appShell).toContain("max-w-none px-3 py-4");
    expect(sidebarNav).toContain("px-2.5 py-1.5 text-[13px]");
    expect(sidebarNav).toContain(
      'const ITEM_COLLAPSED_CLASSES = "justify-center px-0 size-8 mx-auto"',
    );
    expect(workspaceSwitcher).toContain("px-2 py-1 text-start");
    // The brand mark sits on the workspace plate at 16px (2026-10-16 craft
    // pass), in every rail state; the full wordmark no longer heads the rail.
    expect(shell).toContain('<BrandLogo variant="mark" className="size-4"');
    expect(shell).not.toContain("Workspace: {currentWorkspaceLabel}");
  });

  it("uses real dashboard IA routes with breadcrumb navigation", () => {
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    const navModel = readFromRepo("apps/web/src/app/providers/dashboard-nav.ts");

    // Real Product IA routes (the Operations group — Billing/Tenants/Audit —
    // was intentionally removed from the sidebar; those pages remain reachable
    // by route but are no longer top-level nav items). The Home item was merged
    // into Startup OS; /workspace is a post-login alias, not a nav item.
    expect(navModel).toContain('href: "/startup-os"');
    expect(navModel).not.toContain('href: "/workspace"');
    expect(navModel).toContain('href: "/integrations"');
    expect(navModel).toContain('href: "/admin"');
    expect(navModel).toContain('import { routing } from "@nebutra/i18n/routing"');
    expect(navModel).toContain("export function stripLocalePrefix");
    expect(navModel).toContain("const normalizedPathname = stripLocalePrefix(pathname)");
    expect(shell).toMatch(/aria-label=\{tc\("breadcrumb"\)\}/);
    expect(shell).toMatch(/aria-current=/);
    expect(shell).toContain("breadcrumbs.length > 1");
    expect(shell).not.toContain("DASHBOARD_NAV_ITEMS.slice");
    expect(shell).not.toContain("Workspace</p>");
  });

  it("includes a workspace switcher and grouped dashboard navigation", () => {
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    const navModel = readFromRepo("apps/web/src/app/providers/dashboard-nav.ts");

    // The workspace plate (@nebutra/ui/patterns) heads the rail; its menu
    // carries the switcher when there is more than one organization.
    expect(shell).toMatch(/SidebarWorkspacePlate/);
    expect(shell).toContain('tSidebar("switchWorkspace")');
    expect(shell).toMatch(/from "@nebutra\/ui\/patterns"/);
    expect(shell).toContain("./dashboard-nav");
    expect(navModel).toContain('"Build"');
    expect(navModel).toContain('"Developer tools"');
    expect(navModel).toContain("Admin");
  });

  it("enables View Transition navigation in dashboard shell links", () => {
    const shell = readFromRepo("apps/web/src/app/providers/design-system-shell.tsx");
    const link = readFromRepo("apps/web/src/components/navigation/view-transition-link.tsx");
    const globals = readFromRepo("apps/web/src/app/globals.css");

    expect(shell).toContain("ViewTransitionLink");
    expect(link).toContain("startViewTransition");
    expect(globals).toContain("::view-transition-old(dashboard-content)");
    expect(globals).toContain("view-transition-name: dashboard-content");
  });

  it("contains a token-sync verification script for CI guardrails", () => {
    const rootPackage = readFromRepo("package.json");
    const script = readFromRepo("scripts/verify-brand-token-sync.ts");

    expect(rootPackage).toContain("brand:verify-tokens");
    expect(rootPackage).toContain("pnpm brand:verify-tokens &&");
    expect(script).toContain("Token sync verification passed");
    expect(script).toContain("@nebutra/brand");
  });

  it("enforces UI governance checks in the root build pipeline", () => {
    const rootPackage = readFromRepo("package.json");
    const validateScript = readFromRepo("scripts/validate-ui-governance-policy.ts");
    const sharedPolicyLoader = readFromRepo("scripts/lib/ui-governance-policy.ts");
    const script = readFromRepo("scripts/verify-ui-governance.ts");
    const pointer = readFromRepo("tests/architecture/governance/ui-governance.current.json");
    const policy = readFromRepo("tests/architecture/governance/ui-governance.policy.json");
    const schema = readFromRepo("tests/architecture/governance/schemas/ui-governance.schema.json");

    expect(rootPackage).toContain("ui:validate-policy");
    expect(rootPackage).toContain("ui:verify-governance");
    expect(rootPackage).toContain("pnpm ui:verify-governance &&");
    expect(rootPackage).toContain("pnpm ui:validate-policy &&");
    expect(validateScript).toContain("UI governance policy schema validation passed");
    expect(sharedPolicyLoader).toContain("POLICY_SCHEMA_PATH");
    expect(sharedPolicyLoader).toContain("Ajv");
    expect(sharedPolicyLoader).toContain("loadUiGovernancePolicy");
    expect(sharedPolicyLoader).toContain("canonical policy filename");
    expect(script).toContain("UI governance verification passed");
    expect(script).toContain("loadUiGovernancePolicy");
    expect(pointer).toContain("policyFile");
    expect(pointer).toContain("ui-governance.policy.json");
    expect(policy).toContain('"$schema"');
    expect(policy).toContain('"schemaVersion"');
    expect(policy).toContain('"policyVersion"');
    expect(policy).not.toContain(".v1");
    expect(policy).not.toContain(".v2");
    expect(policy).toContain('"rawTailwindColorBudgets"');
    expect(policy).toContain('"componentTierCoverage"');
    expect(policy).toContain('"dependencyBoundaries"');
    expect(schema).toContain('"Nebutra UI Governance Policy"');
    expect(schema).toContain('"rawTailwindColorBudgets"');
  });

  it("uses source-level ui path mapping and explicit runtime env mapping", () => {
    const webTsConfig = readFromRepo("apps/web/tsconfig.json");
    const webEnv = readFromRepo("apps/web/src/lib/env.ts");

    expect(webTsConfig).toContain('"@nebutra/ui/*"');
    expect(webEnv).toContain("experimental__runtimeEnv: {");
    expect(webEnv).toContain("NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL");
  });

  it("uses parameterized tenant binding for ClickHouse dashboard queries", () => {
    const warehouse = readFromRepo("apps/web/src/lib/warehouse/gold.ts");

    expect(warehouse).toContain("param_tenant_id");
    expect(warehouse).toContain("WHERE tenant_id = {tenant_id:String}");
    // biome-ignore lint/suspicious/noTemplateCurlyInString: intentionally checking for unsafe SQL template
    expect(warehouse).not.toContain("WHERE tenant_id = '${tenantId}'");
  });

  it("includes skip-to-content links in both app layouts", () => {
    const landingLayout = readFromRepo("apps/landing/src/app/[lang]/layout.tsx");
    const webLayout = readFromRepo("apps/web/src/app/layout.tsx");

    expect(landingLayout).toMatch(/main-content|skip/i);
    expect(webLayout).toMatch(/main-content|skip/i);
  });

  it("injects JSON-LD only through toSafeJsonLd", () => {
    const landingLayout = readFromRepo("apps/landing/src/app/[lang]/layout.tsx");

    expect(landingLayout).toContain("toSafeJsonLd");
    expect(landingLayout).toContain('type="application/ld+json"');
    // 310fd9b72 moved the JSON-LD from next/script to a raw <script> so it is in the HTML for
    // readers without JavaScript; that needs __html. The property that matters is the escape
    // (`<` → <, so the payload cannot close the tag), so every __html must be toSafeJsonLd.
    const injections =
      landingLayout.match(/dangerouslySetInnerHTML=\{\{\s*__html:\s*[^}]*\}\}/g) ?? [];
    for (const injection of injections) {
      expect(injection).toMatch(/__html:\s*toSafeJsonLd\(/);
    }
  });

  it("about page exists in marketing route group", () => {
    const aboutPage = readFromRepo("apps/landing/src/app/[lang]/(marketing)/about/page.tsx");

    // Page moved from (legal) to (marketing) route group
    expect(aboutPage).toBeTruthy();
    expect(aboutPage).toContain("export default");
  });

  it("removes indigo accents and autofocus props from auth/onboarding surfaces", () => {
    const signIn = readFromRepo("apps/web/src/components/auth/sign-in-form.tsx");
    const signUp = readFromRepo("apps/web/src/components/auth/sign-up-form.tsx");
    const authBanner = readFromRepo("apps/web/src/components/auth/auth-banner.tsx");
    const workspace = readFromRepo("apps/web/src/components/onboarding/create-workspace-step.tsx");

    const authSurface = [signIn, signUp, authBanner].join("\n");
    expect(authSurface).not.toMatch(/indigo-\d+/);
    expect(workspace).not.toContain("autoFocus");
    expect(signUp).not.toContain("autoFocus");
  });
});
