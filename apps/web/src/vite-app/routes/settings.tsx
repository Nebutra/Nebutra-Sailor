import { PageHeader } from "@nebutra/ui/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import { createRoute } from "@tanstack/react-router";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { ProfilePanel } from "@/vite-app/settings/profile-panel";
import { SecurityPanel, signedInSessionsQueryOptions } from "@/vite-app/settings/security-panel";
import { WorkspacePanel } from "@/vite-app/settings/workspace-panel";
import { rootRoute } from "./__root";

const SECTIONS = [
  { value: "profile", labelKey: "tabProfile" },
  { value: "workspace", labelKey: "tabWorkspace" },
  { value: "security", labelKey: "tabSecurity" },
] as const;

type SettingsTab = (typeof SECTIONS)[number]["value"];

function toSettingsTab(value: unknown): SettingsTab {
  // `team` is what this section was called before; old links still land on it.
  if (value === "team") return "workspace";
  return SECTIONS.some((section) => section.value === value) ? (value as SettingsTab) : "profile";
}

function SettingsRoute() {
  const { tab } = settingsRoute.useSearch();
  const navigate = settingsRoute.useNavigate();
  const t = useAppCopy("settings");

  return (
    <section className="space-y-6" aria-label={t("title")}>
      <PageHeader title={t("title")} description={t("description")} />
      <Tabs
        value={tab}
        onValueChange={(next) =>
          void navigate({ search: { tab: toSettingsTab(next) }, replace: true })
        }
        variant="line"
      >
        <TabsList aria-label={t("tabsAria")}>
          {SECTIONS.map((section) => (
            <TabsTrigger
              key={section.value}
              value={section.value}
              className="shrink-0 whitespace-nowrap"
            >
              {t(section.labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="profile" className="pt-6">
          <div className="max-w-3xl">
            <ProfilePanel />
          </div>
        </TabsContent>
        <TabsContent value="workspace" className="pt-6">
          <div className="max-w-3xl">
            <WorkspacePanel />
          </div>
        </TabsContent>
        <TabsContent value="security" className="pt-6">
          <div className="max-w-3xl">
            <SecurityPanel />
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}

export const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  validateSearch: (search): { tab: SettingsTab } => ({ tab: toSettingsTab(search.tab) }),
  loaderDeps: ({ search }) => ({ tab: search.tab }),
  // Starts the security tab's read with the navigation (and on hover, via
  // intent preload) instead of after the panel mounts. Not awaited: the tabs
  // render at once and the panel shows its own skeleton rows.
  loader: ({ context, deps }) => {
    if (deps.tab === "security") {
      void context.queryClient.prefetchQuery(signedInSessionsQueryOptions());
    }
  },
  component: SettingsRoute,
});
