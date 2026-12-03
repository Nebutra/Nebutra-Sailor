import { useAuthContext } from "@nebutra/auth/react/context";
import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import { useSingleWorkspaceDefault } from "@/components/billing/use-billing-workspace";
import { resolveApiUrl } from "@/lib/api/browser-client";
import { queryKeys } from "@/lib/query-keys";

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  role?: string | null;
}

export function workspacesQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.organizations.list(),
    queryFn: async ({ signal }): Promise<WorkspaceSummary[]> => {
      const response = await fetch(resolveApiUrl("/api/auth/organization/list"), {
        credentials: "include",
        signal,
        headers: { accept: "application/json" },
      });
      if (!response.ok) return [];
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!Array.isArray(payload)) return [];
      return payload
        .filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry) &&
            typeof entry === "object" &&
            typeof (entry as { id?: unknown }).id === "string",
        )
        .map((entry) => ({
          id: String(entry.id),
          name:
            typeof entry.name === "string" && entry.name.trim()
              ? entry.name
              : typeof entry.slug === "string" && entry.slug.trim()
                ? entry.slug
                : String(entry.id),
          slug: typeof entry.slug === "string" ? entry.slug : String(entry.id),
          role: typeof entry.role === "string" ? entry.role : null,
        }));
    },
  });
}

interface WorkspaceShellContextValue {
  /** True while the authenticated shell is auto-activating the user's single workspace. */
  resolvingWorkspace: boolean;
  workspaces: WorkspaceSummary[];
  isLoadingWorkspaces: boolean;
  switchingWorkspaceId: string | null;
  switchError: string | null;
  switchWorkspace: (orgId: string) => Promise<void>;
}

const WorkspaceShellContext = createContext<WorkspaceShellContextValue>({
  resolvingWorkspace: false,
  workspaces: [],
  isLoadingWorkspaces: false,
  switchingWorkspaceId: null,
  switchError: null,
  switchWorkspace: async () => undefined,
});

/**
 * Mounted once at the authenticated shell level so a user who belongs to a
 * single workspace (every new scaffold's demo account) lands in that active
 * workspace on `/` and `/settings?tab=workspace` — not only after visiting `/billing`.
 */
export function AuthenticatedWorkspaceProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, setActiveOrganization } = useAuthContext();
  const resolvingWorkspace = useSingleWorkspaceDefault();
  const workspacesQuery = useQuery({
    ...workspacesQueryOptions(),
    enabled: isSignedIn,
  });

  const switchMutation = useMutation({
    mutationFn: async (orgId: string) => {
      await setActiveOrganization(orgId);
    },
  });

  const value = useMemo<WorkspaceShellContextValue>(
    () => ({
      resolvingWorkspace,
      workspaces: workspacesQuery.data ?? [],
      isLoadingWorkspaces: workspacesQuery.isPending,
      switchingWorkspaceId: switchMutation.isPending ? (switchMutation.variables ?? null) : null,
      switchError: switchMutation.isError ? switchMutation.error.message : null,
      switchWorkspace: async (orgId: string) => {
        await switchMutation.mutateAsync(orgId);
      },
    }),
    [resolvingWorkspace, workspacesQuery.data, workspacesQuery.isPending, switchMutation],
  );

  return <WorkspaceShellContext.Provider value={value}>{children}</WorkspaceShellContext.Provider>;
}

export function useWorkspaceShell(): WorkspaceShellContextValue {
  return useContext(WorkspaceShellContext);
}
