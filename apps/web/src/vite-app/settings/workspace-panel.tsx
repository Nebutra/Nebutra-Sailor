import { useAuthContext } from "@nebutra/auth/react/context";
import { Avatar, Badge, Button, Card, Skeleton } from "@nebutra/ui/primitives";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { useWorkspaceShell } from "@/vite-app/workspace-context";
import { useOrgRoleLabel } from "./role";

export function WorkspacePanel() {
  const { organization, membership } = useAuthContext();
  const { resolvingWorkspace, workspaces, switchingWorkspaceId, switchError, switchWorkspace } =
    useWorkspaceShell();
  const t = useAppCopy("settings.workspace");
  const tCtrl = useAppCopy("controls");
  const roleLabel = useOrgRoleLabel(membership?.role);

  if (resolvingWorkspace) {
    return (
      <Card padding="md" className="space-y-4">
        <div className="space-y-2">
          <Skeleton width={160} height={20} />
          <Skeleton width={280} height={14} />
        </div>
        <div className="flex items-center gap-4 pt-2">
          <Skeleton width={40} height={40} pill />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton width={180} height={16} />
            <Skeleton width={120} height={14} />
          </div>
          <Skeleton width={64} height={24} pill />
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {!organization ? (
        <Card padding="md">
          <Card.Header>
            <Card.Title as="h2" className="text-base">
              {t("personalTitle")}
            </Card.Title>
            <Card.Description>{t("personalDescription")}</Card.Description>
          </Card.Header>
        </Card>
      ) : (
        <Card padding="md">
          <Card.Header>
            <Card.Title as="h2" className="text-base">
              {t("currentTitle")}
            </Card.Title>
            <Card.Description>{t("currentDescription")}</Card.Description>
          </Card.Header>
          <Card.Content>
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-neutral-2/50 p-4">
              <Avatar size="md" title={organization.name} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {organization.name}
                  </p>
                  {roleLabel ? (
                    <Badge variant="owner" size="sm" className="shrink-0 whitespace-nowrap">
                      {roleLabel}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate font-mono text-xs text-neutral-11">
                  {organization.slug}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>
      )}

      {workspaces.length > 1 ? (
        <Card padding="md">
          <Card.Header>
            <Card.Title as="h2" className="text-base">
              {t("switchTitle")}
            </Card.Title>
            <Card.Description>{t("switchDescription")}</Card.Description>
          </Card.Header>
          <Card.Content>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {workspaces.map((entry) => {
                const isActive = entry.id === organization?.id;
                const isPending = switchingWorkspaceId === entry.id;
                return (
                  <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar size="sm" title={entry.name} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{entry.name}</p>
                      <p className="truncate font-mono text-xs text-neutral-11">{entry.slug}</p>
                    </div>
                    {isActive ? (
                      <Badge
                        variant="green-subtle"
                        size="sm"
                        className="shrink-0 whitespace-nowrap"
                      >
                        {t("activeBadge")}
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={switchingWorkspaceId !== null}
                        loading={isPending}
                        onClick={() => void switchWorkspace(entry.id)}
                        className="shrink-0 whitespace-nowrap"
                      >
                        {isPending ? t("switchingButton") : t("switchButton")}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
            {switchError ? (
              <p role="alert" className="mt-3 text-sm text-destructive-strong">
                {tCtrl("workspaceSwitchError")}
              </p>
            ) : null}
          </Card.Content>
        </Card>
      ) : null}
    </div>
  );
}
