import { useAuthContext } from "@nebutra/auth/react/context";
import { BrandMark, BrandWordmark } from "@nebutra/brand";
import {
  Buildings,
  Check,
  ChevronUpDown,
  Compass,
  CreditCard,
  Globe,
  Home,
  Layers,
  Logout,
  Moon,
  SettingsGear,
  Shield,
  SidebarLeft,
  Sun,
  User,
} from "@nebutra/icons";
import { AppShell } from "@nebutra/ui/layout";
import {
  Avatar,
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Skeleton,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import { SidebarProvider, useSidebar } from "@/components/navigation/sidebar-context";
import {
  APP_HOME,
  APP_NAV,
  AppDevtools,
  type AppNavIcon,
  type AppNavItem,
  type AppNavSection,
} from "@/vite-app/app-shell";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { buildReturnToPath } from "@/vite-app/navigation-helpers";
import { toggleViteLocale, useLocale } from "@/vite-app/next-compat/intl";
import { isLocalPreview } from "@/vite-app/preview-capabilities";
import { useOrgRoleLabel } from "@/vite-app/settings/role";
import { useViteTheme } from "@/vite-app/theme";
import { AuthenticatedWorkspaceProvider, useWorkspaceShell } from "@/vite-app/workspace-context";

/** Routes always reachable while signed out, outside the authenticated workspace shell. */
const ALWAYS_PUBLIC_ROUTES = new Set(["/sign-in", "/welcome"]);

const NAV_ICONS: Record<AppNavIcon, typeof Home> = {
  overview: Home,
  workspace: Buildings,
  billing: CreditCard,
  settings: SettingsGear,
  welcome: Compass,
  product: Layers,
};

function isNavItemActive(item: AppNavItem, pathname: string, searchStr: string): boolean {
  if (item.to === "/") {
    return pathname === "/" || pathname === "/workspace";
  }
  if (item.to === "/settings") {
    if (pathname !== "/settings") return false;
    const params = new URLSearchParams(searchStr);
    const tab = params.get("tab") ?? "profile";
    if (item.search?.tab === "workspace") {
      return tab === "workspace" || tab === "team";
    }
    return tab !== "workspace" && tab !== "team";
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function StandaloneControls() {
  const t = useAppCopy("controls");
  const locale = useLocale();
  const { resolvedTheme, toggleTheme } = useViteTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="flex items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleViteLocale}
            aria-label={t("switchLanguage")}
            className="h-8 gap-1.5 px-2.5 text-xs text-neutral-11 hover:text-foreground"
          >
            <Globe className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="shrink-0 whitespace-nowrap">
              {locale === "zh-Hans" ? "EN" : "中文"}
            </span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("switchLanguage")}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            shape="square"
            onClick={toggleTheme}
            aria-label={isDark ? t("switchToLight") : t("switchToDark")}
            className="text-neutral-11 hover:text-foreground"
          >
            {isDark ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{isDark ? t("switchToLight") : t("switchToDark")}</TooltipContent>
      </Tooltip>
    </div>
  );
}

function ShellLoadingSkeleton() {
  const t = useAppCopy("gate");
  return (
    <section
      aria-busy="true"
      aria-label={t("loadingSession")}
      className="flex h-dvh w-full overflow-hidden bg-background text-foreground"
    >
      <aside className="hidden h-dvh w-56 shrink-0 flex-col gap-4 bg-sidebar p-3 md:flex">
        <div className="flex items-center gap-2 px-1 py-1.5">
          <Skeleton width={22} height={22} />
          <Skeleton width={96} height={16} />
        </div>
        <Skeleton width="100%" height={40} className="rounded-lg" />
        <div className="mt-2 space-y-2">
          <Skeleton width="100%" height={32} className="rounded-lg" />
          <Skeleton width="100%" height={32} className="rounded-lg" />
          <Skeleton width="100%" height={32} className="rounded-lg" />
          <Skeleton width="100%" height={32} className="rounded-lg" />
        </div>
        <div className="mt-auto space-y-2 pt-4">
          <Skeleton width="100%" height={32} className="rounded-lg" />
          <Skeleton width="100%" height={40} className="rounded-lg" />
        </div>
      </aside>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-card md:my-2 md:me-2 md:rounded-xl md:border md:border-border/80 md:shadow-glass-sm">
        <div className="mx-auto w-full max-w-6xl space-y-6 p-6 sm:p-8">
          <div className="space-y-2.5">
            <Skeleton width={220} height={28} />
            <Skeleton width={340} height={16} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton width="100%" height={108} className="rounded-xl" />
            <Skeleton width="100%" height={108} className="rounded-xl" />
            <Skeleton width="100%" height={108} className="rounded-xl" />
          </div>
          <Skeleton width="100%" height={208} className="rounded-xl" />
        </div>
      </main>
    </section>
  );
}

function WorkspaceSwitcher({ collapsed }: { collapsed: boolean }) {
  const { organization, membership } = useAuthContext();
  const { resolvingWorkspace, workspaces, switchingWorkspaceId, switchError, switchWorkspace } =
    useWorkspaceShell();
  const t = useAppCopy("controls");
  const roleLabel = useOrgRoleLabel(membership?.role);
  const [open, setOpen] = useState(false);

  if (resolvingWorkspace) {
    return collapsed ? (
      <div className="flex justify-center py-1">
        <Skeleton width={32} height={32} className="rounded-lg" />
      </div>
    ) : (
      <Skeleton width="100%" height={42} className="rounded-lg" />
    );
  }

  const activeName = organization?.name ?? t("personalAccount");

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label={t("workspaceMenuAria")}
        className={cn(
          "flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border border-sidebar-border/80 bg-card/70 text-start text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          collapsed ? "justify-center p-1.5" : "px-2.5 py-2",
        )}
      >
        <Avatar size="xs" title={activeName} className="shrink-0" />
        {collapsed ? null : (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium leading-tight text-sidebar-foreground">
                {activeName}
              </span>
              {roleLabel ? (
                <span className="mt-0.5 block truncate text-xs leading-tight text-neutral-11">
                  {roleLabel}
                </span>
              ) : null}
            </span>
            <ChevronUpDown className="size-3.5 shrink-0 text-neutral-11" aria-hidden="true" />
          </>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        aria-label={t("workspaceMenuAria")}
        side={collapsed ? "right" : "bottom"}
        align="start"
        sideOffset={6}
        className="w-64"
      >
        <DropdownMenuLabel className="text-xs font-medium text-neutral-11">
          {t("workspaceMenuAria")}
        </DropdownMenuLabel>
        {workspaces.length === 0 ? (
          <div className="px-2.5 py-2 text-xs text-neutral-11">{t("noWorkspaces")}</div>
        ) : (
          workspaces.map((entry) => {
            const isActive = entry.id === organization?.id;
            const isPending = switchingWorkspaceId === entry.id;
            return (
              <DropdownMenuItem
                key={entry.id}
                disabled={isPending || isActive}
                closeOnClick={false}
                onClick={() => {
                  void switchWorkspace(entry.id).then(() => setOpen(false));
                }}
                className="justify-between gap-2 py-2"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <Avatar size="xs" title={entry.name} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{entry.name}</span>
                    <span className="block truncate text-xs text-neutral-11">{entry.slug}</span>
                  </span>
                </span>
                {isPending ? (
                  <span className="shrink-0 whitespace-nowrap text-xs text-neutral-11">
                    {t("switchingWorkspace")}
                  </span>
                ) : isActive ? (
                  <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                ) : null}
              </DropdownMenuItem>
            );
          })
        )}
        {switchError ? (
          <p role="alert" className="px-2.5 py-1.5 text-xs text-destructive-strong">
            {t("workspaceSwitchError")}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarUserMenu({ collapsed }: { collapsed: boolean }) {
  const { user, signOut } = useAuthContext();
  const navigate = useNavigate();
  const tNav = useAppCopy("nav");
  const tCtrl = useAppCopy("controls");
  const [signingOut, setSigningOut] = useState(false);

  const displayName = user?.name || user?.email || tCtrl("accountFallback");

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      await navigate({ to: "/sign-in", search: {} });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={tCtrl("userMenuAria")}
        className={cn(
          "flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-lg text-start text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          collapsed ? "justify-center p-1.5" : "px-2 py-1.5",
        )}
      >
        <Avatar
          size="xs"
          title={displayName}
          {...(user?.imageUrl ? { src: user.imageUrl } : {})}
          className="shrink-0"
        />
        {collapsed ? null : (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium leading-tight">
                {displayName}
              </span>
              {user?.email && user.name ? (
                <span className="block truncate text-xs leading-tight text-neutral-11">
                  {user.email}
                </span>
              ) : null}
            </span>
            <ChevronUpDown className="size-3.5 shrink-0 text-neutral-11" aria-hidden="true" />
          </>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        aria-label={tCtrl("userMenuAria")}
        side={collapsed ? "right" : "top"}
        align="start"
        sideOffset={6}
        className="w-60"
      >
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
          {user?.email ? <p className="truncate text-xs text-neutral-11">{user.email}</p> : null}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => void navigate({ to: "/settings", search: { tab: "profile" } })}
        >
          <User className="me-2 size-4 shrink-0" aria-hidden="true" />
          <span>{tNav("profile")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => void navigate({ to: "/settings", search: { tab: "workspace" } })}
        >
          <Buildings className="me-2 size-4 shrink-0" aria-hidden="true" />
          <span>{tNav("workspace")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => void navigate({ to: "/settings", search: { tab: "security" } })}
        >
          <Shield className="me-2 size-4 shrink-0" aria-hidden="true" />
          <span>{tNav("security")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void navigate({ to: "/billing" })}>
          <CreditCard className="me-2 size-4 shrink-0" aria-hidden="true" />
          <span>{tNav("billing")}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={signingOut} onClick={() => void handleSignOut()}>
          <Logout className="me-2 size-4 shrink-0" aria-hidden="true" />
          <span>{signingOut ? tCtrl("signingOut") : tCtrl("signOut")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarRail() {
  const { collapsed, toggle } = useSidebar();
  const location = useLocation();
  const tNav = useAppCopy("nav");
  const tCtrl = useAppCopy("controls");
  const locale = useLocale();
  const { resolvedTheme, toggleTheme } = useViteTheme();
  const isDark = resolvedTheme === "dark";

  const sections: readonly AppNavSection[] = ["workspace", "account", "preview"];
  const sectionLabelKey: Record<AppNavSection, string> = {
    workspace: "sectionWorkspace",
    account: "sectionAccount",
    preview: "sectionPreview",
  };

  return (
    <div className="flex h-full flex-col justify-between p-2.5">
      <div className="space-y-4">
        {/* Brand row + collapse control */}
        <div
          className={cn(
            "flex items-center gap-1.5",
            collapsed ? "flex-col justify-center" : "justify-between px-1",
          )}
        >
          <Link
            to={APP_HOME}
            aria-label={tNav("homeAria")}
            className="inline-flex h-8 min-w-0 items-center gap-2 rounded-lg px-1 text-sidebar-foreground transition-colors hover:bg-sidebar-accent"
          >
            <BrandMark size={20} className="shrink-0" />
            {collapsed ? null : <BrandWordmark height={15} className="shrink-0" />}
          </Link>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="tiny"
                shape="square"
                onClick={toggle}
                aria-label={collapsed ? tNav("expandSidebar") : tNav("collapseSidebar")}
                className="text-neutral-11 hover:text-sidebar-foreground"
              >
                <SidebarLeft className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? tNav("expandSidebar") : tNav("collapseSidebar")}
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Workspace switcher */}
        <WorkspaceSwitcher collapsed={collapsed} />

        {/* Navigation groups */}
        <nav aria-label={tNav("primaryLabel")} className="space-y-4">
          {sections.map((section) => {
            const items = APP_NAV.filter((item) => item.section === section);
            if (items.length === 0) return null;
            return (
              <div key={section} className="space-y-1">
                {collapsed ? null : (
                  <p className="px-2.5 pb-0.5 text-xs font-medium text-neutral-11">
                    {tNav(sectionLabelKey[section])}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = NAV_ICONS[item.icon];
                    const active = isNavItemActive(item, location.pathname, location.searchStr);
                    const label = tNav(item.labelKey);
                    const linkNode = (
                      <Link
                        to={item.to}
                        search={item.search}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-w-0 items-center gap-2.5 rounded-lg font-medium text-sm transition-colors",
                          collapsed ? "h-9 justify-center px-0" : "h-8 px-2.5",
                          active
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-neutral-11 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        {collapsed ? null : <span className="truncate">{label}</span>}
                      </Link>
                    );

                    return (
                      <li key={item.id}>
                        {collapsed ? (
                          <Tooltip>
                            <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                            <TooltipContent side="right">{label}</TooltipContent>
                          </Tooltip>
                        ) : (
                          linkNode
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom utility strip: theme, EN/ZH toggle, user menu */}
      <div className="space-y-1.5 border-t border-sidebar-border/80 pt-2.5">
        <div className={cn("flex gap-1", collapsed ? "flex-col items-center" : "items-center")}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                shape={collapsed ? "square" : "default"}
                onClick={toggleTheme}
                aria-label={isDark ? tCtrl("switchToLight") : tCtrl("switchToDark")}
                className={cn(
                  "h-8 text-xs text-neutral-11 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  collapsed ? "w-8 px-0" : "flex-1 justify-start gap-2 px-2",
                )}
              >
                {isDark ? (
                  <Sun className="size-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Moon className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                {collapsed ? null : (
                  <span className="shrink-0 whitespace-nowrap">
                    {isDark ? tCtrl("lightMode") : tCtrl("darkMode")}
                  </span>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {isDark ? tCtrl("switchToLight") : tCtrl("switchToDark")}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                shape={collapsed ? "square" : "default"}
                onClick={toggleViteLocale}
                aria-label={tCtrl("switchLanguage")}
                className={cn(
                  "h-8 text-xs text-neutral-11 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  collapsed ? "w-8 px-0" : "shrink-0 gap-1.5 px-2",
                )}
              >
                <Globe className="size-3.5 shrink-0" aria-hidden="true" />
                {collapsed ? null : (
                  <span className="shrink-0 whitespace-nowrap">
                    {locale === "zh-Hans" ? "EN" : "中文"}
                  </span>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{tCtrl("switchLanguage")}</TooltipContent>
          </Tooltip>
        </div>

        <SidebarUserMenu collapsed={collapsed} />
      </div>
    </div>
  );
}

function AuthenticatedShellLayout() {
  const { collapsed, setCollapsed } = useSidebar();
  const { organization, membership } = useAuthContext();
  const tNav = useAppCopy("nav");
  const roleLabel = useOrgRoleLabel(membership?.role);

  const mobileBar = (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
      <Link to={APP_HOME} className="inline-flex min-w-0 items-center gap-2 text-foreground">
        <BrandMark size={18} className="shrink-0" />
        <span className="truncate text-sm font-medium">
          {organization?.name ?? <BrandWordmark height={14} />}
        </span>
        {roleLabel ? (
          <Badge variant="gray-subtle" size="sm" className="shrink-0 whitespace-nowrap">
            {roleLabel}
          </Badge>
        ) : null}
      </Link>
      <StandaloneControls />
    </div>
  );

  return (
    <AppShell
      surface="inset"
      sidebar={<SidebarRail />}
      sidebarWidth={224}
      sidebarCollapsedWidth={56}
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      primaryNavLabel={tNav("primaryLabel")}
      collapseNavigationLabel={tNav("collapseSidebar")}
      openNavigationMenuLabel={tNav("openMenu")}
      mobileBar={mobileBar}
      contentClassName="px-4 py-6 sm:px-6 md:px-8 md:py-8"
    >
      <div className="mx-auto w-full max-w-6xl">
        <Outlet />
      </div>
      <AppDevtools />
    </AppShell>
  );
}

function SignedOutGate() {
  const location = useLocation();
  const t = useAppCopy("gate");
  const returnTo = buildReturnToPath(location.pathname, location.searchStr);

  return (
    <main className="relative grid min-h-dvh place-items-center bg-background px-6 py-12 text-foreground">
      <div className="absolute end-4 top-4">
        <StandaloneControls />
      </div>
      <section className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-glass-sm sm:p-7">
        <div className="flex items-center gap-2.5 text-foreground">
          <BrandMark size={22} />
          <BrandWordmark height={15} />
        </div>
        <h1 className="mt-6 text-2xl tracking-tight text-foreground">{t("title")}</h1>
        <p className="mt-2 text-sm text-neutral-11">{t("description")}</p>
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Button asChild variant="ink">
            <Link to="/sign-in" search={{ returnTo }}>
              {t("signInCta")}
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/sign-in" search={{ mode: "sign-up", returnTo }}>
              {t("createAccountCta")}
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

function ProductShell() {
  const location = useLocation();
  const { isLoaded, isSignedIn } = useAuthContext();
  const isPublicRoute =
    ALWAYS_PUBLIC_ROUTES.has(location.pathname) || (location.pathname === "/" && isLocalPreview());

  if (!isLoaded) {
    return (
      <TooltipProvider delayDuration={200}>
        <ShellLoadingSkeleton />
      </TooltipProvider>
    );
  }

  if (!isSignedIn && isPublicRoute) {
    return (
      <TooltipProvider delayDuration={200}>
        <div className="relative min-h-dvh bg-background text-foreground">
          <div className="absolute end-4 top-4 z-20">
            <StandaloneControls />
          </div>
          <Outlet />
        </div>
      </TooltipProvider>
    );
  }

  if (!isSignedIn) {
    return (
      <TooltipProvider delayDuration={200}>
        <SignedOutGate />
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider>
        <AuthenticatedWorkspaceProvider>
          <AuthenticatedShellLayout />
        </AuthenticatedWorkspaceProvider>
      </SidebarProvider>
    </TooltipProvider>
  );
}

/** What every route's loader receives: the app's one query cache. */
export interface RouterContext {
  queryClient: QueryClient;
}

export const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: ProductShell,
});
